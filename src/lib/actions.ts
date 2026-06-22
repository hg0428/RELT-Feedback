"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase-server";
import { getSession } from "@/lib/session";
import type { NoteType, ProposalKind, Database } from "@/lib/db-types";
import { NOTE_TYPE_LABELS } from "@/lib/notes";

const PROPOSAL_KINDS = new Set<ProposalKind>([
	"edit",
	"alternate",
	"context",
	"note",
]);

function bad(message: string) {
	return { ok: false as const, error: message };
}

function verseSlug(verseId: string): string {
	// "Gen 1:1" -> "genesis" (we only need the book for revalidation)
	return verseId.split(" ")[0].toLowerCase();
}

export async function submitProposal(input: {
	verseId: string;
	tokenIndex: number | null;
	kind: ProposalKind;
	proposedText?: string;
	noteType?: NoteType;
	noteBody?: string;
	rationale?: string;
}) {
	const session = await getSession();
	if (!session.user) return bad("You must be signed in to propose.");
	if (!PROPOSAL_KINDS.has(input.kind)) return bad("Invalid proposal kind.");
	if (!input.verseId || !/^\S+\s+\d+:\d+$/.test(input.verseId)) {
		return bad("Invalid verse id.");
	}

	const supabase = await createClient();
	if (!supabase) return bad("Database is not configured yet.");

	const row: Database["public"]["Tables"]["proposals"]["Insert"] = {
		verse_id: input.verseId,
		token_index: input.tokenIndex,
		kind: input.kind,
		rationale: input.rationale?.trim() || null,
		created_by: session.user.id,
	};

	if (input.kind === "edit" || input.kind === "alternate") {
		if (!input.proposedText?.trim()) return bad("Proposed text is required.");
		row.proposed_text = input.proposedText.trim();
	} else if (input.kind === "note") {
		if (!input.noteType || !(input.noteType in NOTE_TYPE_LABELS)) {
			return bad("A valid note type is required.");
		}
		if (!input.noteBody?.trim()) return bad("Note body is required.");
		row.note_type = input.noteType;
		row.note_body = input.noteBody.trim();
	} else if (input.kind === "context") {
		if (!input.noteBody?.trim()) return bad("Context body is required.");
		row.note_body = input.noteBody.trim();
	}

	const { error } = await supabase.from("proposals").insert(row as never);
	if (error) return bad(error.message);

	revalidatePath(`/v/${encodeURIComponent(input.verseId)}`);
	revalidatePath(`/b/${verseSlug(input.verseId)}`);
	revalidatePath("/proposals");
	return { ok: true as const };
}

export async function submitInterlinearCorrection(input: {
	verseId: string;
	tokenIndex: number;
	field: "m" | "l" | "g";
	currentValue: string;
	proposedValue: string;
	rationale?: string;
}) {
	const session = await getSession();
	if (!session.user) return bad("You must be signed in to propose.");
	if (!/^\S+\s+\d+:\d+$/.test(input.verseId)) return bad("Invalid verse id.");
	if (!["m", "l", "g"].includes(input.field)) return bad("Invalid field.");
	if (!input.proposedValue.trim()) return bad("Proposed value is required.");

	const supabase = await createClient();
	if (!supabase) return bad("Database is not configured yet.");

	const { error } = await supabase.from("interlinear_corrections").insert({
		verse_id: input.verseId,
		token_index: input.tokenIndex,
		field: input.field,
		current_value: input.currentValue,
		proposed_value: input.proposedValue.trim(),
		rationale: input.rationale?.trim() || null,
		created_by: session.user.id,
	} as never);
	if (error) return bad(error.message);

	revalidatePath(`/v/${encodeURIComponent(input.verseId)}`);
	revalidatePath("/proposals");
	return { ok: true as const };
}

export async function submitComment(input: {
	proposalId: string;
	body: string;
}) {
	const session = await getSession();
	if (!session.user) return bad("You must be signed in to comment.");
	if (!input.body.trim()) return bad("Comment body is required.");

	const supabase = await createClient();
	if (!supabase) return bad("Database is not configured yet.");

	const { error } = await supabase.from("comments").insert({
		proposal_id: input.proposalId,
		body: input.body.trim(),
		created_by: session.user.id,
	} as never);
	if (error) return bad(error.message);

	revalidatePath(`/proposals/${input.proposalId}`);
	return { ok: true as const };
}

export async function submitReviewAction(input: {
	proposalId: string;
	action: "accepted" | "rejected" | "merged";
	note?: string;
}) {
	const session = await getSession();
	if (!session.user) return bad("You must be signed in.");
	if (session.user.role === "contributor") {
		return bad("Only reviewers and admins can perform review actions.");
	}
	if (!["accepted", "rejected", "merged"].includes(input.action)) {
		return bad("Invalid review action.");
	}

	const supabase = await createClient();
	if (!supabase) return bad("Database is not configured yet.");

	const { error } = await supabase.from("review_actions").insert({
		proposal_id: input.proposalId,
		action: input.action,
		note: input.note?.trim() || null,
		performed_by: session.user.id,
	} as never);
	if (error) return bad(error.message);

	revalidatePath(`/proposals/${input.proposalId}`);
	revalidatePath("/proposals");
	return { ok: true as const };
}

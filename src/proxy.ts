import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAnonKey, supabaseConfigured, supabaseUrl } from "@/lib/env";

export async function proxy(request: NextRequest) {
	// Skip entirely when Supabase isn't configured — no session to refresh.
	if (!supabaseConfigured) return NextResponse.next();

	const response = NextResponse.next({ request });

	const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
		cookies: {
			getAll() {
				return request.cookies.getAll();
			},
			setAll(toSet) {
				toSet.forEach(({ name, value, options }) => {
					request.cookies.set(name, value);
					response.cookies.set(name, value, options);
				});
			},
		},
	});

	// Refresh the session; this also rotates the refresh-token cookie.
	// IMPORTANT: do not await between getting the user and returning the
	// response — @supabase/ssr needs the cookie writes to flow through.
	await supabase.auth.getUser();

	return response;
}

export const config = {
	matcher: [
		// Run on everything except static assets and Next internals.
		"/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
	],
};

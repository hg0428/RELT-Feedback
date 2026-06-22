// Minimal Database type for @supabase/ssr. We type only the tables we use
// and keep columns as strings/numbers; complex types can be tightened later.

export type UserRole = "contributor" | "reviewer" | "admin";

export type ProposalKind = "edit" | "alternate" | "context" | "note";
export type ProposalStatus = "open" | "accepted" | "rejected" | "merged";

export interface Profile {
  id: string;
  display_name: string | null;
  role: UserRole;
}

export interface Proposal {
  id: string;
  verse_id: string;
  token_index: number | null;
  kind: ProposalKind;
  proposed_text: string | null;
  note_type: NoteType | null;
  note_body: string | null;
  rationale: string | null;
  status: ProposalStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface InterlinearCorrection {
  id: string;
  verse_id: string;
  token_index: number;
  field: "m" | "l" | "g";
  current_value: string;
  proposed_value: string;
  rationale: string | null;
  status: ProposalStatus;
  created_by: string;
  created_at: string;
}

export interface Comment {
  id: string;
  proposal_id: string;
  body: string;
  created_by: string;
  created_at: string;
}

export interface ReviewAction {
  id: string;
  proposal_id: string;
  action: "accepted" | "rejected" | "merged";
  note: string | null;
  performed_by: string;
  created_at: string;
}

// Re-export NoteType from parse types for convenience.
export type NoteType =
  | "lexical"
  | "variant"
  | "crossref"
  | "cultural"
  | "idiom"
  | "literary"
  | "theological";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & { id: string };
        Update: Partial<Profile>;
      };
      proposals: {
        Row: Proposal;
        Insert: Partial<Proposal> & {
          verse_id: string;
          kind: ProposalKind;
          created_by: string;
        };
        Update: Partial<Proposal>;
      };
      interlinear_corrections: {
        Row: InterlinearCorrection;
        Insert: Partial<InterlinearCorrection> & {
          verse_id: string;
          token_index: number;
          field: "m" | "l" | "g";
          current_value: string;
          proposed_value: string;
          created_by: string;
        };
        Update: Partial<InterlinearCorrection>;
      };
      comments: {
        Row: Comment;
        Insert: Partial<Comment> & { proposal_id: string; body: string; created_by: string };
        Update: Partial<Comment>;
      };
      review_actions: {
        Row: ReviewAction;
        Insert: Partial<ReviewAction> & {
          proposal_id: string;
          action: "accepted" | "rejected" | "merged";
          performed_by: string;
        };
        Update: Partial<ReviewAction>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      user_role: UserRole;
      proposal_kind: ProposalKind;
      proposal_status: ProposalStatus;
    };
  };
}

import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { supabaseConfigured } from "@/lib/env";
import { SignInForm } from "@/components/sign-in-form";

export const metadata = { title: "Sign in · RELT Feedback" };

export default async function SignInPage() {
  const session = await getSession();
  if (session.user) redirect("/me");

  return (
    <div className="max-w-md mx-auto space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
        <p className="text-sm text-[var(--muted)]">
          Sign in to propose edits, alternates, context, or notes for translator
          review.
        </p>
      </header>

      {!supabaseConfigured ? (
        <div className="rounded-lg border border-black/10 dark:border-white/15 p-4 text-sm text-[var(--muted)]">
          Authentication isn&apos;t configured yet. Set the Supabase environment
          variables (see <code>.env.example</code>) to enable sign-in.
        </div>
      ) : (
        <SignInForm />
      )}
    </div>
  );
}

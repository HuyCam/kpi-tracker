"use server";

import { redirect } from "next/navigation";
import { OWNER_EMAIL } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error: string } | null;

/** Only allow redirects back into this app (no open redirects). */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login") ? next : "/";
}

export async function signIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const password = String(formData.get("password") ?? "");
  if (!password) return { error: "Enter your password." };
  if (!OWNER_EMAIL) return { error: "NEXT_PUBLIC_OWNER_EMAIL isn't set. Add it to your environment variables." };

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: OWNER_EMAIL, password });
    if (error) {
      if (/invalid login credentials/i.test(error.message)) return { error: "Wrong password." };
      if (error.name === "AuthRetryableFetchError" || /fetch failed|network|ENOTFOUND/i.test(error.message)) {
        return { error: "Couldn't reach Supabase. Check NEXT_PUBLIC_SUPABASE_URL and the anon key." };
      }
      if (/email not confirmed/i.test(error.message)) {
        return { error: "This account's email isn't confirmed. Confirm the user in Supabase or turn off email confirmation." };
      }
      return { error: error.message };
    }
  } catch {
    return { error: "Couldn't reach Supabase. Check NEXT_PUBLIC_SUPABASE_URL and the anon key." };
  }

  redirect(safeNext(formData.get("next")));
}

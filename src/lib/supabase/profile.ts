
import { createClient } from "@/lib/supabase/server";

export async function getCurrentUserProfile() {
  const supabase = await createClient();

  // Get the currently authenticated user.
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      user: null,
      profile: null,
      error: authError?.message ?? "User is not authenticated.",
    };
  }

  // Retrieve the user's corresponding profile.
  const {
    data: profile,
    error: profileError,
  } = await supabase
    .from("profiles")
    .select("id, display_name, avatar_url, timezone")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    return {
      user,
      profile: null,
      error: profileError.message,
    };
  }

  return {
    user,
    profile,
    error: null,
  };
}

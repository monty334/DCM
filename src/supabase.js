
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey);

// Give every visitor a unique anonymous identity
export async function getUser() {
  const { data: { session }, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError) throw sessionError;

  if (session?.user) return session.user;

  const { data, error } = await supabase.auth.signInAnonymously();

  if (error) throw error;

  return data.user;
}

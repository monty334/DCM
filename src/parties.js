
import { supabase, getUser } from "./supabase";

// Create a new watch party
export async function createParty(title) {
  const user = await getUser();

  const { data, error } = await supabase.rpc(
    "create_watch_party",
    {
      p_media_id: title.id,
      p_media_type: title.media_type,
      p_media_title: title.title || title.name
    }
  );

  if (error) throw error;

  return {
    id: data[0].party_id,
    code: data[0].party_code
  };
}

// Join an existing watch party
export async function joinParty(code) {
  await getUser();

  const { data, error } = await supabase.rpc(
    "join_watch_party",
    { p_code: code }
  );

  if (error) throw error;

  return data;
}

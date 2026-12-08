// Supabase client for CLIENT components (code that runs in the browser).
//
// Use it for things the visitor does on the page: submitting the signup
// and login forms, logging out. In the browser, @supabase/ssr stores the
// session in cookies automatically, so the server can read the same login.

import { createBrowserClient } from "@supabase/ssr";
import { supabaseUrl, supabaseAnonKey } from "./env";

export function createClient() {
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}

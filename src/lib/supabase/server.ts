// Supabase client for the SERVER: server components, server actions and
// route handlers.
//
// The server has no browser storage. It only knows who you are from the
// cookies sent with the request, so this client is wired to Next.js's
// cookie store. Call createClient() fresh inside each request — never keep
// one in a shared variable, or one visitor's cookies could leak into
// another visitor's request.

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseUrl, supabaseAnonKey } from "./env";

export async function createClient() {
  // In Next.js 15+ cookies() is async, so it must be awaited.
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Server components are not allowed to write cookies. If this
          // client is used in one and Supabase tries to save a refreshed
          // session, we ignore it on purpose: src/proxy.ts refreshes the
          // session on every request, so the cookie is written there.
        }
      },
    },
  });
}

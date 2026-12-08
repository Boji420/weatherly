// Runs on the server BEFORE every matching request reaches a page.
//
// Next.js 16 calls this file proxy.ts (it was middleware.ts up to v15).
// A file with the old name is silently ignored on 16.
//
// Job 1: keep the login session fresh. Supabase's access token expires
// after a while. Here we ask Supabase who the user is; if the token has
// expired, Supabase uses the refresh token to issue a new one, and we
// write the new cookies onto the response going back to the browser.
//
// Job 2: send people to the right place. Logged-out visitors cannot open
// /dashboard; logged-in visitors skip /login and /signup.
//
// This is the first gate, not the only one: the dashboard page checks the
// user again itself, so a mistake here can never expose it on its own.

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseUrl, supabaseAnonKey } from "@/lib/supabase/env";

export async function proxy(request: NextRequest) {
  // The response we will send on. It may be rebuilt below if Supabase
  // refreshes the session, so it is a `let`.
  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        // 1. Put the new cookies on the incoming request, so the page
        //    rendered for THIS request already sees the fresh session.
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        // 2. Rebuild the response from the updated request.
        response = NextResponse.next({ request });
        // 3. Put the cookies on the response, so the BROWSER stores them.
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        // 4. No-cache headers from Supabase, so a CDN never stores one
        //    person's login cookie and serves it to someone else.
        Object.entries(headers).forEach(([key, value]) =>
          response.headers.set(key, value),
        );
      },
    },
  });

  // Nothing may run between creating the client and this call.
  // getUser() checks the token with the Supabase auth server (it does not
  // just trust the cookie), and triggers the refresh described above.
  // `user` is null when nobody is logged in or the cookie is invalid.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isProtected = path === "/dashboard" || path.startsWith("/dashboard/");
  const isAuthPage = path === "/login" || path === "/signup";

  // Rule 1: logged out and trying to reach the dashboard -> go to login.
  if (!user && isProtected) {
    return redirectTo("/login", request, response);
  }

  // Rule 2: already logged in and opening login/signup -> go to dashboard.
  if (user && isAuthPage) {
    return redirectTo("/dashboard", request, response);
  }

  // Otherwise let the request through. Always return THIS response
  // object: it is the one carrying the refreshed cookies.
  return response;
}

// A redirect is a brand-new response, so it would NOT carry the cookies
// Supabase may have just refreshed onto `response`. Copy them (and the
// no-cache headers) across, otherwise the visitor would lose the fresh
// session on the very request that redirected them.
function redirectTo(
  pathname: string,
  request: NextRequest,
  response: NextResponse,
): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";

  const redirect = NextResponse.redirect(url);
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  ["cache-control", "expires", "pragma"].forEach((key) => {
    const value = response.headers.get(key);
    if (value) redirect.headers.set(key, value);
  });
  return redirect;
}

export const config = {
  matcher: [
    // Run on everything EXCEPT:
    // - /auth/...   the email-confirmation route handles the session itself
    //               (it is where a not-yet-logged-in user BECOMES logged in)
    // - Next.js build files, the image optimiser, the favicon, image files.
    //   Those never need a login check.
    "/((?!auth/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

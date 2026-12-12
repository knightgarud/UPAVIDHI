import { createServerClient } from "@supabase/ssr";
import {
  NextResponse,
  type NextRequest,
} from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      "Supabase environment variables are missing."
    );
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabasePublishableKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },

        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          supabaseResponse = NextResponse.next({
            request,
          });

          cookiesToSet.forEach(
            ({ name, value, options }) => {
              supabaseResponse.cookies.set(
                name,
                value,
                options
              );
            }
          );

          Object.entries(headers).forEach(
            ([key, value]) => {
              supabaseResponse.headers.set(key, value);
            }
          );
        },
      },
    }
  );

  // Verify the user's authentication token.
  const { data, error } = await supabase.auth.getClaims();

  const isAuthenticated = Boolean(data && !error);

  const pathname = request.nextUrl.pathname;

  // Routes that do not require authentication.
  const publicRoutes = [
    "/",
    "/login",
    "/register",
    "/auth/callback",
  ];

  const isPublicRoute = publicRoutes.some(
    (route) =>
      pathname === route ||
      (route !== "/" && pathname.startsWith(route + "/"))
  );

  // Routes that require authentication.
  const protectedRoutes = [
    "/dashboard",
    "/sleep",
    "/books",
    "/ai",
  ];

  const isProtectedRoute = protectedRoutes.some(
    (route) =>
      pathname === route ||
      pathname.startsWith(route + "/")
  );

  // Preserve refreshed authentication cookies on redirects.
  function redirectWithCookies(url: URL) {
    const redirectResponse = NextResponse.redirect(url);

    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });

    return redirectResponse;
  }

  // Redirect unauthenticated users away from private pages.
  if (!isAuthenticated && isProtectedRoute) {
    const loginUrl = new URL("/login", request.url);

    return redirectWithCookies(loginUrl);
  }

  // Redirect authenticated users away from login and registration.
  if (
    isAuthenticated &&
    (pathname === "/login" || pathname === "/register")
  ) {
    const dashboardUrl = new URL("/dashboard", request.url);

    return redirectWithCookies(dashboardUrl);
  }

  return supabaseResponse;
}
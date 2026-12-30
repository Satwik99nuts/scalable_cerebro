import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse, type NextRequest, type NextFetchEvent } from 'next/server'
import { visualPreviewOnly } from '@/lib/preview-only'

const isProtectedRoute = createRouteMatcher(['/app(.*)'])

const authenticatedProxy = clerkMiddleware(async (auth, req) => {
  // Allow demo mode without requiring login so "Try Demo" works
  if (req.nextUrl.searchParams.get('demo') === 'true') {
    return NextResponse.next()
  }

  if (isProtectedRoute(req)) {
    await auth.protect({ unauthenticatedUrl: new URL('/sign-in', req.url).toString() })
  }
})

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  if (!visualPreviewOnly()) return authenticatedProxy(req, event);
  const path = req.nextUrl.pathname;
  if (path.startsWith("/api/") || path === "/api" || path.startsWith("/trpc") || path.startsWith("/__clerk")) {
    return NextResponse.json({ error: "Visual preview only. Live backend is disabled." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  if (path.startsWith("/sign-in") || path.startsWith("/sign-up") || (path.startsWith("/app") && (path !== "/app" || req.nextUrl.searchParams.get("demo") !== "true"))) {
    return NextResponse.redirect(new URL("/app?demo=true", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
    '/__clerk/:path*',
  ],
}

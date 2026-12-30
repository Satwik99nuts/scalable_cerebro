// Server-side only. Never accept URL/query/cookie switches for preview access.
export function visualPreviewOnly(): boolean {
  return process.env.VERCEL_ENV === "preview" &&
    (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY);
}

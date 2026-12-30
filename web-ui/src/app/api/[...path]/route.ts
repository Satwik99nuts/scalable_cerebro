import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { visualPreviewOnly } from "@/lib/preview-only";

async function proxy(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  if (visualPreviewOnly()) return NextResponse.json({ error: "Visual preview only. Live backend is disabled." }, { status: 503, headers: {"Cache-Control": "no-store"} });
  const { path } = await params;
  const { getToken } = await auth();
  const token = await getToken();
  if (path.some(p => p === "." || p === ".." || p.includes("/") || p.includes("\\"))) return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  const route = path.map(encodeURIComponent).join("/");
  const origin = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000";
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();
  const res = await fetch(origin.replace(/\/$/, "") + "/" + route + req.nextUrl.search,
    { method: req.method, headers, body, cache: "no-store", redirect: "error" });
  return new NextResponse(res.body, { status: res.status, headers: { "Content-Type": res.headers.get("Content-Type") || "application/json", "Cache-Control": "no-store" } });
}
export { proxy as GET, proxy as POST, proxy as PUT, proxy as DELETE };

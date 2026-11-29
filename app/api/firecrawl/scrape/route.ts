import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function isAllowedPublicHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    if (
      !host ||
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ||
      host === "[::1]" ||
      host === "[::]"
    ) return false;
    return true;
  } catch {
    return false;
  }
}

async function requireUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  return error || !user ? null : user;
}

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Sign in to use MYRAVEN Intelligence." }, { status: 401 });
  return NextResponse.json({
    configured: Boolean(process.env.FIRECRAWL_API_KEY),
    provider: "Firecrawl",
    mode: "website_content_extraction",
  });
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Sign in to use MYRAVEN Intelligence." }, { status: 401 });

  const apiKey = process.env.FIRECRAWL_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      error: "Firecrawl is not connected yet. Add FIRECRAWL_API_KEY to the Vercel project environment variables, then redeploy.",
      code: "FIRECRAWL_NOT_CONFIGURED",
    }, { status: 503 });
  }

  let body: { url?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter a valid website URL." }, { status: 400 });
  }

  if (!isAllowedPublicHttpsUrl(body.url)) {
    return NextResponse.json({ error: "Enter a public website address beginning with https://." }, { status: 400 });
  }

  try {
    const response = await fetch("https://api.firecrawl.dev/v2/scrape", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: body.url,
        formats: ["markdown"],
        onlyMainContent: true,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(45000),
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.success === false) {
      const message = typeof payload?.error === "string" ? payload.error : "Firecrawl could not extract this website.";
      return NextResponse.json({ error: message }, { status: response.status >= 500 ? 502 : 400 });
    }

    const data = payload?.data ?? payload;
    const markdown = typeof data?.markdown === "string" ? data.markdown : "";
    if (!markdown) {
      return NextResponse.json({ error: "The website was reached, but Firecrawl returned no readable page content." }, { status: 422 });
    }

    return NextResponse.json({
      success: true,
      url: typeof data?.metadata?.sourceURL === "string" ? data.metadata.sourceURL : body.url,
      title: typeof data?.metadata?.title === "string" ? data.metadata.title : new URL(body.url).hostname,
      description: typeof data?.metadata?.description === "string" ? data.metadata.description : "",
      markdown: markdown.slice(0, 30000),
      truncated: markdown.length > 30000,
      provider: "Firecrawl",
    });
  } catch {
    return NextResponse.json({ error: "Firecrawl could not be reached. Please try again shortly." }, { status: 502 });
  }
}

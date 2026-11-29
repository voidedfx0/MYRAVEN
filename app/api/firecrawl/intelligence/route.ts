import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const categories = new Set(["provider", "currency", "services", "general"]);

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Sign in to use MYRAVEN Intelligence." }, { status: 401 });
  }

  const apiKey = process.env.FIRECRAWL_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      error: "Firecrawl is not connected yet. Add FIRECRAWL_API_KEY to the MYRAVEN Vercel project and redeploy.",
      code: "FIRECRAWL_NOT_CONFIGURED",
    }, { status: 503 });
  }

  let body: { query?: unknown; category?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Enter a research question." }, { status: 400 });
  }

  const query = String(body.query ?? "").trim().slice(0, 400);
  const category = String(body.category ?? "general").toLowerCase();
  if (query.length < 4) return NextResponse.json({ error: "Enter at least four characters to research." }, { status: 400 });
  if (!categories.has(category)) return NextResponse.json({ error: "Choose a supported research category." }, { status: 400 });

  const focus: Record<string, string> = {
    provider: "official bank or payment provider website, supported countries, payment methods, fees, licensing and eligibility",
    currency: "trusted financial market sources, exchange-rate data providers, rate timestamps and currency market information",
    services: "official financial service provider, country availability, eligibility, requirements and supported payment methods",
    general: "reliable official financial information and primary sources",
  };

  try {
    const response = await fetch("https://api.firecrawl.dev/v2/search", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query: query + " " + focus[category], limit: 6, sources: ["web"] }),
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.success === false) {
      return NextResponse.json({ error: typeof payload?.error === "string" ? payload.error : "Firecrawl research could not be completed." }, { status: response.status >= 500 ? 502 : 400 });
    }
    const raw = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload?.data?.web) ? payload.data.web : [];
    const results = raw.slice(0, 6).map((item: Record<string, unknown>) => {
      const metadata = typeof item.metadata === "object" && item.metadata !== null
        ? item.metadata as Record<string, unknown> : {};
      return {
        title: String(item.title ?? metadata.title ?? "Source").slice(0, 240),
        url: String(item.url ?? item.link ?? ""),
        description: String(item.description ?? item.snippet ?? metadata.description ?? "").slice(0, 700),
      };
    }).filter((item: { url: string }) => {
      try { const url = new URL(item.url); return url.protocol === "https:"; } catch { return false; }
    });
    return NextResponse.json({
      success: true,
      category,
      query,
      results,
      researchedAt: new Date().toISOString(),
      note: "Search results are leads for review, not proof of licensing, account ownership, live exchange rates or payment availability. Open the original source and verify critical details independently.",
      provider: "Firecrawl",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Firecrawl could not be reached. Please try again shortly." }, { status: 502 });
  }
}

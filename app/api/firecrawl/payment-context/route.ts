import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const allowedCountries = new Set(["NG","GH","KE","US","ZA","UG","TZ","RW","ZM","MW","SL","SN","CI","CM","EG","ET","GA","CG","TD","IN"]);

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Sign in before checking provider information." }, { status: 401 });

  let body: { countryCode?: unknown; bankName?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid provider research request." }, { status: 400 });
  }
  const countryCode = String(body.countryCode ?? "").trim().toUpperCase();
  const bankName = String(body.bankName ?? "").trim().slice(0, 140);
  if (!allowedCountries.has(countryCode) || bankName.length < 2) {
    return NextResponse.json({ error: "Choose a supported country and bank." }, { status: 400 });
  }

  const apiKey = process.env.FIRECRAWL_API_KEY;
  if (!apiKey) return NextResponse.json({
    configured: false,
    status: "not_configured",
    sources: [],
    note: "Firecrawl provider research is not connected yet. The account-name result, if shown, comes from Flutterwave's test account-resolution API, not Firecrawl.",
  });

  try {
    const response = await fetch("https://api.firecrawl.dev/v2/search", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query: `official website ${bankName} bank in ${countryCode} supported payment methods customer security`, limit: 4, sources: ["web"] }),
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.success === false) {
      return NextResponse.json({ configured: true, status: "unavailable", sources: [], note: "Firecrawl could not research this bank right now. The bank account name result is separate." });
    }
    const rows = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload?.data?.web) ? payload.data.web : [];
    const sources = rows.slice(0, 4).map((item: Record<string, unknown>) => ({
      title: String(item.title ?? "Source").slice(0, 180),
      url: String(item.url ?? ""),
      description: String(item.description ?? item.snippet ?? "").slice(0, 300),
    })).filter((item: { url: string }) => {
      try { return new URL(item.url).protocol === "https:"; } catch { return false; }
    });
    return NextResponse.json({
      configured: true,
      status: "completed",
      sources,
      note: "These are public research sources about the bank, not a guarantee of legitimacy or a verification of account ownership. Account-name matching is handled separately by the connected payment provider.",
      researchedAt: new Date().toISOString(),
      accountNumberSentToFirecrawl: false,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ configured: true, status: "unavailable", sources: [], note: "Firecrawl research is temporarily unavailable. The bank account-name check remains a separate provider result." });
  }
}

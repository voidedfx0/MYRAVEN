import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import countriesData from "@/src/data/funding-countries.json";

export const dynamic = "force-dynamic";

const countries = countriesData.countries as Array<{ code: string; name: string }>;
const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in before checking bank details." }, { status: 401 });

  let body: { country?: unknown; bankCode?: unknown; bankName?: unknown; accountNumber?: unknown; accountName?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid bank check request." }, { status: 400 });
  }

  const country = String(body.country ?? "").toUpperCase();
  const bankCode = String(body.bankCode ?? "").trim().slice(0, 80);
  const bankName = String(body.bankName ?? "").trim().slice(0, 140);
  const accountNumber = String(body.accountNumber ?? "").trim();
  const accountName = String(body.accountName ?? "").trim().slice(0, 140);

  if (!countries.some((item) => item.code === country)) return NextResponse.json({ error: "Choose a valid recipient country." }, { status: 400 });
  if (!bankCode || !bankName) return NextResponse.json({ error: "Choose a bank from the MYRAVEN reference directory." }, { status: 400 });
  if (!/^[A-Za-z0-9 -]{4,34}$/.test(accountNumber)) return NextResponse.json({ error: "Enter a valid account number format (4–34 letters or digits)." }, { status: 400 });

  let bankListed = false;
  let sourceUrl = "https://github.com/AbYT101/Global-bank-data";
  try {
    const directoryResponse = await fetch("https://raw.githubusercontent.com/AbYT101/Global-bank-data/main/data/" + country + ".json", {
      cache: "no-store", signal: AbortSignal.timeout(10000),
    });
    if (directoryResponse.ok) {
      const rows: unknown = await directoryResponse.json();
      if (Array.isArray(rows)) {
        bankListed = rows.some((row) => {
          const item = row as Record<string, unknown>;
          const name = String(item.bank_name ?? "");
          const swift = String(item.swift_code ?? "").toUpperCase();
          return normalize(name) === normalize(bankName) || (swift && swift === bankCode.toUpperCase());
        });
      }
    }
  } catch { /* The result below reports the reference directory as unavailable. */ }

  const apiKey = process.env.FIRECRAWL_API_KEY;
  let researchSources: Array<{ title: string; url: string; description: string }> = [];
  let researchStatus: "completed" | "not_configured" | "unavailable" = "not_configured";
  if (apiKey) {
    try {
      const response = await fetch("https://api.firecrawl.dev/v2/search", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ query: `official website ${bankName} bank ${countries.find((item) => item.code === country)?.name}`, limit: 4, sources: ["web"] }),
        cache: "no-store", signal: AbortSignal.timeout(20000),
      });
      const payload = await response.json().catch(() => null);
      if (response.ok && payload?.success !== false) {
        const rows = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload?.data?.web) ? payload.data.web : [];
        researchSources = rows.slice(0, 4).map((row: Record<string, unknown>) => ({
          title: String(row.title ?? "Source").slice(0, 180),
          url: String(row.url ?? ""),
          description: String(row.description ?? row.snippet ?? "").slice(0, 300),
        })).filter((row: { url: string }) => {
          try { return new URL(row.url).protocol === "https:"; } catch { return false; }
        });
        researchStatus = "completed";
      } else researchStatus = "unavailable";
    } catch { researchStatus = "unavailable"; }
  }

  return NextResponse.json({
    success: true,
    country,
    bankName,
    bankListedInReferenceDirectory: bankListed,
    referenceDirectory: bankListed ? "match" : "no_match_or_unavailable",
    firecrawlResearch: researchStatus,
    researchSources,
    accountNumberFormat: "basic_format_only",
    accountOwnership: "not_verified",
    accountNameMatch: "not_available",
    accountNumberProcessedByFirecrawl: false,
    message: bankListed
      ? "This bank appears in MYRAVEN's independent reference directory. That does not prove it is currently licensed, payout-enabled, or that this account belongs to the named person."
      : "The selected bank could not be confirmed in the reference directory. Verify it with the bank or a regulated payment provider before sending.",
    payoutEnabled: false,
    nextStep: "Account-name enquiry and local-bank payout execution require a connected bank or payment-provider API. MYRAVEN will not submit this bank transfer until that integration is active.",
    checkedAt: new Date().toISOString(),
    sourceUrl,
  }, { headers: { "Cache-Control": "no-store" } });
}

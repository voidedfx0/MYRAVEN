import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const supported = new Set(["NGN", "GHS", "KES", "USD", "EUR", "GBP", "CHF", "CAD", "AUD", "ZAR"]);

export async function GET(request: Request) {
  const currency = new URL(request.url).searchParams.get("currency")?.toUpperCase() ?? "NGN";
  if (!supported.has(currency)) return NextResponse.json({ error: "Unsupported local currency." }, { status: 400 });
  try {
    const response = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd," + currency.toLowerCase(), {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    const payload = await response.json();
    const usd = Number(payload?.solana?.usd);
    const local = Number(payload?.solana?.[currency.toLowerCase()]);
    if (!response.ok || !Number.isFinite(usd) || !Number.isFinite(local) || usd <= 0 || local <= 0) {
      return NextResponse.json({ error: "Live SOL conversion rate is unavailable." }, { status: 502 });
    }
    return NextResponse.json({ asset: "SOL", currency, usd, local, updatedAt: new Date().toISOString(), source: "CoinGecko spot price" });
  } catch {
    return NextResponse.json({ error: "Live SOL conversion rate is unavailable right now." }, { status: 502 });
  }
}

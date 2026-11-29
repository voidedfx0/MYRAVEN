import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const supportedCountries = new Set(["CM","CI","CG","EG","ET","GA","GH","IN","KE","MW","NG","RW","SL","SN","TD","TZ","UG","US","ZA","ZM"]);

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to view supported recipient banks." }, { status: 401 });

  const country = new URL(request.url).searchParams.get("country")?.trim().toUpperCase() ?? "";
  if (!/^[A-Z]{2}$/.test(country) || !supportedCountries.has(country)) {
    return NextResponse.json({ error: "Bank directory is not available for this country through the connected provider." }, { status: 400 });
  }
  if (process.env.MYRAVEN_MODE !== "test") {
    return NextResponse.json({ error: "Bank directory lookup is available only in MYRAVEN test mode." }, { status: 503 });
  }
  const secretKey = process.env.FLW_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json({ error: "Flutterwave test credentials are not connected, so the bank directory cannot load yet." }, { status: 503 });
  }

  try {
    const response = await fetch(`https://api.flutterwave.com/v3/banks/${country}?include_provider_type=1`, {
      headers: { Authorization: `Bearer ${secretKey}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.status !== "success" || !Array.isArray(payload?.data)) {
      return NextResponse.json({ error: "Flutterwave could not return banks for this country right now." }, { status: 502 });
    }
    const banks = payload.data
      .filter((bank: { code?: unknown; name?: unknown }) => typeof bank.code === "string" && typeof bank.name === "string")
      .map((bank: { id?: unknown; code: string; name: string }) => ({
        id: typeof bank.id === "number" ? bank.id : undefined,
        code: bank.code,
        name: bank.name,
      }));
    return NextResponse.json({ country, banks, source: "flutterwave_test_directory", verifiedForPayout: false });
  } catch {
    return NextResponse.json({ error: "Bank directory lookup timed out. Try again." }, { status: 502 });
  }
}

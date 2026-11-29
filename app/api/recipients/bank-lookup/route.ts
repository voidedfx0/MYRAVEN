import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const supportedCountries = new Set(["CM","CI","CG","EG","ET","GA","GH","IN","KE","MW","NG","RW","SL","SN","TD","TZ","UG","US","ZA","ZM"]);

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in before verifying a bank recipient." }, { status: 401 });
  if (process.env.MYRAVEN_MODE !== "test") {
    return NextResponse.json({ error: "Bank recipient lookup is available only in MYRAVEN test mode." }, { status: 503 });
  }
  const secretKey = process.env.FLW_SECRET_KEY;
  if (!secretKey) return NextResponse.json({ error: "Flutterwave test credentials are not connected, so account-name verification is unavailable." }, { status: 503 });

  let body: { countryCode?: string; bankCode?: string; accountNumber?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid bank verification request." }, { status: 400 });
  }
  const countryCode = String(body.countryCode ?? "").trim().toUpperCase();
  const bankCode = String(body.bankCode ?? "").trim();
  const accountNumber = String(body.accountNumber ?? "").replace(/\s+/g, "");
  if (!supportedCountries.has(countryCode) || !bankCode || !/^[0-9A-Za-z-]{5,24}$/.test(accountNumber)) {
    return NextResponse.json({ error: "Choose a supported country and bank, then enter a valid account number." }, { status: 400 });
  }

  try {
    const directoryResponse = await fetch(`https://api.flutterwave.com/v3/banks/${countryCode}?include_provider_type=1`, {
      headers: { Authorization: `Bearer ${secretKey}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
    });
    const directory = await directoryResponse.json().catch(() => null);
    const bankBelongsToCountry = directoryResponse.ok && directory?.status === "success"
      && Array.isArray(directory?.data)
      && directory.data.some((bank: { code?: unknown }) => String(bank.code ?? "") === bankCode);
    if (!bankBelongsToCountry) {
      return NextResponse.json({ error: "That bank is not listed for the selected country. Choose a bank from the country list." }, { status: 400 });
    }

    const response = await fetch("https://api.flutterwave.com/v3/accounts/resolve", {
      method: "POST",
      headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ account_number: accountNumber, account_bank: bankCode }),
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
    });
    const payload = await response.json().catch(() => null);
    const accountName = payload?.data?.account_name;
    if (!response.ok || payload?.status !== "success" || typeof accountName !== "string" || !accountName.trim()) {
      return NextResponse.json({ error: "The provider could not verify that account. Check the country, bank and account number." }, { status: 422 });
    }
    return NextResponse.json({
      verified: true,
      accountName: accountName.trim(),
      accountNumber: payload.data.account_number ?? accountNumber,
      countryCode,
      bankCode,
      note: "Account name matched by Flutterwave test environment. This does not initiate a payout.",
    });
  } catch {
    return NextResponse.json({ error: "Bank account verification timed out. Try again." }, { status: 502 });
  }
}

import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { createClient as createSupabaseAdmin } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const requestUrl = new URL(request.url);
  const manualKey = requestUrl.searchParams.get("key") ?? "";
  const expectedManualKey = secret ? createHash("sha256").update(secret).digest() : null;
  const suppliedManualKey = /^[a-f0-9]{64}$/i.test(manualKey) ? Buffer.from(manualKey, "hex") : Buffer.alloc(0);
  const manualAuthorized = Boolean(expectedManualKey && suppliedManualKey.length === expectedManualKey.length &&
    timingSafeEqual(suppliedManualKey, expectedManualKey));
  const authorized = Boolean(secret && (
    request.headers.get("authorization") === "Bearer " + secret ||
    request.headers.get("x-myraven-cron-secret") === secret ||
    manualAuthorized
  ));
  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return NextResponse.json({ error: "Reconciliation service is not configured." }, { status: 503 });

  const admin = createSupabaseAdmin(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const [{ data: deposits, error: depositsError }, { data: transfers, error: transfersError }] = await Promise.all([
    admin.from("funding_deposits")
      .select("id,user_id,metadata,target_asset,status")
      .eq("status", "converting")
      .order("updated_at", { ascending: true })
      .limit(5),
    admin.from("ledger_transactions")
      .select("user_id")
      .eq("source_type", "transfer")
      .eq("status", "pending")
      .limit(20),
  ]);
  if (depositsError || transfersError) return NextResponse.json({ error: "Could not load pending MYRAVEN transactions." }, { status: 503 });

  const base = requestUrl;
  let fundingChecks = 0;
  for (const deposit of deposits ?? []) {
    if (deposit.metadata?.payment_state !== "successful" ||
        deposit.metadata?.environment !== "test" ||
        String(deposit.target_asset).toUpperCase() !== "SOL") continue;
    try {
      await fetch(new URL("/api/funding/settle", base), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + secret },
        body: JSON.stringify({ deposit_id: deposit.id, user_id: deposit.user_id }),
        cache: "no-store",
        signal: AbortSignal.timeout(25000),
      });
      fundingChecks += 1;
    } catch (error) {
      console.error("[MYRAVEN cron] funding reconciliation request failed", deposit.id, error instanceof Error ? error.message : "unknown error");
    }
  }

  const userIds = [...new Set((transfers ?? []).map((row) => String(row.user_id)).filter(Boolean))];
  const transferResults = await Promise.all(userIds.map(async (userId) => {
    try {
      const target = new URL("/api/activity/recent", base);
      target.searchParams.set("userId", userId);
      const response = await fetch(target, {
        headers: { Authorization: "Bearer " + secret },
        cache: "no-store",
        signal: AbortSignal.timeout(25000),
      });
      return response.ok;
    } catch (error) {
      console.error("[MYRAVEN cron] transfer reconciliation request failed", userId, error instanceof Error ? error.message : "unknown error");
      return false;
    }
  }));

  return NextResponse.json({
    ok: true,
    fundingChecks,
    transferUsersChecked: userIds.length,
    transferUsersSucceeded: transferResults.filter(Boolean).length,
    checkedAt: new Date().toISOString(),
  });
}

export async function POST(request: Request) {
  return GET(request);
}

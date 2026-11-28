import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseAdmin } from "@supabase/supabase-js";
import { PrivyClient } from "@privy-io/node";


function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? value as Record<string, unknown> : {};
}

function findSignature(value: unknown, depth = 0): string | null {
  if (depth > 10 || value === null || value === undefined) return null;
  if (typeof value === "string") return /^[1-9A-HJ-NP-Za-km-z]{80,100}$/.test(value) ? value : null;
  if (Array.isArray(value)) {
    for (const item of value) { const found = findSignature(item, depth + 1); if (found) return found; }
    return null;
  }
  if (typeof value !== "object") return null;
  for (const child of Object.values(value as Record<string, unknown>)) {
    const found = findSignature(child, depth + 1);
    if (found) return found;
  }
  return null;
}


async function rpc(method: string, params: unknown[]) {
  const endpoints = [...new Set([process.env.SOLANA_RPC_URL, "https://api.devnet.solana.com"].filter((value): value is string => Boolean(value)))];
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: "myraven-transfer-reconcile", method, params }),
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      });
      const payload = await response.json().catch(() => null);
      if (response.ok && !payload?.error && payload?.result !== undefined) return payload.result;
    } catch {
      // Try the public Devnet RPC if the configured provider is unavailable.
    }
  }
  throw new Error("Solana Devnet RPC request failed on configured and public endpoints.");
}

async function findConfirmedOutgoingSignature(address: string, lamports: number, createdAt: string): Promise<string | null> {
  const entries = await rpc("getSignaturesForAddress", [address, { limit: 100, commitment: "confirmed" }]);
  const created = new Date(createdAt).getTime();
  for (const entry of Array.isArray(entries) ? entries : []) {
    if (!entry?.signature || entry.err || !["confirmed", "finalized"].includes(String(entry.confirmationStatus))) continue;
    if (Number.isFinite(created) && entry.blockTime && Math.abs(Number(entry.blockTime) * 1000 - created) > 15 * 60 * 1000) continue;
    const tx = await rpc("getTransaction", [entry.signature, { commitment: "confirmed", encoding: "jsonParsed", maxSupportedTransactionVersion: 0 }]);
    if (!tx || tx.meta?.err) continue;
    const instructions = [
      ...(tx.transaction?.message?.instructions ?? []),
      ...((tx.meta?.innerInstructions ?? []).flatMap((group: Record<string, unknown>) => Array.isArray(group.instructions) ? group.instructions : [])),
    ];
    const matches = instructions.some((instruction: Record<string, unknown>) => {
      const parsed = record(instruction.parsed);
      const info = record(parsed.info);
      return instruction.program === "system" && parsed.type === "transfer" &&
        info.source === address && Number(info.lamports) === lamports;
    });
    if (matches) return String(entry.signature);
  }
  return null;
}

async function signatureConfirmed(signature: string): Promise<boolean> {
  const response = await fetch(process.env.SOLANA_RPC_URL || "https://api.devnet.solana.com", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: "myraven-activity-reconcile", method: "getSignatureStatuses", params: [[signature], { searchTransactionHistory: true }] }),
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.error) return false;
  const status = payload?.result?.value?.[0];
  return !status?.err && ["confirmed", "finalized"].includes(String(status?.confirmationStatus));
}

async function reconcilePendingTransfers(userId: string, rows: Array<{ id: string; source_reference: string; status: string; description: string | null; created_at: string }>) {
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;
  const appSecret = process.env.PRIVY_APP_SECRET;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!appId || !appSecret || !url || !serviceKey || !rows.length) return;
  const admin = createSupabaseAdmin(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: wallet } = await admin.from("user_solana_wallets")
    .select("provider_wallet_reference,wallet_address,status,network,custody_provider")
    .eq("user_id", userId).maybeSingle();
  if (!wallet?.provider_wallet_reference || wallet.status !== "provisioned" ||
      wallet.network !== "solana-devnet" || wallet.custody_provider !== "privy") return;
  const privy = new PrivyClient({ appId, appSecret });
  for (const row of rows) {
    try {
      const result = await privy.wallets().actions.get(row.source_reference, {
        wallet_id: String(wallet.provider_wallet_reference),
        include: "steps",
      });
      const root = record(result);
      const data = record(root.data);
      const action = record(root.action ?? data.action ?? data ?? root);
      let status = String(action.status ?? "pending").toLowerCase();
      const finalFailure = ["failed", "rejected", "cancelled", "canceled", "reverted"].includes(status);
      if (!finalFailure) {
        const signature = findSignature(action);
        let confirmed = Boolean(signature && await signatureConfirmed(signature));
        // Fallback to the sender wallet's own confirmed history. Require the exact
        // SOL amount and a transaction within 15 minutes of this ledger entry.
        if (!confirmed) {
          const amount = String(row.description ?? "").match(/^Sent\\s+([0-9]+(?:\\.[0-9]+)?)\\s+SOL/i);
          const lamports = amount ? Math.round(Number(amount[1]) * 1_000_000_000) : 0;
          if (lamports > 0 && wallet.wallet_address) {
            confirmed = Boolean(await findConfirmedOutgoingSignature(String(wallet.wallet_address), lamports, row.created_at));
          }
        }
        if (confirmed) status = "confirmed";
      }
      const succeeded = ["succeeded", "success", "confirmed", "completed", "complete"].includes(status);
      const failed = ["failed", "rejected", "cancelled", "canceled", "reverted"].includes(status);
      if (!succeeded && !failed) continue;
      await admin.from("ledger_transactions").update({ status: succeeded ? "posted" : "failed" })
        .eq("id", row.id).eq("user_id", userId).eq("status", "pending");
      if (succeeded) {
        const { data: existing } = await admin.from("notifications").select("id")
          .eq("user_id", userId).contains("data", { action_id: row.source_reference }).limit(1);
        if (!existing?.length) {
          const sent = String(row.description ?? "").startsWith("Sent ");
          await admin.from("notifications").insert({
            user_id: userId,
            category: "payment",
            title: sent ? "SOL sent successfully" : "You received SOL 🎉",
            body: String(row.description ?? "Your SOL transfer") + (sent ? ". Confirmed on Solana Devnet." : ". Confirmed on Solana Devnet and available in your wallet."),
            data: { action_id: row.source_reference, type: sent ? "sent" : "received", asset: "SOL", network: "solana-devnet" },
          });
        }
      }
    } catch (error) {
      console.error("[MYRAVEN activity reconciliation]", row.source_reference, error instanceof Error ? error.message : "unknown error");
    }
  }
}

export const dynamic = "force-dynamic";

function formatAmount(value: number | string, currency: string) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return String(value) + " " + currency;
  return amount.toLocaleString("en-US", { maximumFractionDigits: 8 }) + " " + currency;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const cronSecret = process.env.CRON_SECRET;
  const cronAuthorized = Boolean(cronSecret && request.headers.get("authorization") === "Bearer " + cronSecret);
  let userId = "";
  let supabase: Awaited<ReturnType<typeof createClient>> | ReturnType<typeof createSupabaseAdmin>;
  if (cronAuthorized && /^[0-9a-f-]{36}$/i.test(String(url.searchParams.get("userId") ?? ""))) {
    userId = String(url.searchParams.get("userId"));
    const serviceUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceUrl || !serviceKey) return NextResponse.json({ error: "Activity reconciliation is not configured." }, { status: 503 });
    supabase = createSupabaseAdmin(serviceUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  } else {
    supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to view activity." }, { status: 401 });
    userId = user.id;
  }

  const [initialTransactions, depositsResult] = await Promise.all([
    supabase.from("ledger_transactions")
      .select("id,source_type,source_reference,status,description,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase.from("funding_deposits")
      .select("id,input_currency,input_amount,target_asset,credited_output_amount,status,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  if (initialTransactions.error || depositsResult.error) {
    return NextResponse.json({ error: "Recent activity is temporarily unavailable." }, { status: 503 });
  }

  const pending = (initialTransactions.data ?? []).filter((item) =>
    item.source_type === "transfer" && item.status === "pending"
  );
  await reconcilePendingTransfers(userId, pending);

  const transactionsResult = await supabase.from("ledger_transactions")
    .select("id,source_type,source_reference,status,description,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(10);

  if (transactionsResult.error) {
    return NextResponse.json({ error: "Recent activity is temporarily unavailable." }, { status: 503 });
  }

  const transfers = (transactionsResult.data ?? []).map((item) => {
    const description = item.description ?? "MYRAVEN transfer";
    const sent = description.startsWith("Sent ");
    const received = description.startsWith("Received ");
    const status = item.status === "posted" ? "Successful" : item.status === "failed" ? "Failed" : "Pending";
    const amountMatch = description.match(/(?:Sent|Received)\s+([0-9]+(?:\.[0-9]+)?\s+[A-Z]+)/i);
    return {
      id: String(item.id),
      title: sent ? "Sent" : received ? "Received" : "Payment",
      detail: description,
      amount: amountMatch ? amountMatch[1] : "",
      status,
      category: item.status === "pending" ? "Pending" : sent ? "Sent" : received ? "Received" : "Pending",
      createdAt: item.created_at,
      time: new Date(item.created_at).toLocaleString(),
      reference: item.source_reference,
    };
  });

  const funding = (depositsResult.data ?? []).map((item) => {
    const credited = item.status === "credited" && item.credited_output_amount != null;
    const failed = ["failed", "cancelled", "expired", "recovery_pending"].includes(item.status);
    return {
      id: "fund-" + String(item.id),
      title: "Wallet funding",
      detail: formatAmount(item.input_amount, item.input_currency) + " payment · " + item.target_asset,
      amount: credited ? "+" + formatAmount(item.credited_output_amount as number | string, item.target_asset) : formatAmount(item.input_amount, item.input_currency),
      status: credited ? "Successful · " + formatAmount(item.credited_output_amount as number | string, item.target_asset) + " credited" : failed ? item.status.replaceAll("_", " ") : item.status === "awaiting_payment" ? "Awaiting payment" : "Conversion pending",
      category: failed ? "Fund" : credited ? "Fund" : "Pending",
      createdAt: item.created_at,
      time: new Date(item.created_at).toLocaleString(),
    };
  });

  const activities = [...transfers, ...funding]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 2);

  return NextResponse.json({ activities }, { headers: { "Cache-Control": "no-store" } });
}

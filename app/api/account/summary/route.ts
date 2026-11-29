import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json({ error: "Sign in to view your MYRAVEN account." }, { status: 401 });
  }

  const [profileResult, accountsResult, transactionsResult, postedTransactionsResult] = await Promise.all([
    supabase.from("profiles")
      .select("myraven_id,display_name,first_name,last_name,country_code,preferred_language,account_type,account_number,created_at")
      .eq("id", user.id)
      .maybeSingle(),
    supabase.from("ledger_accounts")
      .select("id,asset_code,network_code,account_type")
      .eq("user_id", user.id)
      .eq("is_active", true),
    supabase.from("ledger_transactions")
      .select("id,source_type,source_reference,status,description,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(25),
    supabase.from("ledger_transactions")
      .select("id")
      .eq("user_id", user.id)
      .eq("status", "posted"),
  ]);

  const initialError = profileResult.error || accountsResult.error || transactionsResult.error || postedTransactionsResult.error;
  if (initialError) {
    return NextResponse.json({ error: "Account data is temporarily unavailable." }, { status: 503 });
  }

  const accounts = accountsResult.data ?? [];
  const postedTransactionIds = (postedTransactionsResult.data ?? []).map((transaction) => transaction.id);
  let entries: Array<{ account_id: string; direction: string; amount: string | number; asset_code: string }> = [];

  if (postedTransactionIds.length > 0) {
    const entriesResult = await supabase.from("ledger_entries")
      .select("account_id,direction,amount,asset_code")
      .eq("user_id", user.id)
      .in("transaction_id", postedTransactionIds);

    if (entriesResult.error) {
      return NextResponse.json({ error: "Your posted balance entries could not be loaded." }, { status: 503 });
    }
    entries = entriesResult.data ?? [];
  }

  const balanceByAccount = new Map<string, number>();
  for (const account of accounts) balanceByAccount.set(account.id, 0);

  for (const entry of entries) {
    if (!balanceByAccount.has(entry.account_id)) continue;
    const amount = Number(entry.amount);
    if (!Number.isFinite(amount)) continue;
    const current = balanceByAccount.get(entry.account_id) ?? 0;
    balanceByAccount.set(entry.account_id, current + (entry.direction === "credit" ? amount : -amount));
  }

  const balances = accounts.map((account) => ({
    account_id: account.id,
    asset_code: account.asset_code,
    network_code: account.network_code,
    account_type: account.account_type,
    balance: String(balanceByAccount.get(account.id) ?? 0),
  }));

  const profile = profileResult.data;
  return NextResponse.json({
    profile: profile ? {
      ...profile,
      display_name: profile.display_name || [profile.first_name, profile.last_name].filter(Boolean).join(" ") || null,
    } : null,
    email: user.email ?? null,
    balances,
    transactions: transactionsResult.data ?? [],
    accountMode: "preview",
    moneyMovementEnabled: false,
    note: "Balances are calculated from posted ledger entries only. Pending, failed, and unverified funds are excluded.",
  });
}

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type ActivityRow = {
  id: string;
  category: "sent" | "received" | "fund" | "pending" | "proof";
  title: string;
  detail: string;
  amount: string;
  status: string;
  created_at: string;
  reference: string;
  counterparty: string;
  fee?: string;
  signature?: string;
  events?: Array<{ stage: string; description: string; created_at: string }>;
  progress?: Array<{ stage: string; state: string }>;
};

function titleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function metadataValue(value: unknown, keys: string[]): string | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  for (const key of keys) {
    const candidate = record[key];
    if ((typeof candidate === "string" || typeof candidate === "number") && String(candidate).trim()) return String(candidate);
  }
  return null;
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json({ error: "Sign in to view your MYRAVEN account." }, { status: 401 });
  }

  const [profileResult, accountsResult, transactionsResult, depositsResult, walletResult, paymentIntentsResult, devnetProofsResult] = await Promise.all([
    supabase.from("profiles")
      .select("myraven_id,display_name,country_code,preferred_language,account_type,created_at")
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
      .limit(250),
    supabase.from("funding_deposits")
      .select("id,funding_method,provider_reference,input_amount,input_currency,target_asset,credited_output_amount,quoted_output_amount,status,blockchain_signature,created_at,updated_at,metadata")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(250),
    supabase.from("user_solana_wallets")
      .select("wallet_address,network,status")
      .eq("user_id", user.id)
      .eq("network", "solana-devnet")
      .eq("status", "provisioned")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("payment_intents")
      .select("id,sender_user_id,recipient_user_id,recipient_label,amount,source_currency,target_currency,quoted_recipient_amount,status,created_at,updated_at")
      .or(`sender_user_id.eq.${user.id},recipient_user_id.eq.${user.id}`)
      .order("created_at", { ascending: false })
      .limit(250),
    supabase.from("solana_devnet_proofs")
      .select("id,signature,wallet_address,amount_lamports,fee_lamports,slot,block_time,status,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const queryError = profileResult.error || accountsResult.error || transactionsResult.error || depositsResult.error || walletResult.error || paymentIntentsResult.error || devnetProofsResult.error;
  if (queryError) {
    return NextResponse.json({ error: "Account data is temporarily unavailable." }, { status: 503 });
  }

  const transactions = transactionsResult.data ?? [];
  const deposits = depositsResult.data ?? [];
  const paymentIntents = paymentIntentsResult.data ?? [];
  const devnetProofs = devnetProofsResult.data ?? [];
  const paymentIntentIds = paymentIntents.map((intent) => intent.id);
  const [eventsResult, attemptsResult] = paymentIntentIds.length ? await Promise.all([
    supabase.from("payment_events")
      .select("payment_intent_id,stage,description,created_at,metadata")
      .in("payment_intent_id", paymentIntentIds)
      .order("created_at", { ascending: true }),
    supabase.from("payment_attempts")
      .select("payment_intent_id,provider_code,rail_code,status,external_reference,failure_code,started_at,completed_at")
      .in("payment_intent_id", paymentIntentIds)
      .order("started_at", { ascending: true }),
  ]) : [{ data: [], error: null }, { data: [], error: null }];
  if (eventsResult.error || attemptsResult.error) {
    return NextResponse.json({ error: "Payment history is temporarily unavailable." }, { status: 503 });
  }
  const paymentEvents = eventsResult.data ?? [];
  const paymentAttempts = attemptsResult.data ?? [];
  const activity: ActivityRow[] = [];

  const paymentStatusLabel: Record<string, string> = {
    draft: "Draft",
    awaiting_authorization: "Awaiting approval",
    authorized: "Authorized",
    processing: "Processing",
    completed: "Completed",
    failed: "Failed",
    cancelled: "Cancelled",
    recovery_pending: "Recovery pending",
    refunded: "Refunded",
  };
  const pendingPaymentStatuses = new Set(["draft", "awaiting_authorization", "authorized", "processing", "recovery_pending"]);

  for (const intent of paymentIntents) {
    const isSender = intent.sender_user_id === user.id;
    const isPending = pendingPaymentStatuses.has(intent.status);
    const counterparty = isSender
      ? (intent.recipient_label || "Recipient")
      : "MYRAVEN sender";
    const numericAmount = Number(isSender ? intent.amount : (intent.quoted_recipient_amount ?? intent.amount));
    const currency = isSender ? intent.source_currency : intent.target_currency;
    const amount = Number.isFinite(numericAmount)
      ? `${isSender ? "-" : "+"}${numericAmount.toLocaleString("en-US", { maximumFractionDigits: 8 })} ${currency}`
      : "";
    const intentEvents = paymentEvents.filter((event) => event.payment_intent_id === intent.id);
    const events = intentEvents
      .map((event) => ({ stage: titleCase(event.stage), description: event.description || titleCase(event.stage), created_at: event.created_at }));
    const eventMetadata = intentEvents.map((event) => event.metadata);
    const feeAmount = eventMetadata.map((metadata) => metadataValue(metadata, ["fee_amount", "feeAmount", "estimated_fee", "fee"])).find(Boolean);
    const feeCurrency = eventMetadata.map((metadata) => metadataValue(metadata, ["fee_currency", "feeCurrency", "currency"])).find(Boolean);
    const fee = feeAmount ? `${feeAmount} ${feeCurrency || intent.source_currency}` : undefined;
    const signature = eventMetadata.map((metadata) => metadataValue(metadata, ["solana_signature", "transaction_signature", "tx_signature", "signature", "blockchain_signature"])).find(Boolean) || undefined;
    const attempts = paymentAttempts.filter((attempt) => attempt.payment_intent_id === intent.id);
    const latestAttempt = attempts[attempts.length - 1];
    const reference = `MRV-${intent.id.replace(/-/g, "").slice(-10).toUpperCase()}`;
    const progressStages = [
      { stage: "Created", keys: ["created", "payment_created"] },
      { stage: "Recipient verified", keys: ["recipient_verified", "recipient_verification", "beneficiary_verified"] },
      { stage: "Authorized", keys: ["authorized", "authorization"] },
      { stage: "Solana confirmation", keys: ["solana_confirmation", "onchain_submitted", "confirmed_onchain", "settlement_confirmed"] },
      { stage: "Completed", keys: ["completed"] },
    ];
    const progress = progressStages.map((step) => {
      const matched = events.find((event) => step.keys.some((key) => event.stage.toLowerCase().replace(/[ -]/g, "_").includes(key)));
      return { stage: step.stage, state: matched?.description ?? "Not recorded yet" };
    });
    const row: ActivityRow = {
      id: `payment-${intent.id}`,
      category: isPending ? "pending" : isSender ? "sent" : "received",
      title: isSender ? "Sent" : "Received",
      detail: `${isSender ? "To" : "From"} ${counterparty} · ${intent.source_currency} → ${intent.target_currency}`,
      amount,
      status: paymentStatusLabel[intent.status] || titleCase(intent.status),
      created_at: intent.created_at,
      reference: latestAttempt?.external_reference || reference,
      counterparty,
      fee,
      signature,
      events,
      progress,
    };
    activity.push(row);
  }

  const paymentReferences = new Set(paymentIntents.map((intent) => intent.id));
  for (const transaction of transactions) {
    if (transaction.source_reference && paymentReferences.has(transaction.source_reference)) continue;
    const description = transaction.description || titleCase(transaction.source_type);
    const match = description.match(/\b(Sent|Received)\s+([0-9]+(?:\.[0-9]+)?)\s+([A-Z]{2,6})/i);
    const amount = match
      ? `${match[1].toLowerCase() === "sent" ? "-" : "+"}${match[2]} ${match[3].toUpperCase()}`
      : "";
    const isPending = transaction.status === "pending";
    const isReceived = /^received\b/i.test(description);
    const reference = transaction.source_reference || `MRV-${transaction.id.replace(/-/g, "").slice(-10).toUpperCase()}`;
    activity.push({
      id: `ledger-${transaction.id}`,
      category: isPending ? "pending" : isReceived ? "received" : "sent",
      title: isReceived ? "Received" : "Sent",
      detail: description,
      amount,
      status: transaction.status === "posted" ? "Confirmed · Ledger" : titleCase(transaction.status),
      created_at: transaction.created_at,
      reference,
      counterparty: description.match(/\b(?:to|from)\s+(.+?)(?:\s+(?:via|using|ref)\b|$)/i)?.[1] || "Details in reference",
    });
  }

  for (const proof of devnetProofs) {
    const solAmount = Number(proof.amount_lamports) / 1_000_000_000;
    activity.push({
      id: `devnet-proof-${proof.id}`,
      category: "proof",
      title: "Wallet test",
      detail: `Verified Solana Devnet self-transfer · ${proof.wallet_address.slice(0, 6)}…${proof.wallet_address.slice(-5)}`,
      amount: `${solAmount.toFixed(6)} SOL · test`,
      status: "Confirmed · Devnet",
      created_at: proof.block_time || proof.created_at,
      reference: `SOL-${String(proof.slot)}`,
      counterparty: "Your Phantom wallet",
      fee: `${(Number(proof.fee_lamports) / 1_000_000_000).toFixed(8)} SOL network fee`,
      signature: proof.signature,
      events: [{
        stage: "On-chain confirmation",
        description: "Transaction signature independently verified against Solana Devnet and saved to this account.",
        created_at: proof.block_time || proof.created_at,
      }],
    });
  }

  const pendingFundingStatuses = new Set(["created", "awaiting_payment", "processing", "converting", "submitted_onchain", "confirming", "recovery_pending"]);
  for (const deposit of deposits) {
    const treasury = deposit.metadata?.treasury_settlement;
    const verifiedSettlement = deposit.status === "credited"
      && treasury?.transfer_status === "confirmed"
      && treasury?.wallet_credited === true
      && Boolean(deposit.blockchain_signature)
      && Number(deposit.credited_output_amount) > 0;
    const outputAmount = Number(deposit.credited_output_amount ?? deposit.quoted_output_amount ?? 0);
    const amount = verifiedSettlement
      ? `+${outputAmount.toLocaleString("en-US", { maximumFractionDigits: 8 })} ${deposit.target_asset}`
      : `${Number(deposit.input_amount).toLocaleString("en-US", { maximumFractionDigits: 2 })} ${deposit.input_currency}`;
    const status = verifiedSettlement ? "Completed · Devnet"
      : deposit.status === "awaiting_payment" ? "Awaiting payment"
      : deposit.status === "converting" ? "Payment successful · conversion pending"
      : deposit.status === "submitted_onchain" || deposit.status === "confirming" ? "SOL settlement pending"
      : deposit.status === "credited" ? "Credit requires verification"
      : titleCase(deposit.status);
    const reference = deposit.provider_reference || `MRV-FUND-${deposit.id.replace(/-/g, "").slice(-8).toUpperCase()}`;
    const detail = `${titleCase(deposit.funding_method)} · ${deposit.input_currency} → ${deposit.target_asset}`;
    const fundingProgress = [
      {
        stage: "Payment",
        state: deposit.status === "created" || deposit.status === "awaiting_payment"
          ? "Awaiting Flutterwave confirmation"
          : deposit.status === "failed" ? "Failed"
          : "Payment received",
      },
      {
        stage: "Conversion",
        state: deposit.status === "converting" ? "In progress"
          : verifiedSettlement ? "Complete"
          : ["submitted_onchain", "confirming"].includes(deposit.status)
            ? "Submitted for settlement"
            : deposit.status === "failed" ? "Not completed"
            : "Waiting",
      },
      {
        stage: "Wallet credit",
        state: verifiedSettlement ? "Confirmed in Solana Devnet"
          : deposit.status === "confirming" || deposit.status === "submitted_onchain"
            ? "Awaiting confirmation"
            : "Not credited",
      },
    ];
    const row: ActivityRow = {
      id: `funding-${deposit.id}`,
      category: "fund",
      title: "Fund",
      detail,
      amount,
      status,
      created_at: deposit.created_at,
      reference,
      counterparty: "Your MYRAVEN wallet",
      fee: metadataValue(deposit.metadata, ["fee_amount", "feeAmount", "fee"]) ? `${metadataValue(deposit.metadata, ["fee_amount", "feeAmount", "fee"])} ${metadataValue(deposit.metadata, ["fee_currency", "feeCurrency"]) || deposit.input_currency}` : undefined,
      signature: deposit.blockchain_signature || undefined,
      progress: fundingProgress,
    };
    activity.push(row);
    if (pendingFundingStatuses.has(deposit.status)) {
      activity.push({ ...row, id: `pending-funding-${deposit.id}`, category: "pending" });
    }
  }

  activity.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  let balances: Array<{ account_id: string; asset_code: string; network_code: string; account_type: string; balance: string }> = [];
  let balanceSource: "ledger" | "solana_devnet" | null = null;
  let balanceError: string | null = null;
  const accounts = accountsResult.data ?? [];

  if (accounts.length > 0) {
    const { data: postedTransactions, error: postedError } = await supabase.from("ledger_transactions")
      .select("id")
      .eq("user_id", user.id)
      .eq("status", "posted");
    if (postedError) {
      balanceError = "Posted ledger transactions could not be checked.";
    } else {
      const transactionIds = (postedTransactions ?? []).map((transaction) => transaction.id);
      let entries: Array<{ account_id: string; direction: string; amount: string | number }> = [];
      if (transactionIds.length > 0) {
        const { data, error } = await supabase.from("ledger_entries")
          .select("account_id,direction,amount")
          .eq("user_id", user.id)
          .in("transaction_id", transactionIds);
        if (error) balanceError = "Posted ledger entries could not be loaded.";
        else entries = data ?? [];
      }
      if (!balanceError) {
        const totals = new Map<string, number>();
        for (const account of accounts) totals.set(account.id, 0);
        for (const entry of entries) {
          if (!totals.has(entry.account_id)) continue;
          const value = Number(entry.amount);
          if (!Number.isFinite(value)) continue;
          totals.set(entry.account_id, (totals.get(entry.account_id) ?? 0) + (entry.direction === "credit" ? value : -value));
        }
        balances = accounts.map((account) => ({
          account_id: account.id,
          asset_code: account.asset_code,
          network_code: account.network_code,
          account_type: account.account_type,
          balance: String(totals.get(account.id) ?? 0),
        }));
        balanceSource = "ledger";
      }
    }
  } else if (walletResult.data?.wallet_address) {
    const network = (process.env.SOLANA_NETWORK ?? "devnet").toLowerCase();
    const rpcUrl = process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com";
    let rpc: URL | null = null;
    try { rpc = new URL(rpcUrl); } catch { rpc = null; }
    const host = rpc?.hostname.toLowerCase() ?? "";
    const allowedHost = host === "api.devnet.solana.com" || host.startsWith("devnet.") || host.includes(".devnet.");
    if (network !== "devnet" || rpc?.protocol !== "https:" || !allowedHost) {
      balanceError = "MYRAVEN is locked to Solana Devnet. A valid Devnet RPC endpoint is required.";
    } else {
      try {
        const response = await fetch(rpcUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: "myraven-account-summary",
            method: "getBalance",
            params: [walletResult.data.wallet_address, { commitment: "confirmed" }],
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(9000),
        });
        const payload = await response.json();
        const lamports = Number(payload?.result?.value);
        if (!response.ok || payload?.error || !Number.isFinite(lamports)) {
          balanceError = "The Solana Devnet wallet balance could not be verified.";
        } else {
          balances = [{
            account_id: "solana-devnet-wallet",
            asset_code: "SOL",
            network_code: "SOLANA",
            account_type: "available",
            balance: String(lamports / 1_000_000_000),
          }];
          balanceSource = "solana_devnet";
        }
      } catch {
        balanceError = "The Solana Devnet balance lookup timed out. Refresh to try again.";
      }
    }
  } else {
    balanceError = "No active MYRAVEN Solana Devnet wallet is linked to this account.";
  }

  const profile = profileResult.data;
  return NextResponse.json({
    profile: profile ? {
      ...profile,
      display_name: profile.display_name || user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || null,
    } : {
      display_name: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || null,
      myraven_id: null,
      country_code: null,
      preferred_language: "en",
      account_type: "personal",
      created_at: null,
    },
    email: user.email ?? null,
    balances,
    balanceSource,
    balanceError,
    transactions,
    activity: activity.slice(0, 250),
    accountMode: "preview",
    moneyMovementEnabled: false,
    note: balanceSource === "solana_devnet"
      ? "Balance is read live from the linked Solana Devnet wallet. This is test-network SOL, not mainnet funds."
      : "Balances are based on posted ledger entries only. Pending and unverified funds are excluded.",
  });
}

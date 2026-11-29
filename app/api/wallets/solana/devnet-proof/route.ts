import { NextRequest, NextResponse } from "next/server";
import { Connection, PublicKey } from "@solana/web3.js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const EXPECTED_LAMPORTS = 1_000;

function devnetConnection() {
  const network = (process.env.SOLANA_NETWORK ?? "devnet").toLowerCase();
  const rpcUrl = process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com";
  let parsed: URL;
  try { parsed = new URL(rpcUrl); } catch { throw new Error("A valid Solana Devnet RPC URL is required."); }
  const host = parsed.hostname.toLowerCase();
  const allowedHost = host === "api.devnet.solana.com" || host.startsWith("devnet.") || host.includes(".devnet.");
  if (network !== "devnet" || parsed.protocol !== "https:" || !allowedHost) {
    throw new Error("MYRAVEN only records Solana Devnet transactions.");
  }
  return new Connection(rpcUrl, "confirmed");
}

export async function POST(request: NextRequest) {
  const sessionClient = await createClient();
  const { data: { user }, error: authError } = await sessionClient.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Sign in to save a verified wallet test." }, { status: 401 });
  }

  const body = await request.json().catch(() => null) as { signature?: unknown; walletAddress?: unknown } | null;
  const signature = typeof body?.signature === "string" ? body.signature.trim() : "";
  const walletAddress = typeof body?.walletAddress === "string" ? body.walletAddress.trim() : "";
  if (!signature || signature.length > 120 || !walletAddress || walletAddress.length > 64) {
    return NextResponse.json({ error: "A valid transaction signature and wallet address are required." }, { status: 400 });
  }

  try {
    new PublicKey(walletAddress);
    const connection = devnetConnection();
    const transaction = await connection.getParsedTransaction(signature, {
      commitment: "confirmed",
      maxSupportedTransactionVersion: 0,
    });
    if (!transaction) {
      return NextResponse.json({ error: "The transaction is not yet available from the Devnet RPC. Refresh Activity in a moment." }, { status: 409 });
    }
    if (transaction.meta?.err) {
      return NextResponse.json({ error: "The Solana Devnet transaction did not succeed." }, { status: 422 });
    }

    const payer = transaction.transaction.message.accountKeys[0]?.pubkey.toBase58();
    const validTransfer = transaction.transaction.message.instructions.some((instruction) => {
      if (!("parsed" in instruction) || instruction.program !== "system" || instruction.parsed.type !== "transfer") return false;
      const info = instruction.parsed.info as { source?: string; destination?: string; lamports?: number };
      return info.source === walletAddress
        && info.destination === walletAddress
        && Number(info.lamports) === EXPECTED_LAMPORTS;
    });
    if (payer !== walletAddress || !validTransfer) {
      return NextResponse.json({ error: "This signature is not the expected 0.000001 SOL self-transfer from the connected wallet." }, { status: 422 });
    }

    const admin = createAdminClient();
    const { data: existing, error: existingError } = await admin
      .from("solana_devnet_proofs")
      .select("user_id")
      .eq("signature", signature)
      .maybeSingle();
    if (existingError) throw existingError;
    if (existing && existing.user_id !== user.id) {
      return NextResponse.json({ error: "This transaction signature is already associated with another account." }, { status: 409 });
    }

    if (!existing) {
      const { error: insertError } = await admin.from("solana_devnet_proofs").insert({
        user_id: user.id,
        signature,
        wallet_address: walletAddress,
        network: "solana-devnet",
        amount_lamports: EXPECTED_LAMPORTS,
        fee_lamports: transaction.meta?.fee ?? 0,
        slot: transaction.slot,
        block_time: transaction.blockTime ? new Date(transaction.blockTime * 1000).toISOString() : null,
        status: "confirmed",
      });
      if (insertError) throw insertError;
    }

    return NextResponse.json({
      saved: true,
      signature,
      status: "confirmed",
      explorerUrl: `https://explorer.solana.com/tx/${encodeURIComponent(signature)}?cluster=devnet`,
    });
  } catch (error) {
    console.error("Devnet proof verification failed:", error);
    return NextResponse.json({
      error: error instanceof Error ? error.message : "The Devnet proof could not be verified and saved.",
    }, { status: 503 });
  }
}

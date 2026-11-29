"use client";

import { useState } from "react";
import { clusterApiUrl, Connection, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import { ArrowUpRight, CheckCircle2, ExternalLink, LoaderCircle, ShieldCheck } from "lucide-react";

type PhantomProvider = {
  isPhantom?: boolean;
  connect: () => Promise<{ publicKey: { toString: () => string } }>;
  signAndSendTransaction: (transaction: Transaction, options?: { preflightCommitment?: "processed" | "confirmed" | "finalized" }) => Promise<{ signature: string }>;
};

type Props = { connectedAddress?: string };

const DEVNET_EXPLORER = "https://explorer.solana.com/tx/";

export default function SolanaDevnetLab({ connectedAddress }: Props) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [signature, setSignature] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  async function sendTestTransaction() {
    setBusy(true);
    setMessage("");
    setSignature("");
    setConfirmed(false);

    try {
      const provider = (window as unknown as { solana?: PhantomProvider }).solana;
      if (!provider?.isPhantom || !provider.signAndSendTransaction) {
        throw new Error("Phantom with transaction signing support was not detected. Install or unlock Phantom, then reconnect.");
      }

      const wallet = await provider.connect();
      const address = wallet.publicKey.toString();
      if (connectedAddress && address !== connectedAddress) {
        throw new Error("The active Phantom account differs from the wallet connected above. Disconnect and reconnect the same account first.");
      }

      const publicKey = new PublicKey(address);
      const connection = new Connection(clusterApiUrl("devnet"), "confirmed");
      const latest = await connection.getLatestBlockhash("confirmed");
      const transaction = new Transaction({
        feePayer: publicKey,
        recentBlockhash: latest.blockhash,
      }).add(SystemProgram.transfer({
        fromPubkey: publicKey,
        toPubkey: publicKey,
        lamports: 1_000,
      }));

      setMessage("Waiting for Phantom approval. Review the Devnet self-transfer before signing…");
      const result = await provider.signAndSendTransaction(transaction, { preflightCommitment: "confirmed" });
      setSignature(result.signature);
      setMessage("Transaction submitted to Solana Devnet. Waiting for confirmation…");

      const confirmation = await connection.confirmTransaction({
        signature: result.signature,
        blockhash: latest.blockhash,
        lastValidBlockHeight: latest.lastValidBlockHeight,
      }, "confirmed");

      if (confirmation.value.err) {
        throw new Error("The Devnet transaction was rejected by the network. Check the transaction details in Explorer.");
      }
      setConfirmed(true);
      setMessage("On-chain transaction confirmed. Saving its verified reference to your MYRAVEN Activity…");

      const recordResponse = await fetch("/api/wallets/solana/devnet-proof", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signature: result.signature, walletAddress: address }),
      });
      const recordData = await recordResponse.json();
      if (!recordResponse.ok) {
        setMessage(`On-chain transaction confirmed, but its Activity record was not saved: ${recordData.error ?? "Please refresh and try again."}`);
      } else {
        setMessage("Confirmed on Solana Devnet and saved to your MYRAVEN Activity. This is a test-only self-transfer, not a payment.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The Devnet transaction could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="devnet-lab" aria-labelledby="devnet-lab-title">
      <div className="devnet-lab-heading">
        <div>
          <span className="panel-kicker">ON-CHAIN PROOF · SOLANA DEVNET</span>
          <h3 id="devnet-lab-title">Test a signed transaction</h3>
          <p>Send 0.000001 test SOL from your connected Phantom wallet back to the same address. Phantom must be set to Devnet.</p>
        </div>
        <span className="devnet-network-tag"><span /> DEVNET ONLY</span>
      </div>
      <div className="devnet-lab-action">
        <div className="devnet-transfer-detail">
          <span>TEST TRANSFER</span>
          <strong>0.000001 SOL</strong>
          <small>Self-transfer · network fee may apply</small>
        </div>
        <button className="connect-button devnet-sign-button" type="button" onClick={sendTestTransaction} disabled={busy || !connectedAddress}>
          {busy ? <LoaderCircle size={14} className="devnet-spin" /> : <ArrowUpRight size={14} />}
          {busy ? "Processing…" : "Sign test transaction"}
        </button>
      </div>
      {!connectedAddress ? <p className="devnet-inline-note">Connect Phantom above to enable the test transaction.</p> : null}
      {message ? <p className={confirmed ? "devnet-status devnet-status-success" : "devnet-status"}>{confirmed ? <CheckCircle2 size={14} /> : <ShieldCheck size={14} />}{message}</p> : null}
      {signature ? <div className="devnet-signature"><span>TRANSACTION SIGNATURE</span><code>{signature}</code><a href={DEVNET_EXPLORER + encodeURIComponent(signature) + "?cluster=devnet"} target="_blank" rel="noreferrer">View on Solana Explorer <ExternalLink size={12} /></a></div> : null}
      <p className="devnet-disclaimer">Devnet tokens have no monetary value. This action requires your explicit Phantom approval and never uses mainnet. MYRAVEN does not receive your seed phrase or private key.</p>
    </section>
  );
}

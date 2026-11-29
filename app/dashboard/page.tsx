"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity, ArrowLeft, ArrowLeftRight, ArrowUpRight,
  Check, ChevronDown, CircleDollarSign, Clock3, Eye,
  Globe2, LockKeyhole, MoreHorizontal, Plus, ShieldCheck, Sparkles,
  Wallet, WalletCards,
} from "lucide-react";

const periods = ["7 days", "30 days", "90 days"];

export default function WalletPreviewPage() {
  const [period, setPeriod] = useState("7 days");
  const [showBalance, setShowBalance] = useState(true);
  const [ledgerBalances, setLedgerBalances] = useState<Record<string, number>>({});
  const [balanceLoading, setBalanceLoading] = useState(true);
  const [balanceError, setBalanceError] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadBalances() {
      try {
        const response = await fetch("/api/account/summary", { cache: "no-store" });
        if (!response.ok) throw new Error("Account balances unavailable");
        const data = await response.json();
        const rows = Array.isArray(data.balances) ? data.balances : [];
        const totals: Record<string, number> = {};
        for (const row of rows) {
          const asset = String(row.asset_code ?? "").toUpperCase();
          const accountType = String(row.account_type ?? "").toLowerCase();
          if (!asset || !["available", "spendable"].includes(accountType)) continue;
          const amount = Number(row.balance ?? 0);
          if (Number.isFinite(amount)) totals[asset] = (totals[asset] ?? 0) + amount;
        }
        if (active) setLedgerBalances(totals);
      } catch {
        if (active) setBalanceError(true);
      } finally {
        if (active) setBalanceLoading(false);
      }
    }
    void loadBalances();
    return () => { active = false; };
  }, []);

  const formatAssetBalance = (code: string) => {
    if (balanceLoading) return "Loading…";
    if (balanceError) return "Unavailable";
    if (!(code in ledgerBalances)) return "—";
    return new Intl.NumberFormat("en-US", { maximumFractionDigits: code === "SOL" ? 8 : 2 }).format(ledgerBalances[code]);
  };
  const formatFiat = (code: string) => {
    if (balanceLoading) return "Loading balance…";
    if (balanceError) return "Balance unavailable";
    if (!(code in ledgerBalances)) return "No available ledger balance";
    return new Intl.NumberFormat("en-US", { style: "currency", currency: code, maximumFractionDigits: 2 }).format(ledgerBalances[code]);
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#080a10] text-[#f3f4fa]">
      <div className="pointer-events-none absolute -left-48 top-[-180px] h-[520px] w-[520px] rounded-full bg-violet-600/[.10] blur-[130px]" />
      <div className="pointer-events-none absolute right-[-180px] top-[260px] h-[440px] w-[440px] rounded-full bg-cyan-400/[.07] blur-[130px]" />

      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-20 [background-image:repeating-linear-gradient(115deg,transparent_0,transparent_42px,rgba(190,180,255,.07)_43px,transparent_44px)] animate-[silkDrift_18s_linear_infinite]" />
      <div className="relative mx-auto max-w-[1440px] px-4 py-5 sm:px-7 lg:px-10 lg:py-8">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b sticky top-0 z-20 -mx-4 bg-[#080a10]/85 px-4 py-3 backdrop-blur-2xl sm:-mx-7 sm:px-7 lg:-mx-10 lg:px-10 border-white/[.08] pb-5">
          <div className="flex items-center gap-3">
            <Link href="/workspace" aria-label="Back to dashboard" className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[.035] text-white/70 transition hover:border-violet-300/40 hover:text-white"><ArrowLeft size={17} /></Link>
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-violet-300/25 bg-gradient-to-br from-violet-400/20 to-cyan-300/10 text-violet-100"><WalletCards size={18} /></span>
              <div><p className="text-[10px] font-bold tracking-[.2em] text-violet-200/80">MYRAVEN / PERSONAL</p><h1 className="text-lg font-semibold tracking-tight sm:text-xl">Wallet overview</h1></div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/[.07] px-3 py-2 text-[9px] font-bold tracking-[.12em] text-amber-100/90"><span className="h-1.5 w-1.5 rounded-full bg-amber-300" /> WALLET OVERVIEW</span>
            <Link href="/workspace" className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/[.035] px-3 py-2.5 text-xs text-white/70 transition hover:bg-white/[.07] sm:inline-flex">Workspace <ArrowUpRight size={13} /></Link>
          </div>
        </header>

        <section className="mb-7 grid gap-5 xl:grid-cols-[1.35fr_.85fr]">
          <div className="relative overflow-hidden rounded-[26px] border border-violet-300/20 shadow-[0_0_70px_rgba(145,110,255,.08)] bg-[linear-gradient(125deg,rgba(33,28,59,.98),rgba(18,23,37,.98)_56%,rgba(13,29,38,.98))] p-6 shadow-[0_28px_90px_rgba(0,0,0,.28)] sm:p-8">
            <div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border border-violet-200/10" />
            <div className="pointer-events-none absolute -right-2 -top-12 h-52 w-52 rounded-full border border-cyan-200/10" />
            <div className="pointer-events-none absolute right-20 top-20 h-32 w-32 rounded-full bg-violet-400/10 blur-3xl" />
            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div><div className="mb-3 flex items-center gap-2 text-[10px] font-bold tracking-[.18em] text-violet-100/65"><Wallet size={14} /> TOTAL WALLET BALANCE</div><p className="text-sm text-white/55">Your connected money, in one view</p></div>
              <button onClick={() => setShowBalance(!showBalance)} className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[.05] text-white/65 transition hover:bg-white/10" aria-label={showBalance ? "Hide balance" : "Show balance"}><Eye size={15} /></button>
            </div>
            <div className="relative mt-8 flex flex-wrap items-end justify-between gap-5">
              <div><div className="flex items-baseline gap-3"><strong className="text-4xl font-semibold tracking-[-.06em] sm:text-5xl">{showBalance ? (balanceLoading ? "Loading…" : balanceError ? "Unavailable" : formatFiat("USD")) : "••••••"}</strong><span className="text-sm font-medium text-white/45">USD ledger balance</span></div><p className="mt-3 flex items-center gap-2 text-[11px] text-white/45"><span className="h-1.5 w-1.5 rounded-full bg-cyan-300" /> Available funds only · pending funds excluded</p></div>
              <span className="rounded-full border border-white/10 bg-black/15 px-3 py-2 text-[9px] font-semibold tracking-[.12em] text-white/55">MULTI-CURRENCY WALLET</span>
            </div>
            <div className="relative mt-8 flex flex-wrap gap-3">
              <Link href="/workspace#funding" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-300 to-cyan-200 px-4 py-3 text-xs font-bold text-[#10121b] shadow-[0_8px_30px_rgba(139,111,230,.2)] transition hover:brightness-110"><Plus size={15} /> Add money</Link>
              <Link href="/workspace#payment" className="relative inline-flex items-center gap-2 rounded-xl border border-cyan-100/25 bg-cyan-100/[.09] px-4 py-3 text-xs font-semibold text-cyan-50 shadow-[0_0_24px_rgba(103,232,249,.13)] transition hover:-translate-y-0.5 hover:bg-cyan-100/[.14] hover:shadow-[0_0_34px_rgba(103,232,249,.23)]"><span className="absolute -inset-1 -z-10 rounded-xl bg-cyan-300/10 blur-lg" /><ArrowUpRight size={15} /> Send funds</Link>
              <Link href="/workspace#payment" className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[.055] px-4 py-3 text-xs font-semibold text-white/85 transition hover:bg-white/10"><ArrowLeftRight size={15} /> Convert</Link>
            </div>
            <div className="pointer-events-none absolute bottom-[-80px] right-[22%] h-40 w-40 rounded-full border border-cyan-200/[.08]" />
          </div>

          <div className="relative overflow-hidden rounded-[26px] border border-white/10 bg-[#10141e] p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between"><div><p className="text-[10px] font-bold tracking-[.18em] text-white/40">YOUR NEXT WAY TO PAY</p><h2 className="mt-1 text-lg font-semibold">SOL Virtual Card</h2></div><span className="rounded-full border border-amber-300/20 bg-amber-300/[.08] px-2.5 py-1.5 text-[8px] font-bold tracking-[.1em] text-amber-200">COMING SOON</span></div>
            <div className="relative mx-auto max-w-[390px] overflow-hidden rounded-[19px] border border-white/15 bg-[linear-gradient(120deg,#26213e_0%,#171c2c_48%,#0e3038_100%)] p-5 shadow-[0_18px_45px_rgba(0,0,0,.35)]">
              <div className="pointer-events-none absolute -right-9 -top-14 h-44 w-44 rounded-full border border-cyan-100/15" />
              <div className="pointer-events-none absolute -right-1 -top-7 h-32 w-32 rounded-full border border-violet-100/15" />
              <div className="relative flex items-center justify-between"><span className="text-[11px] font-extrabold tracking-[.22em]">MYRAVEN</span><span className="text-[9px] font-semibold tracking-[.18em] text-cyan-100/70">SOLANA</span></div>
              <div className="relative mt-9 flex items-center gap-3"><div className="h-8 w-10 rounded-md border border-white/20 bg-gradient-to-br from-white/25 to-white/5" /><span className="text-xs tracking-[.24em] text-white/70">••••　••••　••••　••••</span></div>
              <div className="relative mt-7 flex items-end justify-between"><div><p className="text-[8px] tracking-[.16em] text-white/45">CARDHOLDER</p><p className="mt-1 text-[10px] font-semibold tracking-[.14em]">YOUR NAME</p></div><div className="text-right"><p className="text-[8px] tracking-[.16em] text-white/45">STATUS</p><p className="mt-1 text-[9px] font-bold tracking-[.12em] text-amber-200">NOT ISSUED</p></div><div className="absolute -bottom-7 right-0 text-[8px] font-bold tracking-[.2em] text-white/30">VIRTUAL</div></div>
            </div>
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-200/10 bg-amber-200/[.04] p-3"><Clock3 size={15} className="mt-0.5 shrink-0 text-amber-200" /><p className="text-[10px] leading-5 text-white/55">A planned virtual card for eligible users. Card issuing, supported countries, fees and availability will be confirmed before launch.</p></div>
          </div>
        </section>

        <section className="mb-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { code: "USD", name: "US Dollar", symbol: "$", icon: CircleDollarSign, accent: "text-violet-200", tint: "bg-violet-300/10" },
            { code: "NGN", name: "Nigerian Naira", symbol: "₦", icon: Globe2, accent: "text-cyan-200", tint: "bg-cyan-300/10" },
            { code: "EUR", name: "Euro", symbol: "€", icon: CircleDollarSign, accent: "text-emerald-200", tint: "bg-emerald-300/10" },
            { code: "SOL", name: "Solana", symbol: "◎", icon: Sparkles, accent: "text-fuchsia-200", tint: "bg-fuchsia-300/10" },
          ].map((asset) => {
            const Icon = asset.icon;
            const isSol = asset.code === "SOL";
            return <article key={asset.code} className="group relative overflow-hidden rounded-2xl border border-white/[.09] bg-white/[.035] p-4 shadow-[0_14px_40px_rgba(0,0,0,.14)] backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-violet-300/30 hover:bg-white/[.06]">
              <div className="pointer-events-none absolute -right-10 -top-12 h-28 w-28 rounded-full border border-white/[.08] opacity-70 transition duration-500 group-hover:scale-125" />
              <div className="flex items-center justify-between"><span className={`grid h-9 w-9 place-items-center rounded-xl ${asset.tint} ${asset.accent}`}><Icon size={17} /></span><span className="rounded-full border border-white/[.08] bg-black/20 px-2 py-1 text-[8px] font-semibold tracking-[.12em] text-white/40">AVAILABLE</span></div>
              <div className="relative mt-5"><p className="text-[10px] font-bold tracking-[.15em] text-white/45">{asset.code}</p><h3 className="mt-1 text-sm font-semibold">{asset.name}</h3>
                <strong className="mt-3 block text-2xl font-semibold tracking-tight text-white/90">{showBalance ? formatAssetBalance(asset.code) : "••••••"}</strong>
                <p className="mt-1 text-[9px] text-white/40">{isSol ? "Available SOL · internal ledger" : `${asset.symbol} available balance · internal ledger`}</p>
                <div className="mt-3 border-t border-white/[.07] pt-3"><p className="text-[8px] font-bold tracking-[.12em] text-cyan-100/55">SOL EQUIVALENT</p><p className="mt-1 text-xs font-semibold text-cyan-50/75">{showBalance ? (isSol ? formatAssetBalance("SOL") + " SOL" : "Live conversion quote unavailable") : "••••"}</p><p className="mt-1 text-[8px] leading-4 text-white/30">{isSol ? "Native balance" : "Shown when a live FX + SOL rate source is connected"}</p></div>
              </div>
            </article>;
          })}
        </section>

        <section className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
          <article className="rounded-[22px] border border-white/[.08] bg-[#10141e] p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-[10px] font-bold tracking-[.18em] text-violet-200/75">WALLET INSIGHTS</p><h2 className="mt-1 text-xl font-semibold tracking-tight">Activity overview</h2><p className="mt-1 text-xs text-white/40">A clearer view of how money moves.</p></div><div className="flex rounded-xl border border-white/10 bg-black/20 p-1">{periods.map((item) => <button key={item} onClick={() => setPeriod(item)} className={`rounded-lg px-3 py-2 text-[9px] font-semibold transition ${period === item ? "bg-violet-300/15 text-violet-100" : "text-white/40 hover:text-white/75"}`}>{item}</button>)}</div></div>
            <div className="mt-8 flex h-40 items-end gap-2 border-b border-l border-white/[.08] px-3 pb-0 pt-3 sm:gap-3">
              {[34,52,43,68,48,79,58,88,61,73,49,94].map((height, index) => <div key={index} className="group relative flex h-full flex-1 items-end"><div className="w-full rounded-t-md bg-gradient-to-t from-violet-500/35 via-violet-300/60 to-cyan-200/80 opacity-75 transition duration-300 group-hover:opacity-100" style={{ height: `${period === "7 days" ? height : period === "30 days" ? Math.min(96, height * 1.08) : Math.max(18, height * .86)}%` }} /></div>)}
            </div>
            <div className="mt-3 flex justify-between text-[8px] font-medium tracking-[.12em] text-white/30"><span>EARLIER</span><span>ILLUSTRATIVE CHART · {period.toUpperCase()}</span><span>RECENT</span></div>
            <div className="mt-5 flex flex-wrap gap-5"><span className="flex items-center gap-2 text-[10px] text-white/45"><i className="h-2 w-2 rounded-full bg-violet-300" /> Inflows</span><span className="flex items-center gap-2 text-[10px] text-white/45"><i className="h-2 w-2 rounded-full bg-cyan-200" /> Outflows</span></div>
          </article>

          <article className="rounded-[22px] border border-white/[.08] bg-[#10141e] p-5 sm:p-6">
            <div className="flex items-center justify-between"><div><p className="text-[10px] font-bold tracking-[.18em] text-cyan-100/70">LATEST MOVEMENT</p><h2 className="mt-1 text-xl font-semibold tracking-tight">Recent activity</h2></div><Link href="/workspace#activity" className="text-[10px] font-semibold text-cyan-100/75 hover:text-cyan-100">Open activity <ArrowUpRight size={12} className="inline" /></Link></div>
            <div className="mt-7 grid justify-items-center rounded-2xl border border-dashed border-white/10 bg-white/[.015] px-5 py-8 text-center"><span className="grid h-11 w-11 place-items-center rounded-2xl border border-white/10 bg-white/[.035] text-white/45"><Activity size={19} /></span><b className="mt-4 text-sm font-semibold text-white/80">Your activity will appear here</b><p className="mt-2 max-w-[270px] text-[10px] leading-5 text-white/40">Once your account ledger is connected, confirmed funding and payment events will show here with clear statuses.</p></div>
          </article>
        </section>

        <section className="mt-5 grid gap-3 md:grid-cols-2">
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-300/10 bg-emerald-300/[.035] p-4"><ShieldCheck size={17} className="mt-0.5 shrink-0 text-emerald-200" /><div><b className="text-xs font-semibold text-white/85">Transparent by design</b><p className="mt-1 text-[10px] leading-5 text-white/45">Pending, estimated and completed activity will remain clearly distinguished.</p></div></div>
          <div className="flex items-start gap-3 rounded-2xl border border-white/[.08] bg-white/[.02] p-4"><LockKeyhole size={17} className="mt-0.5 shrink-0 text-violet-200" /><div><b className="text-xs font-semibold text-white/85">Your account stays protected</b><p className="mt-1 text-[10px] leading-5 text-white/45">Wallet overview only. Payment actions open your existing workspace; no funds move from this page.</p></div></div>
        </section>

        <style jsx global>{`@keyframes silkDrift{0%{transform:translate3d(0,0,0)}50%{transform:translate3d(18px,8px,0)}100%{transform:translate3d(0,0,0)}}@keyframes mercuryPulse{0%,100%{opacity:.45;transform:scale(.98)}50%{opacity:.85;transform:scale(1.04)}}`}</style>
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/[.07] pt-5 text-[9px] tracking-[.1em] text-white/30"><span>© {new Date().getFullYear()} MYRAVEN</span><span className="flex items-center gap-2"><Check size={12} className="text-emerald-300/70" /> WALLET OVERVIEW · NO LIVE CARD ISSUANCE</span></footer>
      </div>
    </main>
  );
}

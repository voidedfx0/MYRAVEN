"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Flame, MessageCircle, ShieldCheck, X } from "lucide-react";

export default function FirecrawlAssistant() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const context = pathname.includes("dashboard") ? "I can help you understand a transfer, research a provider or explain a payment check before you continue." : "I can research financial providers, compare information sources and help you discover regional services.";
  return (
    <div className="mrv-intel-float">
      {open ? <section className="mrv-intel-pop" role="dialog" aria-label="MYRAVEN Intelligence assistant">
        <header><span className="mrv-intel-avatar"><Flame size={18}/></span><span><b>MYRAVEN Intelligence</b><small>Firecrawl research companion</small></span><button type="button" onClick={()=>setOpen(false)} aria-label="Close assistant"><X size={16}/></button></header>
        <p>{context}</p>
        <div className="mrv-intel-suggestions">
          <Link href="/intelligence?task=provider" onClick={()=>setOpen(false)}>Research a bank or provider <ArrowUpRight size={13}/></Link>
          <Link href="/intelligence?task=currency" onClick={()=>setOpen(false)}>Explore currency sources <ArrowUpRight size={13}/></Link>
          <Link href="/intelligence?task=services" onClick={()=>setOpen(false)}>Find services by country <ArrowUpRight size={13}/></Link>
          <Link href="/dashboard?section=payments#payment" onClick={()=>setOpen(false)}><ShieldCheck size={13}/> Payment safety checks</Link>
        </div>
        <div className="mrv-intel-pop-foot">Checks show what could be verified. They never guarantee a payment is safe.</div>
        <Link className="mrv-intel-open" href="/intelligence" onClick={()=>setOpen(false)}>Open Intelligence Centre <ArrowUpRight size={14}/></Link>
      </section>:null}
      <button className="mrv-intel-launch" type="button" onClick={()=>setOpen(v=>!v)} aria-expanded={open} aria-label={open?"Close MYRAVEN Intelligence":"Open MYRAVEN Intelligence"}>
        {open?<X size={19}/>:<><Flame size={19}/><span>Ask MYRAVEN</span><i/></>}
      </button>
      <style jsx>{`
        .mrv-intel-float{position:fixed;right:22px;bottom:82px;z-index:1400;font-family:inherit}
        .mrv-intel-launch{display:flex;align-items:center;gap:9px;position:relative;padding:12px 15px;border:1px solid rgba(167,139,250,.38);border-radius:999px;background:linear-gradient(115deg,#21183c,#101d2a);color:#e9e4ff;font-size:11px;font-weight:750;box-shadow:0 12px 38px rgba(0,0,0,.4),0 0 25px rgba(139,92,246,.16);cursor:pointer;transition:transform .2s,border-color .2s}
        .mrv-intel-launch:hover{transform:translateY(-2px);border-color:rgba(103,232,249,.55)}.mrv-intel-launch>svg{color:#c4b5fd}.mrv-intel-launch i{position:absolute;top:2px;right:4px;width:7px;height:7px;border-radius:50%;background:#67e8f9;box-shadow:0 0 9px #67e8f9}
        .mrv-intel-pop{position:absolute;right:0;bottom:58px;width:min(360px,calc(100vw - 28px));padding:16px;border:1px solid rgba(167,139,250,.26);border-radius:18px;background:linear-gradient(145deg,#19182b,#0d121c);box-shadow:0 24px 75px rgba(0,0,0,.48);color:#f5f3ff}
        .mrv-intel-pop header{display:flex;align-items:center;gap:10px}.mrv-intel-avatar{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:rgba(139,92,246,.18);color:#c4b5fd}.mrv-intel-pop header>span:nth-child(2){display:grid;gap:3px;flex:1}.mrv-intel-pop header b{font-size:12px}.mrv-intel-pop header small{font-size:9px;color:#858da0}.mrv-intel-pop header button{border:0;background:transparent;color:#9ca3b5;cursor:pointer}
        .mrv-intel-pop>p{margin:14px 0;color:#aeb4c3;font-size:11px;line-height:1.65}.mrv-intel-suggestions{display:grid;gap:6px}.mrv-intel-suggestions a{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px;border:1px solid rgba(255,255,255,.07);border-radius:10px;color:#d6d3e4;text-decoration:none;font-size:10px}.mrv-intel-suggestions a:hover{border-color:rgba(167,139,250,.3);background:rgba(139,92,246,.07)}.mrv-intel-suggestions a svg{color:#a78bfa;flex:none}
        .mrv-intel-pop-foot{margin:12px 0;padding:10px;border-radius:9px;background:rgba(103,232,249,.045);color:#8995a5;font-size:9px;line-height:1.6}.mrv-intel-open{display:flex;align-items:center;justify-content:center;gap:7px;padding:11px;border-radius:10px;background:linear-gradient(100deg,#9b7bff,#54d9ef);color:#080b13;text-decoration:none;font-size:10px;font-weight:800}
        @media(max-width:560px){.mrv-intel-float{right:12px;bottom:72px}.mrv-intel-launch{padding:11px 13px}.mrv-intel-pop{bottom:56px}}
        @media(prefers-reduced-motion:reduce){.mrv-intel-launch{transition:none}}
      `}</style>
    </div>
  );
}

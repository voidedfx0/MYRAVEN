"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Building2, Clock3, Flame, Globe2, LoaderCircle, MapPin, Search, ShieldCheck, Sparkles } from "lucide-react";

type Category = "provider" | "currency" | "services" | "general";
type Result = { title: string; url: string; description: string };
const categories: { id: Category; label: string; icon: typeof Building2; hint: string; placeholder: string }[] = [
  { id: "provider", label: "Provider intelligence", icon: Building2, hint: "Research banks, payment providers, fees, supported countries and payment methods.", placeholder: "e.g. payment providers supporting bank transfers in Ghana" },
  { id: "currency", label: "Currency intelligence", icon: Globe2, hint: "Find trusted financial sources and exchange-rate information to compare with verified APIs.", placeholder: "e.g. trusted USD to NGN exchange-rate sources" },
  { id: "services", label: "Service discovery", icon: MapPin, hint: "Explore financial services and payment methods available in a country or region.", placeholder: "e.g. mobile money and bank transfer services in Kenya" },
  { id: "general", label: "Ask Intelligence", icon: Sparkles, hint: "Research a financial question and inspect the original sources.", placeholder: "Ask a financial research question…" },
];

export default function IntelligencePage() {
  const [category, setCategory] = useState<Category>("provider");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [researchedAt, setResearchedAt] = useState("");
  const selected = categories.find((item) => item.id === category)!;

  async function research(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError(""); setNote(""); setResults([]);
    try {
      const response = await fetch("/api/firecrawl/intelligence", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, category }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Research could not be completed.");
      setResults(Array.isArray(data.results) ? data.results : []);
      setNote(String(data.note ?? ""));
      setResearchedAt(String(data.researchedAt ?? ""));
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Research could not be completed.");
    } finally { setLoading(false); }
  }

  return (
    <main className="intel-page">
      <header className="intel-top">
        <Link href="/dashboard" className="intel-back"><ArrowLeft size={15}/> Workspace</Link>
        <span className="intel-brand"><Flame size={16}/> MYRAVEN INTELLIGENCE</span>
      </header>
      <section className="intel-hero">
        <span className="intel-kicker"><Sparkles size={13}/> POWERED BY FIRECRAWL</span>
        <h1>Financial intelligence,<br/><em>connected.</em></h1>
        <p>Research financial providers, understand currency information and discover services by region — with original sources you can inspect.</p>
        <div className="intel-trust"><ShieldCheck size={15}/> Source-led research · No invented verification</div>
      </section>
      <section className="intel-workspace">
        <div className="intel-tabs">
          {categories.map(({id,label,icon:Icon}) => <button type="button" key={id} className={category===id?"active":""} onClick={()=>{setCategory(id);setResults([]);setError("");}}><Icon size={16}/><span>{label}</span></button>)}
        </div>
        <div className="intel-research">
          <div className="intel-section-label">RESEARCH DESK</div>
          <h2>{selected.label}</h2>
          <p>{selected.hint}</p>
          <form onSubmit={research}>
            <label htmlFor="intel-query">WHAT DO YOU WANT TO FIND OUT?</label>
            <div className="intel-search"><Search size={17}/><input id="intel-query" value={query} onChange={(e)=>setQuery(e.target.value)} placeholder={selected.placeholder} minLength={4} maxLength={400} required/><button type="submit" disabled={loading || query.trim().length<4}>{loading?<LoaderCircle className="intel-spin" size={16}/>:<ArrowUpRight size={16}/>}<span>{loading?"Researching":"Research"}</span></button></div>
          </form>
          <div className="intel-shortcuts">{["Official fees and supported countries","Provider availability in my region","Compare trusted exchange-rate sources"].map((item)=><button key={item} type="button" onClick={()=>setQuery(item)}>{item}<ArrowUpRight size={12}/></button>)}</div>
          {error?<div className="intel-error" role="alert">{error}</div>:null}
          {results.length>0?<div className="intel-results">
            <div className="intel-results-head"><div><span className="intel-section-label">RESEARCH RESULTS</span><h3>{results.length} sources found</h3></div>{researchedAt?<span><Clock3 size={12}/> {new Date(researchedAt).toLocaleString()}</span>:null}</div>
            {results.map((item,index)=><article className="intel-source" key={item.url}><span className="intel-source-index">{String(index+1).padStart(2,"0")}</span><div><a href={item.url} target="_blank" rel="noreferrer">{item.title}<ArrowUpRight size={13}/></a><p>{item.description || "Open the source to inspect its information."}</p><small>{new URL(item.url).hostname}</small></div></article>)}
            {note?<p className="intel-caveat">{note}</p>:null}
          </div>:null}
          {!results.length&&!error&&!loading?<div className="intel-empty"><div><Flame size={21}/></div><b>Your research desk is ready</b><span>Choose a topic, enter a question and inspect the sources returned by Firecrawl.</span></div>:null}
        </div>
      </section>
      <section className="intel-capabilities">
        <div><span>01</span><b>Provider intelligence</b><p>Bank and payment-provider research, coverage, fees and methods.</p></div>
        <div><span>02</span><b>Currency intelligence</b><p>Research rate sources; verified API comparison is a separate integration.</p></div>
        <div><span>03</span><b>Regional discovery</b><p>Explore financial services and eligibility by country.</p></div>
        <div><span>04</span><b>Payment checks</b><p>Pre-payment checks explain what can and cannot be verified.</p></div>
      </section>
      <footer className="intel-footer">MYRAVEN · Money moves. Intelligence connects.</footer>
      <style jsx>{`
        .intel-page{min-height:100vh;padding:24px clamp(18px,5vw,72px) 44px;background:radial-gradient(ellipse at 50% 0%,rgba(139,92,246,.13),transparent 42%),#090b12;color:#f4f3fb}
        .intel-top{max-width:1180px;margin:auto;display:flex;align-items:center;justify-content:space-between}
        .intel-back,.intel-brand{display:flex;align-items:center;gap:8px;color:#aaaabd;font-size:11px;text-decoration:none}.intel-back:hover{color:#fff}.intel-brand{color:#c9baff;font-size:9px;font-weight:800;letter-spacing:.16em}
        .intel-hero{max-width:1180px;margin:78px auto 42px}.intel-kicker{display:flex;align-items:center;gap:8px;color:#b8a2ff;font-size:10px;font-weight:800;letter-spacing:.16em}
        .intel-hero h1{margin:18px 0;font-size:clamp(42px,7vw,78px);line-height:.98;letter-spacing:-.065em}.intel-hero h1 em{font-style:normal;background:linear-gradient(90deg,#a78bfa,#67e8f9);background-clip:text;color:transparent}
        .intel-hero>p{max-width:620px;color:#a5a8b8;font-size:14px;line-height:1.8}.intel-trust{display:flex;align-items:center;gap:8px;margin-top:22px;color:#b9b5cb;font-size:10px}.intel-trust svg{color:#67e8f9}
        .intel-workspace{max-width:1180px;margin:auto;display:grid;grid-template-columns:255px minmax(0,1fr);border:1px solid rgba(167,139,250,.16);border-radius:22px;background:rgba(17,19,29,.86);overflow:hidden;box-shadow:0 25px 80px rgba(0,0,0,.25)}
        .intel-tabs{display:flex;flex-direction:column;gap:6px;padding:17px;border-right:1px solid rgba(255,255,255,.07);background:rgba(255,255,255,.015)}.intel-tabs button{display:flex;align-items:center;gap:11px;padding:13px 12px;border:1px solid transparent;border-radius:11px;background:transparent;color:#9ca1b3;text-align:left;font-size:11px;cursor:pointer}.intel-tabs button.active{border-color:rgba(167,139,250,.25);background:linear-gradient(110deg,rgba(139,92,246,.15),rgba(66,217,245,.05));color:#eee9ff}.intel-tabs button.active svg{color:#c4b5fd}
        .intel-research{min-width:0;padding:clamp(20px,3vw,38px)}.intel-section-label{color:#a78bfa;font-size:9px;font-weight:800;letter-spacing:.15em}.intel-research h2{margin:8px 0;font-size:25px;letter-spacing:-.04em}.intel-research>p{margin:0 0 24px;color:#969bad;font-size:12px;line-height:1.7}
        .intel-research form label{display:block;margin-bottom:9px;color:#9ba2b3;font-size:9px;font-weight:800;letter-spacing:.13em}.intel-search{display:flex;align-items:center;gap:10px;padding:7px 8px 7px 14px;border:1px solid rgba(255,255,255,.13);border-radius:13px;background:#0b0e16;color:#a78bfa}.intel-search input{flex:1;min-width:0;padding:11px 0;border:0;outline:0;background:transparent;color:#fff;font-size:12px}.intel-search input::placeholder{color:#646b7c}.intel-search button{display:flex;align-items:center;gap:7px;padding:11px 14px;border:0;border-radius:9px;background:linear-gradient(100deg,#9b7bff,#54d9ef);color:#080b13;font-size:10px;font-weight:800;cursor:pointer}.intel-search button:disabled{opacity:.55;cursor:not-allowed}
        .intel-shortcuts{display:flex;flex-wrap:wrap;gap:7px;margin-top:13px}.intel-shortcuts button{display:flex;align-items:center;gap:5px;padding:7px 9px;border:1px solid rgba(255,255,255,.08);border-radius:999px;background:transparent;color:#9da3b3;font-size:9px;cursor:pointer}.intel-shortcuts button:hover{border-color:rgba(167,139,250,.3);color:#eee}
        .intel-empty{display:grid;justify-items:center;gap:9px;margin-top:38px;padding:32px 15px;border:1px dashed rgba(167,139,250,.2);border-radius:15px;text-align:center}.intel-empty>div{display:grid;place-items:center;width:42px;height:42px;border-radius:13px;background:rgba(139,92,246,.13);color:#c4b5fd}.intel-empty b{font-size:12px}.intel-empty span{max-width:340px;color:#858da0;font-size:10px;line-height:1.6}
        .intel-error{margin-top:18px;padding:12px;border:1px solid rgba(248,113,113,.2);border-radius:10px;background:rgba(248,113,113,.06);color:#fca5a5;font-size:11px;line-height:1.6}
        .intel-results{margin-top:28px}.intel-results-head{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-bottom:12px}.intel-results-head h3{margin:6px 0 0;font-size:16px}.intel-results-head>span{display:flex;align-items:center;gap:5px;color:#81899a;font-size:9px}
        .intel-source{display:flex;gap:13px;padding:15px 0;border-top:1px solid rgba(255,255,255,.07)}.intel-source-index{color:#8276aa;font-size:10px;font-weight:800}.intel-source>div{min-width:0}.intel-source a{display:inline-flex;align-items:center;gap:6px;color:#e7e3f5;font-size:12px;font-weight:700;text-decoration:none}.intel-source a:hover{color:#a78bfa}.intel-source p{margin:6px 0;color:#9da3b3;font-size:10px;line-height:1.6}.intel-source small{color:#6f788a;font-size:9px}
        .intel-caveat{margin-top:15px;padding:12px;border:1px solid rgba(103,232,249,.12);border-radius:10px;color:#9ca8b6;font-size:10px;line-height:1.6}
        .intel-capabilities{max-width:1180px;margin:28px auto;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.intel-capabilities>div{padding:16px;border:1px solid rgba(255,255,255,.08);border-radius:14px;background:rgba(255,255,255,.02)}.intel-capabilities span{display:block;margin-bottom:17px;color:#a78bfa;font-size:9px;font-weight:800}.intel-capabilities b{font-size:11px}.intel-capabilities p{margin:7px 0 0;color:#888fa0;font-size:9px;line-height:1.6}.intel-footer{max-width:1180px;margin:40px auto 0;color:#646d7e;font-size:9px;letter-spacing:.1em}
        .intel-spin{animation:intel-spin 1s linear infinite}@keyframes intel-spin{to{transform:rotate(360deg)}}
        @media(max-width:760px){.intel-hero{margin:55px auto 30px}.intel-workspace{grid-template-columns:1fr}.intel-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-right:0;border-bottom:1px solid rgba(255,255,255,.07)}.intel-tabs button{font-size:9px;padding:10px 8px}.intel-capabilities{grid-template-columns:repeat(2,minmax(0,1fr))}}
        @media(max-width:420px){.intel-page{padding-inline:12px}.intel-brand{font-size:8px}.intel-search{flex-wrap:wrap}.intel-search input{flex-basis:calc(100% - 35px)}.intel-search button{width:100%;justify-content:center}.intel-capabilities{grid-template-columns:1fr}}
      `}</style>
    </main>
  );
}

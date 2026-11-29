"use client";

import { useState } from "react";
import { ChevronDown, Clock3, ExternalLink, Flame, Gamepad2, Globe2, LoaderCircle, PiggyBank, ReceiptText, Search, Smartphone, Sparkles, Trophy, X } from "lucide-react";

const services = [
  { title: "Bill payments", group: "EVERYDAY PAYMENTS", icon: ReceiptText, detail: "Pay electricity, water, internet and TV subscriptions. Supported billers and countries will appear when the service launches." },
  { title: "Airtime & data (VTU)", group: "MOBILE TOP-UPS", icon: Smartphone, detail: "Top up mobile airtime or data bundles for yourself or someone else. Network coverage and bundles will depend on your country." },
  { title: "Betting", group: "SUPPORTED OPERATORS", icon: Trophy, detail: "Deposits to supported, appropriately licensed betting operators may be available where permitted. Age, identity and location checks may apply." },
  { title: "Gaming coins", group: "GAMES & DIGITAL GOODS", icon: Gamepad2, detail: "Buy supported gaming coins, points and digital credits. Game catalogue, regions and denominations will be shown before launch." },
  { title: "Add SOL savings", group: "SAVE & PLAN", icon: PiggyBank, detail: "Plan flexible SOL savings or choose a fixed lock period, with a clear maturity date and disclosed terms. No SOL can be deposited or locked yet, and no yield is promised." },
];

type ScrapeResult = { title: string; url: string; description: string; markdown: string; truncated: boolean };

export default function ServiceMenu() {
  const [selected, setSelected] = useState<(typeof services)[number] | null>(null);
  const [firecrawlOpen, setFirecrawlOpen] = useState(false);
  const [firecrawlUrl, setFirecrawlUrl] = useState("");
  const [firecrawlLoading, setFirecrawlLoading] = useState(false);
  const [firecrawlConfigured, setFirecrawlConfigured] = useState<boolean | null>(null);
  const [firecrawlError, setFirecrawlError] = useState("");
  const [scrapeResult, setScrapeResult] = useState<ScrapeResult | null>(null);

  async function openFirecrawl() {
    setFirecrawlOpen(true);
    setFirecrawlError("");
    try {
      const response = await fetch("/api/firecrawl/scrape", { cache: "no-store" });
      const data = await response.json();
      if (response.status === 401) throw new Error("Sign in to use MYRAVEN Intelligence.");
      setFirecrawlConfigured(Boolean(data.configured));
      if (!response.ok) throw new Error(data.error ?? "Firecrawl connection could not be checked.");
    } catch (error) {
      setFirecrawlError(error instanceof Error ? error.message : "Could not check Firecrawl.");
    }
  }

  async function scrapeWebsite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFirecrawlLoading(true);
    setFirecrawlError("");
    setScrapeResult(null);
    try {
      const response = await fetch("/api/firecrawl/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: firecrawlUrl.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Website extraction failed.");
      setScrapeResult({
        title: String(data.title ?? "Extracted website"),
        url: String(data.url ?? firecrawlUrl),
        description: String(data.description ?? ""),
        markdown: String(data.markdown ?? ""),
        truncated: Boolean(data.truncated),
      });
    } catch (error) {
      setFirecrawlError(error instanceof Error ? error.message : "Website extraction failed.");
    } finally {
      setFirecrawlLoading(false);
    }
  }

  return (
    <>
      <details className="mrv-service-menu">
        <summary><span className="mrv-service-menu-label"><ReceiptText size={17} />Services</span><ChevronDown className="mrv-service-chevron" size={14} /></summary>
        <div className="mrv-service-dropdown">
          <button type="button" className="mrv-firecrawl-link" onClick={() => void openFirecrawl()}>
            <Flame size={15} /><span>Firecrawl Intelligence</span><small>SPONSOR</small>
          </button>
          {services.map((service) => {
            const Icon = service.icon;
            return <button type="button" key={service.title} onClick={() => setSelected(service)}>
              <Icon size={15} /><span>{service.title}</span><small>SOON</small>
            </button>;
          })}
        </div>
      </details>
      {firecrawlOpen ? <div className="mrv-service-backdrop" role="presentation" onClick={() => setFirecrawlOpen(false)}>
        <section className="mrv-firecrawl-modal" role="dialog" aria-modal="true" aria-labelledby="mrv-firecrawl-title" onClick={(event) => event.stopPropagation()}>
          <button className="mrv-service-close" type="button" aria-label="Close" onClick={() => setFirecrawlOpen(false)}><X size={17} /></button>
          <span className="mrv-service-eyebrow">MYRAVEN INTELLIGENCE · SPONSOR INTEGRATION</span>
          <div className="mrv-firecrawl-brand"><span><Flame size={20} /></span><span><b id="mrv-firecrawl-title">Firecrawl</b><small>Website intelligence, inside MYRAVEN</small></span></div>
          <p className="mrv-firecrawl-intro">Extract readable information from public websites to support provider research, payment-service discovery and financial intelligence.</p>
          <form onSubmit={scrapeWebsite} className="mrv-firecrawl-form">
            <label htmlFor="mrv-firecrawl-url">WEBSITE URL</label>
            <div className="mrv-firecrawl-input"><Globe2 size={16} /><input id="mrv-firecrawl-url" type="url" required placeholder="https://example.com" value={firecrawlUrl} onChange={(event) => setFirecrawlUrl(event.target.value)} /></div>
            <button className="mrv-firecrawl-submit" type="submit" disabled={firecrawlLoading || firecrawlConfigured === false}>
              {firecrawlLoading ? <LoaderCircle className="mrv-firecrawl-spin" size={15} /> : <Search size={15} />}
              {firecrawlLoading ? "Extracting website…" : "Extract website content"}
            </button>
          </form>
          {firecrawlConfigured === false ? <div className="mrv-firecrawl-notice"><Sparkles size={15} /><span>Firecrawl is added to MYRAVEN, but its API key still needs to be connected in Vercel as <code>FIRECRAWL_API_KEY</code>.</span></div> : null}
          {firecrawlConfigured === true ? <div className="mrv-firecrawl-connected"><i /> Firecrawl API configured · ready to extract</div> : null}
          {firecrawlError ? <div className="mrv-firecrawl-error" role="alert">{firecrawlError}</div> : null}
          {scrapeResult ? <div className="mrv-firecrawl-result">
            <div className="mrv-firecrawl-result-head"><span><b>{scrapeResult.title}</b><small>{scrapeResult.url}</small></span><a href={scrapeResult.url} target="_blank" rel="noreferrer" aria-label="Open source website"><ExternalLink size={14} /></a></div>
            {scrapeResult.description ? <p>{scrapeResult.description}</p> : null}
            <pre>{scrapeResult.markdown}</pre>
            {scrapeResult.truncated ? <small className="mrv-firecrawl-truncated">Preview limited to 30,000 characters.</small> : null}
          </div> : null}
          <a className="mrv-firecrawl-submit mrv-firecrawl-centre-link" href="/intelligence">Open full Intelligence Centre <ExternalLink size={14} /></a>
          <div className="mrv-firecrawl-foot">Firecrawl extracts website content; it does not verify exchange rates, approve providers or execute payments. MYRAVEN will validate financial data before using it in payment flows.</div>
        </section>
      </div> : null}
      {selected ? <div className="mrv-service-backdrop" role="presentation" onClick={() => setSelected(null)}>
        <section className="mrv-service-modal" role="dialog" aria-modal="true" aria-labelledby="mrv-service-title" onClick={(event) => event.stopPropagation()}>
          <button className="mrv-service-close" type="button" aria-label="Close" onClick={() => setSelected(null)}><X size={17} /></button>
          <span className="mrv-service-eyebrow">{selected.group}</span>
          <span className="mrv-service-status"><Clock3 size={13} /> COMING SOON</span>
          <h2 id="mrv-service-title">{selected.title}</h2>
          <p>{selected.detail}</p>
          <div className="mrv-service-foot">This feature is being prepared. No payment or savings action is processed yet.</div>
          <button className="mrv-service-done" type="button" onClick={() => setSelected(null)}>Got it</button>
        </section>
      </div> : null}
      <style jsx>{`
        .mrv-service-menu{margin:3px 0;color:#a9a5ba}
        .mrv-service-menu summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 13px;border:1px solid rgba(167,139,250,.12);border-radius:11px;cursor:pointer;font-size:13px;font-weight:650;transition:background .2s,border-color .2s}
        .mrv-service-menu summary::-webkit-details-marker{display:none}
        .mrv-service-menu summary:hover,.mrv-service-menu[open] summary{background:rgba(139,92,246,.09);border-color:rgba(139,92,246,.3);color:#e9ddff}
        .mrv-service-menu-label{display:flex;align-items:center;gap:11px}
        .mrv-service-menu-label :global(svg){color:#b9a4ff}
        .mrv-service-chevron{transition:transform .2s}
        .mrv-service-menu[open] .mrv-service-chevron{transform:rotate(180deg)}
        .mrv-service-dropdown{display:grid;gap:3px;padding:7px 0 4px 12px}
        .mrv-service-dropdown button{display:flex;align-items:center;gap:9px;width:100%;padding:9px 10px;border:0;border-radius:9px;background:transparent;color:#aaa6ba;text-align:left;font-size:11px;cursor:pointer}
        .mrv-service-dropdown button:hover{background:rgba(139,92,246,.1);color:#f3edff}
        .mrv-service-dropdown button :global(svg){color:#a78bfa;flex:none}
        .mrv-service-dropdown button span{flex:1}
        .mrv-service-dropdown button small{font-size:8px;letter-spacing:.08em;color:#c4b5fd;border:1px solid rgba(167,139,250,.22);border-radius:20px;padding:3px 5px}
        .mrv-service-dropdown .mrv-firecrawl-link{background:linear-gradient(100deg,rgba(139,92,246,.13),rgba(66,217,245,.07));border:1px solid rgba(167,139,250,.22);color:#e9e4ff}
        .mrv-service-dropdown .mrv-firecrawl-link small{color:#9cecf6;border-color:rgba(84,217,239,.25)}
        .mrv-service-backdrop{position:fixed;z-index:1200;inset:0;display:grid;place-items:center;padding:18px;background:rgba(3,3,10,.78);backdrop-filter:blur(11px)}
        .mrv-service-modal,.mrv-firecrawl-modal{position:relative;width:min(100%,440px);max-height:min(88vh,780px);overflow:auto;padding:27px;border:1px solid rgba(167,139,250,.3);border-radius:21px;background:linear-gradient(150deg,#1b1930,#0d0d16 75%);box-shadow:0 28px 90px rgba(0,0,0,.5);color:#f5f3ff}
        .mrv-service-close{position:absolute;top:14px;right:14px;display:grid;place-items:center;width:33px;height:33px;border:1px solid rgba(255,255,255,.1);border-radius:10px;background:rgba(255,255,255,.04);color:#ddd;cursor:pointer}
        .mrv-service-eyebrow{display:block;color:#a78bfa;font-size:9px;font-weight:800;letter-spacing:.15em}
        .mrv-service-status{display:flex;align-items:center;gap:6px;margin-top:16px;color:#c4b5fd;font-size:9px;font-weight:800;letter-spacing:.12em}
        .mrv-service-modal h2{margin:9px 0;color:#fff;font-size:25px;letter-spacing:-.04em}
        .mrv-service-modal p{color:#aaa8b9;font-size:13px;line-height:1.75}
        .mrv-service-foot{margin:18px 0;padding:12px;border:1px solid rgba(255,255,255,.08);border-radius:11px;color:#b9b4ca;font-size:11px;line-height:1.6}
        .mrv-service-done{width:100%;padding:12px;border:0;border-radius:11px;background:linear-gradient(100deg,#8b5cf6,#42d9f5);color:#090912;font-weight:800;cursor:pointer}
        .mrv-firecrawl-brand{display:flex;align-items:center;gap:12px;margin:20px 0 12px}
        .mrv-firecrawl-brand>span:first-child{display:grid;place-items:center;width:42px;height:42px;border-radius:13px;background:linear-gradient(140deg,rgba(139,92,246,.25),rgba(66,217,245,.16));color:#c4b5fd}
        .mrv-firecrawl-brand b{display:block;font-size:22px;color:#fff;letter-spacing:-.04em}
        .mrv-firecrawl-brand small{display:block;margin-top:3px;color:#9ba3b5;font-size:10px}
        .mrv-firecrawl-intro{color:#aeb4c3;font-size:12px;line-height:1.7}
        .mrv-firecrawl-form{display:grid;gap:9px;margin-top:20px}
        .mrv-firecrawl-form label{font-size:9px;font-weight:800;letter-spacing:.13em;color:#9991c9}
        .mrv-firecrawl-input{display:flex;align-items:center;gap:9px;padding:0 12px;border:1px solid rgba(255,255,255,.12);border-radius:10px;background:rgba(0,0,0,.22);color:#a78bfa}
        .mrv-firecrawl-input input{width:100%;min-width:0;padding:13px 0;border:0;outline:0;background:transparent;color:#f4f3fa;font-size:12px}
        .mrv-firecrawl-input input::placeholder{color:#646b7b}
        .mrv-firecrawl-submit{display:flex;justify-content:center;align-items:center;gap:8px;padding:12px;border:0;border-radius:10px;background:linear-gradient(100deg,#9b7bff,#54d9ef);color:#090912;font-size:11px;font-weight:800}
        .mrv-firecrawl-submit:disabled{opacity:.55;cursor:not-allowed}
        .mrv-firecrawl-notice,.mrv-firecrawl-error{margin-top:13px;padding:11px;border:1px solid rgba(245,190,90,.2);border-radius:10px;background:rgba(245,190,90,.06);color:#e8d2a4;font-size:10px;line-height:1.6}
        .mrv-firecrawl-notice{display:flex;gap:8px}
        .mrv-firecrawl-notice svg{flex:none}
        .mrv-firecrawl-notice code{color:#fff}
        .mrv-firecrawl-connected{display:flex;align-items:center;gap:7px;margin-top:12px;color:#9ee7b0;font-size:10px}
        .mrv-firecrawl-connected i{width:6px;height:6px;border-radius:50%;background:#8ee58a;box-shadow:0 0 8px #8ee58a}
        .mrv-firecrawl-error{border-color:rgba(255,120,120,.2);background:rgba(255,90,90,.06);color:#ffb8b8}
        .mrv-firecrawl-result{margin-top:15px;padding:13px;border:1px solid rgba(84,217,239,.18);border-radius:12px;background:rgba(0,0,0,.2)}
        .mrv-firecrawl-result-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
        .mrv-firecrawl-result-head b,.mrv-firecrawl-result-head small{display:block;overflow-wrap:anywhere}
        .mrv-firecrawl-result-head b{font-size:12px;color:#f4f3fa}
        .mrv-firecrawl-result-head small{margin-top:4px;font-size:9px;color:#8290a3}
        .mrv-firecrawl-result-head a{color:#a78bfa}
        .mrv-firecrawl-result p{font-size:10px;color:#aeb4c3;line-height:1.6}
        .mrv-firecrawl-result pre{max-height:260px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;color:#c5cbd8;font:10px/1.65 ui-monospace,SFMono-Regular,monospace}
        .mrv-firecrawl-truncated{color:#a78bfa;font-size:9px}
        .mrv-firecrawl-centre-link{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:12px;text-decoration:none}\n        .mrv-firecrawl-foot{margin-top:16px;color:#7e8798;font-size:9px;line-height:1.65}
        .mrv-firecrawl-spin{animation:mrv-firecrawl-rotate 1s linear infinite}
        @keyframes mrv-firecrawl-rotate{to{transform:rotate(360deg)}}
      `}</style>
    </>
  );
}

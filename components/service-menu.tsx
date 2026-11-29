"use client";

import { useState } from "react";
import { ChevronDown, Clock3, CreditCard, Flame, Gamepad2, PiggyBank, ReceiptText, Smartphone, Trophy, X } from "lucide-react";

const services = [
  { title: "Bill payments", group: "EVERYDAY PAYMENTS", icon: ReceiptText, detail: "Pay electricity, water, internet and TV subscriptions. Supported billers and countries will appear when the service launches." },
  { title: "Airtime & data (VTU)", group: "MOBILE TOP-UPS", icon: Smartphone, detail: "Top up mobile airtime or data bundles for yourself or someone else. Network coverage and bundles will depend on your country." },
  { title: "Betting", group: "SUPPORTED OPERATORS", icon: Trophy, detail: "Deposits to supported, appropriately licensed betting operators may be available where permitted. Age, identity and location checks may apply." },
  { title: "Gaming coins", group: "GAMES & DIGITAL GOODS", icon: Gamepad2, detail: "Buy supported gaming coins, points and digital credits. Game catalogue, regions and denominations will be shown before launch." },
  { title: "Add SOL savings", group: "SAVE & PLAN", icon: PiggyBank, detail: "Plan flexible SOL savings or choose a fixed lock period, with a clear maturity date and disclosed terms. No SOL can be deposited or locked yet, and no yield is promised." },
  { title: "SOL Virtual Card", group: "CARDS & SPENDING", icon: CreditCard, detail: "A planned virtual card experience designed to let eligible users spend supported card balances funded through their MYRAVEN wallet. Issuing partner, supported countries, fees, eligibility and card-network availability are not confirmed yet. No card can be created or used today." },
];

export default function ServiceMenu() {
  const [selected, setSelected] = useState<(typeof services)[number] | null>(null);
  return (
    <>
      <details className="mrv-service-menu">
        <summary><span className="mrv-service-menu-label"><ReceiptText size={17} />Services</span><ChevronDown className="mrv-service-chevron" size={14} /></summary>
        <div className="mrv-service-dropdown">\n          <a href="/intelligence" className="mrv-firecrawl-link"><Flame size={15} /><span>Firecrawl Intelligence</span><small>SPONSOR</small></a>
          {services.map((service) => {
            const Icon = service.icon;
            return <button type="button" key={service.title} onClick={() => setSelected(service)}>
              <Icon size={15} /><span>{service.title}</span><small>SOON</small>
            </button>;
          })}
        </div>
      </details>
      {selected ? <div className="mrv-service-backdrop" role="presentation" onClick={() => setSelected(null)}>
        <section className="mrv-service-modal" role="dialog" aria-modal="true" aria-labelledby="mrv-service-title" onClick={(event) => event.stopPropagation()}>
          <button className="mrv-service-close" type="button" aria-label="Close" onClick={() => setSelected(null)}><X size={17} /></button>
          <span className="mrv-service-eyebrow">{selected.group}</span>
          <span className="mrv-service-status"><Clock3 size={13} /> COMING SOON</span>
          <h2 id="mrv-service-title">{selected.title}</h2>
          <p>{selected.detail}</p>
          <div className="mrv-service-foot">This feature is being prepared. No payment, card issuance or savings action is processed yet.</div>
          <button className="mrv-service-done" type="button" onClick={() => setSelected(null)}>Got it</button>
        </section>
      </div> : null}
      <style jsx>{`
        .mrv-wallet-overview-link{display:flex;align-items:center;gap:11px;margin:3px 0;padding:11px 13px;border:1px solid rgba(84,217,239,.14);border-radius:11px;background:linear-gradient(100deg,rgba(84,217,239,.07),rgba(155,123,255,.06));color:#d9e8f3;font-size:12px;font-weight:650;transition:background .2s,border-color .2s}
        .mrv-wallet-overview-link:hover{background:rgba(84,217,239,.12);border-color:rgba(84,217,239,.3)}
        .mrv-wallet-overview-link :global(svg){color:#83ddeb}
        .mrv-wallet-overview-link span{margin-left:auto;color:#8fd8e4;font-size:8px;letter-spacing:.1em}
        .mrv-service-menu{margin:3px 0;color:#a9a5ba}
        .mrv-service-menu summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 13px;border:1px solid rgba(167,139,250,.12);border-radius:11px;cursor:pointer;font-size:13px;font-weight:650;transition:background .2s,border-color .2s}
        .mrv-service-menu summary::-webkit-details-marker{display:none}
        .mrv-service-menu summary:hover,.mrv-service-menu[open] summary{background:rgba(139,92,246,.09);border-color:rgba(139,92,246,.3);color:#e9ddff}
        .mrv-service-menu-label{display:flex;align-items:center;gap:11px}
        .mrv-service-menu-label :global(svg){color:#b9a4ff}
        .mrv-service-chevron{transition:transform .2s}
        .mrv-service-menu[open] .mrv-service-chevron{transform:rotate(180deg)}
        .mrv-service-dropdown{display:grid;gap:3px;padding:7px 0 4px 12px}
        .mrv-service-dropdown button,.mrv-service-dropdown .mrv-firecrawl-link{display:flex;align-items:center;gap:9px;width:100%;padding:9px 10px;border:0;border-radius:9px;background:transparent;color:#aaa6ba;text-align:left;font-size:11px;cursor:pointer}
        .mrv-service-dropdown button:hover,.mrv-service-dropdown .mrv-firecrawl-link:hover{background:rgba(139,92,246,.1);color:#f3edff}
        .mrv-service-dropdown button :global(svg),.mrv-service-dropdown .mrv-firecrawl-link :global(svg){color:#a78bfa;flex:none}
        .mrv-service-dropdown button span,.mrv-service-dropdown .mrv-firecrawl-link span{flex:1}\n        .mrv-service-dropdown .mrv-firecrawl-link{border:1px solid rgba(167,139,250,.22);border-radius:9px;background:linear-gradient(100deg,rgba(139,92,246,.13),rgba(66,217,245,.06));color:#e9e4ff;text-decoration:none;font-size:11px}\n        .mrv-service-dropdown .mrv-firecrawl-link small{font-size:8px;letter-spacing:.08em;color:#9cecf6;border:1px solid rgba(84,217,239,.25);border-radius:20px;padding:3px 5px}
        .mrv-service-dropdown button small{font-size:8px;letter-spacing:.08em;color:#c4b5fd;border:1px solid rgba(167,139,250,.22);border-radius:20px;padding:3px 5px}
        .mrv-service-backdrop{position:fixed;z-index:1200;inset:0;display:grid;place-items:center;padding:18px;background:rgba(3,3,10,.78);backdrop-filter:blur(11px)}
        .mrv-service-modal{position:relative;width:min(100%,420px);padding:27px;border:1px solid rgba(167,139,250,.3);border-radius:21px;background:linear-gradient(150deg,#1b1930,#0d0d16 75%);box-shadow:0 28px 90px rgba(0,0,0,.5);color:#f5f3ff}
        .mrv-service-close{position:absolute;top:14px;right:14px;display:grid;place-items:center;width:33px;height:33px;border:1px solid rgba(255,255,255,.1);border-radius:10px;background:rgba(255,255,255,.04);color:#ddd;cursor:pointer}
        .mrv-service-eyebrow{display:block;color:#a78bfa;font-size:9px;font-weight:800;letter-spacing:.15em}
        .mrv-service-status{display:flex;align-items:center;gap:6px;margin-top:16px;color:#c4b5fd;font-size:9px;font-weight:800;letter-spacing:.12em}
        .mrv-service-modal h2{margin:9px 0;color:#fff;font-size:25px;letter-spacing:-.04em}
        .mrv-service-modal p{color:#aaa8b9;font-size:13px;line-height:1.75}
        .mrv-service-foot{margin:18px 0;padding:12px;border:1px solid rgba(255,255,255,.08);border-radius:11px;color:#b9b4ca;font-size:11px;line-height:1.6}
        .mrv-service-done{width:100%;padding:12px;border:0;border-radius:11px;background:linear-gradient(100deg,#8b5cf6,#42d9f5);color:#090912;font-weight:800;cursor:pointer}
      `}</style>
    </>
  );
}

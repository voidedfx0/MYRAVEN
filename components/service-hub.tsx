"use client";

import { useState } from "react";
import {
  ArrowUpRight, Clock3, Gamepad2, PiggyBank, ReceiptText,
  ShieldCheck, Smartphone, Trophy, X,
} from "lucide-react";

type Service = {
  id: string;
  title: string;
  eyebrow: string;
  description: string;
  detail: string;
  icon: typeof ReceiptText;
};

const services: Service[] = [
  {
    id: "bills",
    title: "Bill payments",
    eyebrow: "EVERYDAY PAYMENTS",
    description: "Pay electricity, water, internet and TV subscriptions from one place.",
    detail: "Choose a biller, verify the customer reference and review the exact amount before paying. Supported providers and countries will appear when this service launches.",
    icon: ReceiptText,
  },
  {
    id: "vtu",
    title: "Airtime & data",
    eyebrow: "VTU",
    description: "Top up mobile airtime and data bundles for yourself or someone else.",
    detail: "Select a mobile network, enter the phone number and choose an airtime amount or data bundle. Network coverage and available bundles will depend on your country.",
    icon: Smartphone,
  },
  {
    id: "betting",
    title: "Betting",
    eyebrow: "SUPPORTED OPERATORS",
    description: "Fund supported betting accounts using eligible payment routes.",
    detail: "This service will only launch where permitted and with appropriately licensed providers. Age, identity and location checks may apply. MYRAVEN does not offer betting or guarantee outcomes.",
    icon: Trophy,
  },
  {
    id: "gaming",
    title: "Gaming credits",
    eyebrow: "GAMES & DIGITAL GOODS",
    description: "Buy game coins, points and digital credits with MYRAVEN.",
    detail: "The planned catalogue may include supported game top-ups and digital credits. Available games, regions, denominations and delivery times will be shown before any purchase.",
    icon: Gamepad2,
  },
  {
    id: "savings",
    title: "Add SOL savings",
    eyebrow: "SAVE & PLAN",
    description: "Set SOL aside with a flexible goal or a fixed savings period.",
    detail: "The planned savings experience will let you choose flexible savings or a fixed SOL lock period, review the maturity date, and see any rate, fees and early-withdrawal rules before confirming. No SOL can be deposited or locked yet, and no yield is promised.",
    icon: PiggyBank,
  },
];

export default function ServiceHub() {
  const [selected, setSelected] = useState<Service | null>(null);

  return (
    <section className="service-hub">
      <div className="service-hub-heading">
        <div>
          <span className="service-hub-kicker">THE MYRAVEN EVERYDAY HUB</span>
          <h2>More ways to move value.</h2>
          <p>Everyday payments, digital services and ways to put your SOL aside — brought together in one place.</p>
        </div>
        <span className="service-hub-status"><i /> NEW SERVICES</span>
      </div>

      <div className="service-hub-grid">
        {services.map((service) => {
          const Icon = service.icon;
          return (
            <button className="service-hub-card" key={service.id} type="button" onClick={() => setSelected(service)}>
              <span className="service-hub-icon"><Icon size={19} /></span>
              <span className="service-hub-card-top">
                <small>{service.eyebrow}</small>
                <span className="service-hub-coming">COMING SOON</span>
              </span>
              <strong>{service.title}</strong>
              <span className="service-hub-description">{service.description}</span>
              <span className="service-hub-open">Explore service <ArrowUpRight size={14} /></span>
            </button>
          );
        })}
      </div>

      <div className="service-hub-note">
        <ShieldCheck size={16} />
        <span>These services are being prepared. No bill, top-up, betting deposit, game-credit purchase or savings lock is processed yet.</span>
      </div>

      {selected ? (
        <div className="service-hub-backdrop" role="presentation" onClick={() => setSelected(null)}>
          <section className="service-hub-modal" role="dialog" aria-modal="true" aria-labelledby="service-hub-modal-title" onClick={(event) => event.stopPropagation()}>
            <button className="service-hub-close" type="button" aria-label="Close" onClick={() => setSelected(null)}><X size={18} /></button>
            <span className="service-hub-modal-icon"><selected.icon size={22} /></span>
            <span className="service-hub-kicker">{selected.eyebrow}</span>
            <span className="service-hub-modal-status"><Clock3 size={13} /> COMING SOON</span>
            <h2 id="service-hub-modal-title">{selected.title}</h2>
            <p>{selected.detail}</p>
            <div className="service-hub-modal-foot">We’ll make this available when the right providers and safeguards are ready.</div>
            <button className="service-hub-modal-action" type="button" onClick={() => setSelected(null)}>Got it</button>
          </section>
        </div>
      ) : null}

      <style jsx>{`
        .service-hub{display:grid;gap:20px;margin:8px 0 30px}
        .service-hub-heading{display:flex;justify-content:space-between;align-items:flex-end;gap:18px}
        .service-hub-kicker{display:block;color:#a78bfa;font-size:10px;font-weight:800;letter-spacing:.16em}
        .service-hub-heading h2{margin:8px 0 6px;color:#f5f3ff;font-size:clamp(22px,3vw,30px);letter-spacing:-.045em}
        .service-hub-heading p{margin:0;max-width:620px;color:#9b9aab;font-size:13px;line-height:1.65}
        .service-hub-status{display:flex;align-items:center;gap:8px;white-space:nowrap;color:#b9b4ca;font-size:9px;font-weight:800;letter-spacing:.12em}
        .service-hub-status i{width:7px;height:7px;border-radius:50%;background:#8b5cf6;box-shadow:0 0 12px #8b5cf6}
        .service-hub-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}
        .service-hub-card{position:relative;display:flex;min-height:205px;flex-direction:column;align-items:flex-start;gap:10px;padding:17px;text-align:left;color:#f5f3ff;background:linear-gradient(145deg,rgba(29,27,47,.96),rgba(15,15,24,.98));border:1px solid rgba(167,139,250,.16);border-radius:17px;cursor:pointer;transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease}
        .service-hub-card:hover{transform:translateY(-3px);border-color:rgba(139,92,246,.55);box-shadow:0 14px 35px rgba(0,0,0,.2)}
        .service-hub-icon{display:grid;place-items:center;width:39px;height:39px;border:1px solid rgba(139,92,246,.3);border-radius:12px;color:#c4b5fd;background:rgba(139,92,246,.1)}
        .service-hub-card-top{display:flex;width:100%;align-items:center;justify-content:space-between;gap:8px}
        .service-hub-card-top small{color:#858397;font-size:9px;font-weight:800;letter-spacing:.12em}
        .service-hub-coming{padding:5px 7px;border:1px solid rgba(139,92,246,.25);border-radius:999px;color:#c4b5fd;font-size:8px;font-weight:800;letter-spacing:.08em}
        .service-hub-card strong{font-size:16px;letter-spacing:-.02em}
        .service-hub-description{color:#a4a2b2;font-size:11px;line-height:1.6}
        .service-hub-open{display:flex;align-items:center;gap:5px;margin-top:auto;color:#c4b5fd;font-size:10px;font-weight:700}
        .service-hub-note{display:flex;align-items:flex-start;gap:9px;padding:12px 14px;border:1px solid rgba(103,232,249,.12);border-radius:12px;background:rgba(103,232,249,.035);color:#9da9b4;font-size:10px;line-height:1.55}
        .service-hub-note :global(svg){flex:none;color:#67e8f9}
        .service-hub-backdrop{position:fixed;z-index:1000;inset:0;display:grid;place-items:center;padding:20px;background:rgba(3,3,10,.78);backdrop-filter:blur(12px)}
        .service-hub-modal{position:relative;width:min(100%,440px);padding:27px;border:1px solid rgba(167,139,250,.3);border-radius:22px;background:linear-gradient(150deg,#1b1930,#0d0d16 75%);box-shadow:0 28px 90px rgba(0,0,0,.5);color:#f5f3ff}
        .service-hub-close{position:absolute;top:15px;right:15px;display:grid;place-items:center;width:34px;height:34px;border:1px solid rgba(255,255,255,.1);border-radius:10px;background:rgba(255,255,255,.04);color:#ddd}
        .service-hub-modal-icon{display:grid;place-items:center;width:47px;height:47px;margin-bottom:18px;border-radius:14px;background:rgba(139,92,246,.14);color:#c4b5fd}
        .service-hub-modal-status{display:flex;align-items:center;gap:5px;margin-top:13px;color:#c4b5fd;font-size:9px;font-weight:800;letter-spacing:.12em}
        .service-hub-modal h2{margin:9px 0;color:#fff;font-size:25px;letter-spacing:-.04em}
        .service-hub-modal p{color:#aaa8b9;font-size:13px;line-height:1.75}
        .service-hub-modal-foot{margin:19px 0;padding:12px;border:1px solid rgba(255,255,255,.08);border-radius:11px;color:#b9b4ca;font-size:11px;line-height:1.6}
        .service-hub-modal-action{width:100%;padding:12px;border:0;border-radius:11px;background:linear-gradient(100deg,#8b5cf6,#42d9f5);color:#090912;font-weight:800}
        @media(max-width:900px){.service-hub-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
        @media(max-width:560px){.service-hub-grid{grid-template-columns:1fr}.service-hub-card{min-height:175px}.service-hub-heading{align-items:flex-start;flex-direction:column}.service-hub-status{align-self:flex-start}}
      `}</style>
    </section>
  );
}

"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Activity, ArrowLeftRight, Bell, LayoutDashboard, Menu, Settings2, Flame,
  Smartphone, Wallet, WalletCards, X,
} from "lucide-react";

const items = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Payments", href: "/dashboard?section=payments", icon: ArrowLeftRight },
  { label: "Wallets", href: "/dashboard?section=wallets", icon: Wallet },
  { label: "Funding", href: "/dashboard?section=funding", icon: WalletCards },
  { label: "Activity", href: "/dashboard/activity", icon: Activity },
  { label: "Firecrawl Intelligence", href: "/intelligence", icon: Flame },
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Account details", href: "/dashboard/account-details", icon: Wallet },
  { label: "Settings", href: "/settings", icon: Settings2 },
  { label: "USSD preview", href: "/dashboard?section=ussd", icon: Smartphone },
];

export default function GlobalMenuButton() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // The dashboard already has its own full desktop sidebar and mobile menu.
  if (pathname === "/" || pathname === "/dashboard") return null;

  return (
    <>
      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        style={{
          position: "fixed", left: 18, top: 16, zIndex: 120,
          width: 38, height: 38, display: "grid", placeItems: "center",
          border: "1px solid rgba(148,163,184,.22)", borderRadius: 10,
          background: "#111522", color: "#d8dced", cursor: "pointer",
          boxShadow: "0 5px 22px rgba(0,0,0,.22)",
        }}
      >
        {open ? <X size={18} /> : <Menu size={18} />}
      </button>
      {open ? (
        <>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
            style={{ position: "fixed", inset: 0, zIndex: 110, border: 0, background: "rgba(0,0,0,.56)", cursor: "pointer" }}
          />
          <aside
            aria-label="MYRAVEN navigation"
            style={{
              position: "fixed", inset: "0 auto 0 0", zIndex: 115,
              width: "min(300px, 86vw)", padding: "76px 18px 22px",
              background: "#0b0d13", borderRight: "1px solid rgba(148,163,184,.18)",
              boxShadow: "18px 0 55px rgba(0,0,0,.35)", overflowY: "auto",
            }}
          >
            <div style={{ color: "#f1f3fa", fontSize: 15, fontWeight: 800, letterSpacing: ".16em", padding: "0 10px 24px" }}>
              MYRAVEN
              <div style={{ color: "#777f91", fontSize: 9, fontWeight: 600, letterSpacing: ".14em", marginTop: 7 }}>WORKSPACE MENU</div>
            </div>
            <nav style={{ display: "grid", gap: 5 }}>
              {items.map(({ label, href, icon: Icon }) => (
                <Link
                  href={href}
                  key={label}
                  onClick={() => setOpen(false)}
                  style={{
                    minHeight: 42, display: "flex", alignItems: "center", gap: 12,
                    padding: "0 12px", borderRadius: 8, color: "#c5cada",
                    background: pathname === href.split("?")[0] ? "rgba(139,106,231,.16)" : "transparent",
                    border: "1px solid rgba(148,163,184,.08)", fontSize: 12,
                  }}
                >
                  <Icon size={16} /> {label}
                </Link>
              ))}
            </nav>
          </aside>
        </>
      ) : null}
    </>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import AuthActions from "@/components/auth-actions";
import ServiceMenu from "@/components/service-menu";
import SolanaDevnetLab from "@/components/solana-devnet-lab";
import fundingCountriesData from "../../src/data/funding-countries.json";
import {
  Activity, ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Bell, Check, Coins, CreditCard, Landmark, Smartphone,
  ChevronDown, CircleHelp, Globe2, LayoutDashboard, LockKeyhole,
  Menu, Plus, RefreshCw,
  Settings2, ShieldCheck, Sparkles, Wallet, WalletCards, X,
} from "lucide-react";

type Quote = {
  id: string; rail: "solana" | "bank"; label: string;
  estimatedFee: number; estimatedMinutes: number; reliability: number;
  recipientAmount: number; score: number; reasons: string[]; simulated: true;
};
type WalletConnection = { network: "Solana"; address: string; name: string };
type ActivityCategory = "sent" | "received" | "fund" | "pending" | "proof";
type DemoActivity = { id: string; category: ActivityCategory; title: string; detail: string; amount: string; status: string; time: string; created_at: string; reference: string; counterparty: string; fee?: string; signature?: string; events?: Array<{ stage: string; description: string; created_at: string }>; progress?: Array<{ stage: string; state: string }> };
type RecipientBank = { id?: number; code: string; name: string };
type RecipientProfile = { myravenId: string; displayName: string | null; countryCode: string | null };
type BankResearch = { status: string; sources: Array<{ title: string; url: string; description: string }>; note: string; researchedAt?: string };

declare global {
  interface Window {
    solana?: { isPhantom?: boolean; connect: () => Promise<{ publicKey: { toString: () => string } }>; disconnect?: () => Promise<void> };
  }
}

const money = (value: number, currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(value);

const currencyAliases: Record<string, string> = {
  dollar: "USD", dollars: "USD", usd: "USD", euro: "EUR", euros: "EUR", eur: "EUR",
  pound: "GBP", pounds: "GBP", gbp: "GBP", naira: "NGN", ngn: "NGN",
  shilling: "KES", shillings: "KES", kes: "KES", cedi: "GHS", cedis: "GHS", ghs: "GHS",
  franc: "CHF", francs: "CHF", chf: "CHF",
};

function interpretPayAiRequest(prompt: string) {
  const amountMatch = prompt.match(/(?:^|\s)(?:send\s+)?([0-9]+(?:[.,][0-9]{1,2})?)/i);
  const amount = amountMatch ? Number(amountMatch[1].replace(",", ".")) : null;
  const normalized = prompt.toLowerCase();
  const currencyMatch = normalized.match(/\b(usd|eur|gbp|ngn|kes|ghs|chf|dollars?|euros?|pounds?|naira|shillings?|cedis?|francs?)\b/);
  const currency = currencyMatch ? currencyAliases[currencyMatch[1]] : null;
  const recipientMatch = prompt.match(/\bto\s+(.+?)(?:\s+(?:in|who|with|using|via|should|gets)\b|[,.]|$)/i);
  const recipient = recipientMatch?.[1]?.trim() ?? "";
  const destinationCurrency = /\b(naira|ngn)\b/i.test(prompt) ? "NGN"
    : /\b(dollars?|usd)\b/i.test(prompt) ? "USD"
    : /\b(euros?|eur)\b/i.test(prompt) ? "EUR"
    : /\b(pounds?|gbp)\b/i.test(prompt) ? "GBP"
    : /\b(kes|shillings?)\b/i.test(prompt) ? "KES"
    : /\b(ghs|cedis?)\b/i.test(prompt) ? "GHS" : null;
  const destination = /\b(wallet|solana|address)\b/i.test(prompt) ? "solana" : "bank";
  return { amount, currency, destinationCurrency, destination, recipient };
}

function shortAddress(address: string) {
  return address.length > 16 ? address.slice(0, 7) + "…" + address.slice(-6) : address;
}

export default function Home() {
  const [amount, setAmount] = useState("0.1");
  const [sourceCurrency] = useState("USD");
  const [localCurrency, setLocalCurrency] = useState("NGN");
  const [swapCurrency, setSwapCurrency] = useState("NGN");
  const [accountBalances, setAccountBalances] = useState<Array<{ asset_code: string; network_code: string; account_type: string; balance: string | number }>>([]);
  const [homeBalanceCurrency, setHomeBalanceCurrency] = useState("NGN");
  const [homeSolCurrencyRate, setHomeSolCurrencyRate] = useState<number | null>(null);
  const [homeSolRateLoading, setHomeSolRateLoading] = useState(false);
  const [swapAmount, setSwapAmount] = useState("0.1");
  const [swapPreviewed, setSwapPreviewed] = useState(false);
  const [solUsdRate, setSolUsdRate] = useState<number | null>(null);
  const [solLocalRate, setSolLocalRate] = useState<number | null>(null);
  const [solRateUpdatedAt, setSolRateUpdatedAt] = useState<string | null>(null);
  const [destinationCurrency, setDestinationCurrency] = useState("NGN");
  const [destination, setDestination] = useState("bank");
  const [preference, setPreference] = useState("balanced");
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [notice, setNotice] = useState("Choose your payment details to compare routes.");
  const [loading, setLoading] = useState(false);
  const [wallets, setWallets] = useState<WalletConnection[]>([]);
  const [availableSol, setAvailableSol] = useState<number | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(true);
  const [balanceError, setBalanceError] = useState(false);
  const [balanceSource, setBalanceSource] = useState<"ledger" | "solana_devnet" | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [activeSection, setActiveSection] = useState("home");
  const [externalSolBalance, setExternalSolBalance] = useState<number | null>(null);
  const [externalBalanceLoading, setExternalBalanceLoading] = useState(false);
  const [externalBalanceError, setExternalBalanceError] = useState("");
  const [homeSolBalanceSource, setHomeSolBalanceSource] = useState<"myraven" | "connected">("myraven");
  const [fundingCountry, setFundingCountry] = useState("NG");
  const [fundingCurrency, setFundingCurrency] = useState("NGN");
  const [fundingMethod, setFundingMethod] = useState("bank");
  const [fundingAmount, setFundingAmount] = useState("100");
  const [fundingTargetAsset, setFundingTargetAsset] = useState("USDC");
  const [fundingCheckoutLoading, setFundingCheckoutLoading] = useState(false);
  const [fundingMessage, setFundingMessage] = useState("");
  const [fundingHistory, setFundingHistory] = useState<Array<{
    id: string; funding_method: string; input_kind: string; input_currency: string;
    input_amount: number | string; target_asset: string; credited_output_amount: number | string | null;
    status: string; failure_code: string | null; created_at: string;
  }>>([]);
  const [fundingHistoryLoading, setFundingHistoryLoading] = useState(false);
  const [fundingHistoryMessage, setFundingHistoryMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function loadAccountSummary() {
      try {
        const response = await fetch("/api/account/summary", { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Account data unavailable");
        if (!active) return;

        setDisplayName(data.profile?.display_name ?? "");
        setAccountEmail(data.email ?? "");
        const profileCurrency: Record<string, string> = { NG: "NGN", GH: "GHS", KE: "KES", US: "USD" };
        setLocalCurrency(profileCurrency[String(data.profile?.country_code ?? "NG").toUpperCase()] ?? "NGN");
        setDestinationCurrency(profileCurrency[String(data.profile?.country_code ?? "NG").toUpperCase()] ?? "NGN");
        setBalanceSource(data.balanceSource ?? null);

        const rows = Array.isArray(data.balances) ? data.balances : [];
        setAccountBalances(rows);
        const fundedAssets = rows.filter((row: { account_type?: string; balance?: string | number }) => ["available", "spendable"].includes((row.account_type ?? "").toLowerCase()) && Number(row.balance ?? 0) > 0);
        if (fundedAssets.length && !fundedAssets.some((row: { asset_code?: string }) => row.asset_code?.toUpperCase() === homeBalanceCurrency)) setHomeBalanceCurrency(fundedAssets[0].asset_code.toUpperCase());
        const total = rows.reduce((sum: number, row: { asset_code?: string; network_code?: string; account_type?: string; balance?: string | number }) => {
          const isSol = row.asset_code?.toUpperCase() === "SOL" && row.network_code?.toLowerCase() === "solana";
          const isAvailable = ["available", "spendable"].includes((row.account_type ?? "").toLowerCase());
          const value = Number(row.balance ?? 0);
          return isSol && isAvailable && Number.isFinite(value) ? sum + value : sum;
        }, 0);

        if (data.balanceError) {
          setAvailableSol(null);
          setBalanceError(true);
        } else {
          setAvailableSol(Number.isFinite(total) ? total : 0);
          setBalanceError(false);
        }

        const rowsOfActivity = Array.isArray(data.activity) ? data.activity : [];
        setActivities(rowsOfActivity.map((item: Omit<DemoActivity, "time">) => ({
          ...item,
          time: item.created_at ? new Date(item.created_at).toLocaleString() : "",
        })));
      } catch {
        if (active) {
          setAvailableSol(null);
          setBalanceError(true);
        }
      } finally {
        if (active) setBalanceLoading(false);
      }
    }
    void loadAccountSummary();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const validSections = ["home", "payment", "wallets", "activity", "swap", "markets", "ussd", "funding", "safety", "notifications"];
    const syncActiveSection = () => {
      const section = window.location.hash.replace(/^#/, "");
      setActiveSection(validSections.includes(section) ? section : "home");
    };
    syncActiveSection();
    window.addEventListener("hashchange", syncActiveSection);
    return () => window.removeEventListener("hashchange", syncActiveSection);
  }, []);


  const [walletMessage, setWalletMessage] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState("");
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [approved, setApproved] = useState(false);
  const [payAiOpen, setPayAiOpen] = useState(false);
  const [payAiPrompt, setPayAiPrompt] = useState("");
  const [payAiMessage, setPayAiMessage] = useState("");
  const [recipientReference, setRecipientReference] = useState("");
  const [recipientType, setRecipientType] = useState("myraven");
  const [recipientCountry, setRecipientCountry] = useState("NG");
  const [recipientBank, setRecipientBank] = useState("");
  const [recipientBankAccount, setRecipientBankAccount] = useState("");
  const [recipientBankOptions, setRecipientBankOptions] = useState<RecipientBank[]>([]);
  const [bankDirectoryLoading, setBankDirectoryLoading] = useState(false);
  const [recipientBankName, setRecipientBankName] = useState("");
  const [bankResearch, setBankResearch] = useState<BankResearch | null>(null);
  const [recipientProfile, setRecipientProfile] = useState<RecipientProfile | null>(null);
  const [recipientLookupStatus, setRecipientLookupStatus] = useState("");
  const [recipientLookupLoading, setRecipientLookupLoading] = useState(false);
  const [activities, setActivities] = useState<DemoActivity[]>([]);
  const [activityRefreshing, setActivityRefreshing] = useState(false);
  const [activityFilter, setActivityFilter] = useState<ActivityCategory | "all">("all");
  const [ussdPhone, setUssdPhone] = useState("");
  const [ussdAmount, setUssdAmount] = useState("25");
  const [ussdResult, setUssdResult] = useState("");

  useEffect(() => {
    if (recipientType !== "local-bank") return;
    let active = true;
    setRecipientBankOptions([]);
    setRecipientBank("");
    setRecipientBankName("");
    setBankDirectoryLoading(true);
    fetch(`/api/recipients/banks?country=${encodeURIComponent(recipientCountry)}`, { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Bank directory unavailable.");
        if (active) setRecipientBankOptions(Array.isArray(data.banks) ? data.banks : []);
      })
      .catch((error) => { if (active) setRecipientLookupStatus(error instanceof Error ? error.message : "Bank directory unavailable."); })
      .finally(() => { if (active) setBankDirectoryLoading(false); });
    return () => { active = false; };
  }, [recipientType, recipientCountry]);

  const bestQuote = useMemo(() => quotes.find((quote) => quote.id === selectedRoute) ?? quotes[0], [quotes, selectedRoute]);
  const filteredActivities = useMemo(() => activityFilter === "all" ? activities : activities.filter((item) => item.category === activityFilter), [activities, activityFilter]);

  async function refreshActivity() {
    setActivityRefreshing(true);
    try {
      const response = await fetch("/api/account/summary", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Activity could not be refreshed.");
      const rows = Array.isArray(data.activity) ? data.activity : [];
      setActivities(rows.map((item: Omit<DemoActivity, "time">) => ({
        ...item,
        time: item.created_at ? new Date(item.created_at).toLocaleString() : "",
      })));
    } finally {
      setActivityRefreshing(false);
    }
  }

  useEffect(() => {
    const refresh = () => { void refreshActivity().catch(() => undefined); };
    const interval = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const activityCounts = useMemo(() => ({
    all: activities.length,
    sent: activities.filter((item) => item.category === "sent").length,
    received: activities.filter((item) => item.category === "received").length,
    fund: activities.filter((item) => item.category === "fund").length,
    pending: activities.filter((item) => item.category === "pending").length,
    proof: activities.filter((item) => item.category === "proof").length,
  }), [activities]);

  useEffect(() => {
    let active = true;
    fetch("/api/market/sol-price?currency=" + encodeURIComponent(swapCurrency), { cache: "no-store" })
      .then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Rate unavailable"); return data; })
      .then((data) => { if (!active) return; setSolUsdRate(Number(data.usd)); setSolLocalRate(Number(data.local)); setSolRateUpdatedAt(data.updatedAt ?? null); })
      .catch(() => { if (active) { setSolUsdRate(null); setSolLocalRate(null); setSolRateUpdatedAt(null); } });
    return () => { active = false; };
  }, [swapCurrency]);

  useEffect(() => {
    let active = true;
    setHomeSolRateLoading(true);
    setHomeSolCurrencyRate(null);
    fetch("/api/market/sol-price?currency=" + encodeURIComponent(homeBalanceCurrency), { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Rate unavailable");
        return data;
      })
      .then((data) => { if (active) setHomeSolCurrencyRate(Number(data.local)); })
      .catch(() => { if (active) setHomeSolCurrencyRate(null); })
      .finally(() => { if (active) setHomeSolRateLoading(false); });
    return () => { active = false; };
  }, [homeBalanceCurrency]);

  async function loadFundingHistory() {
    setFundingHistoryLoading(true);
    setFundingHistoryMessage("");
    try {
      const response = await fetch("/api/funding/deposits", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Funding history could not be loaded.");
      setFundingHistory(Array.isArray(data.deposits) ? data.deposits : []);
    } catch (error) {
      setFundingHistoryMessage(error instanceof Error ? error.message : "Funding history is unavailable.");
    } finally {
      setFundingHistoryLoading(false);
    }
  }

  useEffect(() => {
    void loadFundingHistory();

    // Flutterwave returns status, tx_ref and transaction_id after checkout.
    // Never trust the browser status: reconcile the reference server-side.
    const params = new URLSearchParams(window.location.search);
    const returnedStatus = params.get("status");
    const txRef = params.get("tx_ref");
    if (returnedStatus === "successful" && txRef) {
      void fetch("/api/funding/reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tx_ref: txRef }),
      }).then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Payment verification is still processing.");
        await loadFundingHistory();
        if (result.paymentStatus === "successful") {
          setFundingMessage("Payment successful. Your " + (result.conversionStatus ?? "crypto conversion") + " is awaiting settlement.");
        }
      }).catch(() => {
        setFundingMessage("Payment return received. Verification is still processing; refresh your funding activity shortly.");
      });
    }
  }, []);

  async function startFundingCheckout() {
    const country = fundingCountriesData.countries.find((item) => item.code === fundingCountry);
    const currency = fundingCurrency;
    const amountValue = Number(fundingAmount);
    if (!country || !currency || !Number.isFinite(amountValue) || amountValue <= 0) {
      setFundingMessage("Choose a country and enter a valid funding amount.");
      return;
    }
    if (fundingMethod === "solana") {
      setFundingMessage("On-chain Solana deposits are a separate route and are not enabled yet.");
      return;
    }
    const method = fundingMethod === "bank" ? "bank_transfer"
      : fundingMethod === "card" ? "card" : "local_payment";
    setFundingCheckoutLoading(true);
    setFundingMessage("Creating a secure hosted checkout…");
    try {
      const response = await fetch("/api/funding/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amountValue,
          countryCode: fundingCountry,
          currency,
          method,
          targetAsset: fundingTargetAsset,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Funding checkout could not be started.");
      setFundingMessage("Opening Flutterwave secure checkout…");
      window.location.assign(data.checkoutUrl);
    } catch (error) {
      setFundingMessage(error instanceof Error ? error.message : "Funding checkout is unavailable.");
    } finally {
      setFundingCheckoutLoading(false);
    }
  }

  async function calculateRoutes(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!solUsdRate || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      setNotice("A live SOL/USD rate is required before calculating this estimate. No funds have been moved.");
      return;
    }
    setLoading(true);
    setNotice("Comparing illustrative routes from your SOL balance…");
    setApproved(false);
    try {
      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(amount) * (solUsdRate ?? 0),
          sourceCurrency,
          destinationCurrency: recipientType === "local-bank" ? destinationCurrency : "USD",
          destination,
          preference,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not calculate routes.");
      setQuotes(data.quotes);
      setSelectedRoute(data.quotes[0]?.id ?? "");
      setNotice(data.notice);
    } catch (error) {
      setQuotes([]);
      setNotice(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function connectSolana() {
    try {
      if (!window.solana?.isPhantom) {
        setWalletMessage("Phantom wallet was not detected. You can still explore MYRAVEN; provider-based deposits are not connected yet.");
        return;
      }
      const response = await window.solana.connect();
      const address = response.publicKey.toString();
      setWallets([{ network: "Solana", address, name: "Connected Solana wallet" }]);
      setExternalSolBalance(null);
      setExternalBalanceError("");
      setExternalBalanceLoading(true);
      setWalletMessage("Solana wallet connected in read-only mode. Checking its Devnet SOL balance. Make sure Phantom is set to Devnet…");
      try {
        const balanceResponse = await fetch("/api/wallets/solana/balance", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ address }) });
        const balanceData = await balanceResponse.json();
        if (!balanceResponse.ok) throw new Error(balanceData.error ?? "Balance unavailable.");
        setExternalSolBalance(Number(balanceData.sol));
        setWalletMessage("Public Devnet SOL balance loaded. MYRAVEN has not requested transaction permissions.");
      } catch (error) {
        setExternalBalanceError(error instanceof Error ? error.message : "Could not load public balance.");
        setWalletMessage("Wallet connected, but its public balance could not be loaded.");
      } finally {
        setExternalBalanceLoading(false);
      }
    } catch {
      setWalletMessage("Wallet connection was cancelled or unavailable.");
    }
  }

  async function verifyRecipient() {
    const reference = recipientReference.trim();
    setRecipientProfile(null);
    setRecipientLookupStatus("");
    if (recipientType === "local-bank") {
      if (!recipientBank) { setRecipientLookupStatus("Choose the recipient's country and bank first."); return; }
      if (!recipientBankAccount.trim()) { setRecipientLookupStatus("Enter the recipient's bank account number."); return; }
      setRecipientLookupLoading(true);
      setRecipientBankName("");
      setBankResearch(null);
      try {
        const response = await fetch("/api/recipients/bank-lookup", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ countryCode: recipientCountry, bankCode: recipientBank, accountNumber: recipientBankAccount }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Bank account verification failed.");
        setRecipientBankName(data.accountName);
        setRecipientLookupStatus(data.note ?? "Recipient account name matched by the provider test environment.");
        const selectedBankName = recipientBankOptions.find((bank) => bank.code === recipientBank)?.name ?? "";
        try {
          const researchResponse = await fetch("/api/firecrawl/payment-context", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ countryCode: recipientCountry, bankName: selectedBankName }),
          });
          const researchData = await researchResponse.json();
          if (researchResponse.ok) {
            setBankResearch({
              status: String(researchData.status ?? "unavailable"),
              sources: Array.isArray(researchData.sources) ? researchData.sources : [],
              note: String(researchData.note ?? "No additional provider research is available."),
              researchedAt: researchData.researchedAt,
            });
          } else {
            setBankResearch({ status: "unavailable", sources: [], note: "Firecrawl research could not be completed. The account-name result above remains a separate Flutterwave test-provider result." });
          }
        } catch {
          setBankResearch({ status: "unavailable", sources: [], note: "Firecrawl research is temporarily unavailable. The account-name result above remains a separate Flutterwave test-provider result." });
        }
      } catch (error) {
        setRecipientLookupStatus(error instanceof Error ? error.message : "Bank account verification failed.");
      } finally { setRecipientLookupLoading(false); }
      return;
    }

    if (!reference) {
      setRecipientLookupStatus("Enter a recipient identifier first.");
      return;
    }

    if (recipientType === "myraven") {
      setRecipientLookupLoading(true);
      try {
        const response = await fetch("/api/recipients/lookup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ myravenId: reference }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Recipient lookup failed.");
        setRecipientProfile(data.recipient);
        setRecipientLookupStatus("MYRAVEN profile matched. Check the displayed name and ID before continuing.");
      } catch (error) {
        setRecipientLookupStatus(error instanceof Error ? error.message : "Recipient lookup failed.");
      } finally {
        setRecipientLookupLoading(false);
      }
      return;
    }

    if (recipientType === "solana") {
      const base58Address = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(reference);
      setRecipientLookupStatus(base58Address
        ? "Address format looks valid, but the wallet owner is unverified. Confirm the full address independently."
        : "That does not look like a valid Solana address. Check the full address and try again.");
      return;
    }

    setRecipientLookupStatus("MYRAVEN account-number lookup is not connected yet. Use a MYRAVEN ID for profile matching.");
  }

  function confirmDemoPayment() {
    if (!bestQuote) return;
    setApproved(true);
  }

  function simulateUssd() {
    setUssdResult("USSD is coming soon. No payment request was sent.");
  }

  function disconnectWallet(address: string) {
    setWallets((current) => current.filter((wallet) => wallet.address !== address));
    setExternalSolBalance(null);
    setExternalBalanceError("");
    setWalletMessage("Wallet disconnected from this session.");
  }

  const nav = [
    { label: "Home", icon: LayoutDashboard, id: "home" },
    { label: "Payments", icon: ArrowLeftRight, id: "payment" },
    { label: "Wallets", icon: Wallet, id: "wallets" },
    { label: "Activity", icon: Activity, id: "activity" },
    { label: "Swap · Coming Soon", icon: ArrowLeftRight, id: "swap" },
    { label: "Markets · Coming Soon", icon: Coins, id: "markets" },
    { label: "USSD · Coming Soon", icon: Globe2, id: "ussd" },
  ];
  const sectionLabels: Record<string, string> = {
    home: "Home", payment: "Payments", wallets: "Wallets",
    activity: "Activity", swap: "Swap", markets: "Markets", ussd: "USSD Preview", funding: "Funding", safety: "Payment safety", notifications: "Notifications",
  };
  const greetingName = displayName.trim().split(/\s+/)[0];
  const avatarInitial = displayName.trim().charAt(0).toUpperCase() || "M";
  const showingConnectedSol = homeSolBalanceSource === "connected" && wallets.length > 0;
  const homeDisplayedSol = showingConnectedSol ? externalSolBalance : availableSol;
  const homeDisplayedSolLoading = showingConnectedSol ? externalBalanceLoading : balanceLoading;
  const homeDisplayedSolError = showingConnectedSol ? Boolean(externalBalanceError) : balanceError;

  return (
    <main className="app-frame">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <a className="brand" href="#home" aria-label="MYRAVEN home">
          <span className="brand-orbit-lockup">
            <svg className="brand-orbit-art" viewBox="0 0 240 72" aria-hidden="true" focusable="false">
              <defs>
                <linearGradient id="word-orbit-metal" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#F4F1FF"/><stop offset=".42" stopColor="#B8A5FF"/><stop offset=".72" stopColor="#67E8F9"/><stop offset="1" stopColor="#E7EAF4"/></linearGradient>
                <linearGradient id="word-orbit-violet" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#7C3AED"/><stop offset=".52" stopColor="#C4B5FD"/><stop offset="1" stopColor="#E9D5FF"/></linearGradient>
                <linearGradient id="word-orbit-cyan" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#67E8F9"/><stop offset="1" stopColor="#A5F3FC"/></linearGradient>
                <radialGradient id="orbit-planet-violet"><stop stopColor="#FFF"/><stop offset=".35" stopColor="#D8C8FF"/><stop offset="1" stopColor="#8057E8"/></radialGradient>
                <radialGradient id="orbit-planet-cyan"><stop stopColor="#FFF"/><stop offset=".38" stopColor="#A5F3FC"/><stop offset="1" stopColor="#159DB8"/></radialGradient>
              </defs>
              <g className="orbit-plane orbit-plane-back" fill="none" strokeLinecap="round">
                <ellipse cx="120" cy="36" rx="105" ry="25" stroke="url(#word-orbit-violet)" strokeWidth="1.25" opacity=".72"/>
                <circle r="3.1" fill="url(#orbit-planet-violet)" stroke="#E9D5FF" strokeWidth=".55">
                  <animateMotion dur="13s" repeatCount="indefinite" path="M15 36 A105 25 0 1 1 225 36 A105 25 0 1 1 15 36"/>
                </circle>
              </g>
              <g className="orbit-plane orbit-plane-mid" fill="none" strokeLinecap="round">
                <ellipse cx="120" cy="36" rx="99" ry="18" stroke="url(#word-orbit-metal)" strokeWidth="1.45" opacity=".85"/>
                <circle r="2.7" fill="url(#orbit-planet-cyan)" stroke="#CFFAFE" strokeWidth=".5">
                  <animateMotion dur="9s" repeatCount="indefinite" path="M21 36 A99 18 0 1 0 219 36 A99 18 0 1 0 21 36"/>
                </circle>
              </g>
              <g className="orbit-plane orbit-plane-front" fill="none" strokeLinecap="round">
                <ellipse cx="120" cy="36" rx="108" ry="13" stroke="url(#word-orbit-cyan)" strokeWidth="1.15" opacity=".8"/>
                <circle r="2.4" fill="url(#orbit-planet-violet)" stroke="#E9D5FF" strokeWidth=".45">
                  <animateMotion dur="17s" repeatCount="indefinite" path="M12 36 A108 13 0 1 1 228 36 A108 13 0 1 1 12 36"/>
                </circle>
              </g>
            </svg>
            <span className="brand-wordmark">MYRAVEN</span>
            <svg className="brand-orbit-front" viewBox="0 0 240 72" aria-hidden="true" focusable="false">
              <defs>
                <linearGradient id="orbit-word-crossing" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#8B5CF6" stopOpacity="0"/><stop offset=".48" stopColor="#D8CCFF"/><stop offset=".72" stopColor="#67E8F9"/><stop offset="1" stopColor="#67E8F9" stopOpacity="0"/></linearGradient>
                <radialGradient id="orbit-word-planet"><stop stopColor="#FFFFFF"/><stop offset=".4" stopColor="#C4B5FD"/><stop offset="1" stopColor="#7C3AED"/></radialGradient>
              </defs>
              <ellipse cx="120" cy="36" rx="91" ry="9" fill="none" stroke="url(#orbit-word-crossing)" strokeWidth="1.05" opacity=".9"/>
              <circle r="3.2" fill="url(#orbit-word-planet)" stroke="#E9D5FF" strokeWidth=".55">
                <animateMotion dur="7.5s" repeatCount="indefinite" path="M29 36 A91 9 0 1 1 211 36 A91 9 0 1 1 29 36"/>
              </circle>
            </svg>
          </span>
        </a>
        <div className="workspace-label">WORKSPACE <ChevronDown size={13} /></div>
        <div className="workspace-card"><span className="workspace-avatar">M</span><span><b>Personal workspace</b><small>MYRAVEN account</small></span><span className="online-dot" /></div>
        <div className="nav-caption">PLATFORM</div>
        <nav className="side-nav">
          {nav.map(({ label, icon: Icon, id }) => <a className={activeSection === id ? "active" : ""} href={`#${id}`} key={id} onClick={() => { setActiveSection(id); setMenuOpen(false); }}><Icon size={17} />{label}{label === "Payments" ? <span className="nav-soon">NEW</span> : null}</a>)}
          <a href="/intelligence" onClick={() => setMenuOpen(false)}><Sparkles size={17} />Intelligence</a>
          <ServiceMenu />
        </nav>
        <div className="nav-caption tools-caption">TOOLS</div>
        <nav className="side-nav">
          <a className={activeSection === "funding" ? "active" : ""} href="#funding" onClick={() => { setActiveSection("funding"); setMenuOpen(false); }}><WalletCards size={17} />Funding</a>
          <a className={activeSection === "payment" ? "active" : ""} href="#payment" onClick={() => { setActiveSection("payment"); setMenuOpen(false); }}><Globe2 size={17} />SmartRoute</a>
          <a className={activeSection === "safety" ? "active" : ""} href="#safety" onClick={() => { setActiveSection("safety"); setMenuOpen(false); }}><ShieldCheck size={17} />Payment safety</a>
          <a className={activeSection === "ussd" ? "active" : ""} href="#ussd" onClick={() => { setActiveSection("ussd"); setMenuOpen(false); }}><Globe2 size={17} />USSD simulator</a>
          <a className={activeSection === "notifications" ? "active" : ""} href="#notifications" onClick={() => { setActiveSection("notifications"); setMenuOpen(false); }}><Bell size={17} />Notifications</a>
          <a href="/settings"><Settings2 size={17} />Settings</a>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><span className="help-icon"><CircleHelp size={16} /></span><b>Need a hand?</b><p>Explore how MYRAVEN connects payment methods.</p><a href="#payment">Explore platform <ArrowUpRight size={13} /></a></div>
          <a className="profile-row" href="/settings"><span className="profile-avatar">{avatarInitial}</span><span><b>{displayName || "MYRAVEN account"}</b><small>{accountEmail || "Account settings"}</small></span><ChevronDown size={15} /></a>
        </div>
      </aside>

      <section className="main-area">
        <header className="top-header">
          <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu"><Menu size={19} /></button>
          <div className="breadcrumb">Workspace <span>/</span> <b>{sectionLabels[activeSection] ?? "Home"}</b></div>
          <div className="header-actions"><span className="environment-pill"><i /> PREVIEW MODE</span><AuthActions variant="workspace" /><button className="icon-button" aria-label="Notifications"><Bell size={17} /></button><span className="header-avatar">{avatarInitial}</span></div>
        </header>

        <div className="content-wrap">
          {activeSection === "home" ? <>
          <section className="welcome-row" id="home">
            <div><div className="eyebrow"><Sparkles size={13} /> INTELLIGENT PAYMENT ORCHESTRATION</div><h1>{greetingName ? `Good to see you, ${greetingName}.` : "Good to see you."}</h1><p>Your money, your choices. MYRAVEN connects the routes in between.</p></div>
            <div className="welcome-date"><span>PLATFORM STATUS</span><b><i /> Core preview online</b></div>
          </section>

          <section className="metrics-grid home-balance-grid">
            <article className="metric-card balance-metric-card home-sol-balance-card">  <div className="metric-top"><span>Available SOL</span><Wallet size={17} /></div>  {wallets.length > 0 ? <div className="home-sol-source-toggle" role="group" aria-label="Choose SOL balance source">    <button type="button" className={!showingConnectedSol ? "active" : ""} aria-pressed={!showingConnectedSol} onClick={() => setHomeSolBalanceSource("myraven")}>MYRAVEN wallet</button>    <button type="button" className={showingConnectedSol ? "active" : ""} aria-pressed={showingConnectedSol} onClick={() => setHomeSolBalanceSource("connected")}>Connected wallet</button>  </div> : null}  <strong>{homeDisplayedSolLoading ? "Loading…" : homeDisplayedSol === null ? "— SOL" : `${homeDisplayedSol.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 6 })} SOL`}</strong>  <small>{homeDisplayedSolError ? (showingConnectedSol ? "Connected wallet balance unavailable" : "MYRAVEN balance could not be verified") : showingConnectedSol ? "External wallet · Solana Devnet · Read only · Not MYRAVEN funds" : balanceSource === "solana_devnet" ? "MYRAVEN wallet · Solana Devnet test network" : "MYRAVEN wallet · verified available ledger funds"}</small>  <div className="metric-line purple-line" /></article>
            <article className="metric-card balance-metric-card local-currency-balance-card">  <div className="metric-top"><span>Available balance · estimate</span><span className="home-balance-select-wrap">    <select className="home-balance-currency-select" aria-label="Choose display currency" value={homeBalanceCurrency} onChange={(event) => setHomeBalanceCurrency(event.target.value)}>      <option value="NGN">NGN</option><option value="USD">USD</option><option value="EUR">EUR</option><option value="GBP">GBP</option><option value="GHS">GHS</option><option value="KES">KES</option><option value="CHF">CHF</option><option value="CAD">CAD</option><option value="AUD">AUD</option><option value="ZAR">ZAR</option>    </select><ChevronDown size={13} /></span></div>  <strong>{homeDisplayedSolLoading || homeDisplayedSolError || homeDisplayedSol === null || homeSolRateLoading || homeSolCurrencyRate === null ? "—" : money(homeDisplayedSol * homeSolCurrencyRate, homeBalanceCurrency)}</strong>  <small>{balanceError ? "SOL balance could not be verified" : homeSolRateLoading ? "Getting live conversion estimate…" : homeSolCurrencyRate === null ? "Conversion rate unavailable · try again shortly" : `Estimated value of your ${homeDisplayedSol?.toLocaleString("en-US", { maximumFractionDigits: 6 })} SOL balance · ${showingConnectedSol ? "connected wallet" : "MYRAVEN wallet"} · live rate`}</small>  <div className="metric-line cyan-line" /></article>
          </section>
          <section className="home-shortcuts" aria-label="Payment shortcuts">
            <a className="metric-card home-shortcut" href="#payment"><span>Send</span><ArrowUpRight size={17} /><small>Start a payment</small></a>
            <a className="metric-card home-shortcut" href="#funding"><span>Add funds</span><Plus size={17} /><small>Fund your wallet</small></a>
            <a className="metric-card home-shortcut" href="#wallets"><span>Receive</span><ArrowDownLeft size={17} /><small>View receive wallet</small></a>
            <a className="metric-card home-shortcut" href="#swap" onClick={() => setActiveSection("swap")}><span>Swap</span><ArrowLeftRight size={17} /><small>Convert and hold assets</small></a>
          </section>
          <section className="panel activity-panel home-recent-panel">
            <div className="mini-panel-heading"><span className="panel-kicker">RECENT ACTIVITY</span><a href="#activity">View all <ArrowUpRight size={13} /></a></div>
            <div className="demo-activity-list">{activities.filter((item) => !item.id.startsWith("pending-funding-")).length ? activities.filter((item) => !item.id.startsWith("pending-funding-")).slice(0, 2).map((item) => <div className="demo-activity-item" key={item.id}><span className="activity-mark"><ArrowLeftRight size={14} /></span><span className="activity-description"><b>{item.title}</b><small>{item.detail} · {item.time}</small></span><span className="activity-amount"><b>{item.amount}</b><small>{item.status}</small></span></div>) : <div className="activity-empty"><Activity size={17} /><span><b>No activity yet</b><small>Verified deposits and real transaction events will appear here.</small></span></div>}</div>
          </section>
          </> : null}

          {activeSection === "swap" ? (
          <section className="panel activity-panel" id="swap">
            <div className="panel-heading">
              <div>
                <span className="panel-kicker">ASSET CONVERSION · ROADMAP</span>
                <h2>Swap and hold value</h2>
                <p>Convert SOL directly into the fiat currency you prefer, such as naira, dollars, pounds or euros. Hold your converted balance and use supported local cash-out routes when available.</p>
              </div>
              <span className="step-badge">COMING SOON</span>
            </div>
            <div className="swap-converter-grid">
              <article className="metric-card swap-asset-card">
                <div className="metric-top"><span>FROM · YOUR WALLET</span><Wallet size={17} /></div>
                <div className="swap-asset-heading"><strong>SOL</strong><span>Solana</span></div>
                <div className="swap-currency-select-wrap swap-source-currency"><label className="field-label" htmlFor="swap-receive-currency">RECEIVE CURRENCY</label><select id="swap-receive-currency" aria-label="Choose currency to receive" value={swapCurrency} onChange={(event) => { setSwapCurrency(event.target.value); setSwapPreviewed(false); }}><option value="NGN">🇳🇬 NGN · Nigerian naira</option><option value="USD">🇺🇸 USD · US dollar</option><option value="EUR">🇪🇺 EUR · Euro</option><option value="GBP">🇬🇧 GBP · British pound</option><option value="GHS">🇬🇭 GHS · Ghanaian cedi</option><option value="KES">🇰🇪 KES · Kenyan shilling</option><option value="CHF">🇨🇭 CHF · Swiss franc</option><option value="CAD">🇨🇦 CAD · Canadian dollar</option><option value="AUD">🇦🇺 AUD · Australian dollar</option><option value="ZAR">🇿🇦 ZAR · South African rand</option></select></div><label className="field-label" htmlFor="swap-sol-amount">AMOUNT TO CONVERT</label>
                <div className="swap-amount-input"><input id="swap-sol-amount" type="number" min="0.000001" step="0.000001" value={swapAmount} onChange={(event) => { setSwapAmount(event.target.value); setSwapPreviewed(false); }} placeholder="0.00" /><span>SOL</span></div>
                <small className="swap-balance-line">Available SOL: {availableSol === null ? "Balance unavailable" : availableSol.toLocaleString("en-US", { maximumFractionDigits: 6 }) + " SOL"}</small>
              </article>
              <article className="metric-card swap-asset-card swap-receive-card">
                <div className="metric-top"><span>TO · {swapCurrency}</span><Globe2 size={17} /></div>
                
                <span className="swap-output-label">ESTIMATED RECEIVE</span>
                <strong className="swap-output-value">{solLocalRate !== null && Number(swapAmount) > 0 && Number.isFinite(Number(swapAmount)) ? money(Number(swapAmount) * solLocalRate, swapCurrency) : "—"}</strong>
                <small className="swap-balance-line">{solLocalRate === null ? "Live conversion estimate unavailable" : "Indicative rate · " + money(solLocalRate, swapCurrency) + " per SOL"}</small>
                <small className="swap-balance-line">Available {swapCurrency} balance: 0.00 · No completed swaps yet</small><small className="swap-balance-line">This is a preview only. No fiat balance is credited until live swapping is enabled.</small>
              </article>
            </div>
            <div className="swap-preview-actions">
              <button type="button" className="primary-action" onClick={() => setSwapPreviewed(true)} disabled={!swapAmount || !Number.isFinite(Number(swapAmount)) || Number(swapAmount) <= 0 || availableSol === null || Number(swapAmount) > availableSol || solLocalRate === null}>Preview conversion <ArrowLeftRight size={15} /></button>
              {swapPreviewed ? <span className="swap-preview-note">{Number(swapAmount) > 0 ? "Preview ready: " + Number(swapAmount).toLocaleString("en-US", { maximumFractionDigits: 6 }) + " SOL ≈ " + money(Number(swapAmount) * (solLocalRate ?? 0), swapCurrency) : "Enter a valid SOL amount."} · Preview only, no funds moved.</span> : <span className="swap-preview-note">Choose an amount and currency to preview. Swapping is not live yet.</span>}
            </div>
            <div className="funding-route-status">
              <div className="funding-route-status-icon"><ShieldCheck size={17} /></div>
              <div>
                <span className="panel-kicker">TRANSPARENT FEES</span>
                <b>See the full cost before approving a swap</b>
                <p>Every future quote will show the estimated network fee, swap-provider fee and any exchange-rate spread separately, plus the amount you should receive. Fees will depend on the asset, network, liquidity and provider at the time. No fixed fee or live quote is being advertised yet.</p>
              </div>
              <span className="funding-provider-status">NOT LIVE</span>
            </div>
            <div className="funding-next-step">
              <div>
                <span className="panel-kicker">IMPORTANT DISTINCTION</span>
                <b>Convert SOL into the currency you actually use</b>
                <p>The intended flow is SOL → your selected fiat currency (for example NGN, USD, EUR or GBP). Your preferred currency will be chosen from the supported list. Actual delivery to a bank or mobile-money account still requires a separate compliant payout partner and country support.</p>
              </div>
              <span className="read-only-tag"><LockKeyhole size={11} /> NO LIVE SWAPS</span>
            </div>
          </section>
          ) : null}

          {activeSection === "markets" ? (
          <section className="panel activity-panel" id="markets">
            <div className="panel-heading">
              <div>
                <span className="panel-kicker">MARKET INTELLIGENCE · ROADMAP</span>
                <h2>Meme coin markets</h2>
                <p>Discover emerging tokens, follow market activity and understand risk before deciding whether to participate.</p>
              </div>
              <span className="step-badge">COMING SOON</span>
            </div>
            <div className="metrics-grid">
              <article className="metric-card">
                <div className="metric-top"><span>Token discovery</span><Coins size={17} /></div>
                <strong>Planned</strong>
                <small>Explore emerging meme coins across supported networks.</small>
              </article>
              <article className="metric-card">
                <div className="metric-top"><span>Personal watchlists</span><Activity size={17} /></div>
                <strong>Planned</strong>
                <small>Save tokens and follow price and volume changes when market data is connected.</small>
              </article>
              <article className="metric-card">
                <div className="metric-top"><span>Risk intelligence</span><ShieldCheck size={17} /></div>
                <strong>Planned</strong>
                <small>Surface contract, liquidity, holder-concentration and scam-risk signals where reliable data is available.</small>
              </article>
            </div>
            <div className="funding-route-status">
              <div className="funding-route-status-icon"><ShieldCheck size={17} /></div>
              <div>
                <span className="panel-kicker">TRADING STATUS</span>
                <b>Trading is not enabled</b>
                <p>No live token prices, wallet orders or meme-coin trades are being offered here yet. Any future trading will require supported network integrations, clear fees, security checks and country-specific eligibility.</p>
              </div>
              <span className="funding-provider-status">NOT LIVE</span>
            </div>
          </section>
          ) : null}

          {activeSection === "payment" ? (
          <div className="work-grid">
            <section className="panel payment-panel" id="payment">
              <div className="panel-heading"><div><span className="panel-kicker">SMARTROUTE ENGINE</span><h2>Build a payment</h2><p>Compare possible routes before making a decision.</p></div><div className="payment-heading-actions"><button type="button" className={payAiOpen ? "pay-ai-trigger pay-ai-active" : "pay-ai-trigger"} onClick={() => setPayAiOpen((open) => !open)}><Sparkles size={13} /> Pay AI</button><span className="step-badge">01 / 03</span></div></div>
              {payAiOpen ? <div className="pay-ai-box">
                <div className="pay-ai-title"><span className="pay-ai-orb"><Sparkles size={13} /></span><span><b>Pay AI</b><small>Transfer assistant · Preview</small></span></div>
                <p>Describe the transfer. I’ll prepare the amount, currencies and recipient reference for you to review.</p>
                <textarea value={payAiPrompt} onChange={(event) => setPayAiPrompt(event.target.value)} placeholder="e.g. Send 100 CHF to Daniel in Nigeria. He should receive naira in his bank." rows={3} />
                <button type="button" className="pay-ai-submit" onClick={() => {
                  const parsed = interpretPayAiRequest(payAiPrompt);
                  const updates: string[] = [];
                  if (parsed.amount && Number.isFinite(parsed.amount) && parsed.amount > 0) { setAmount(String(parsed.amount)); updates.push("amount"); }
                  if (parsed.currency) updates.push("amount must be entered as SOL");
                  if (parsed.destinationCurrency) { setDestinationCurrency(parsed.destinationCurrency); updates.push("recipient currency"); }
                  if (parsed.destination) setDestination(parsed.destination);
                  if (parsed.recipient) { setRecipientReference(parsed.recipient); updates.push("recipient reference"); }
                  setPayAiMessage(updates.length ? "Prepared " + updates.join(", ") + ". Check every detail below, then calculate a route. This assistant preview does not identify or contact a real recipient." : "I couldn’t confidently identify the amount or currencies. Include an amount and currency, for example: “Send 0.1 SOL to Daniel in Nigeria, paid out in NGN.”");
                }}>Prepare transfer <ArrowUpRight size={13} /></button>
                {payAiMessage ? <div className="pay-ai-feedback">{payAiMessage}</div> : null}
                <small className="pay-ai-disclaimer">Assisted form parsing only. Live AI, recipient lookup and payment execution are not connected yet.</small>
              </div> : null}
              <form onSubmit={calculateRoutes}>
                <label className="field-label">YOU SEND · SOL</label>
                <div className="amount-field"><input value={amount} onChange={(event) => setAmount(event.target.value)} type="number" min="0.000001" step="0.000001" required aria-label="Amount to send in SOL" /><span className="amount-currency-static">SOL</span></div>
                <p className="sol-local-equivalent">{solLocalRate && Number.isFinite(Number(amount)) ? "≈ " + new Intl.NumberFormat("en-NG", { style: "currency", currency: localCurrency, maximumFractionDigits: 2 }).format(Number(amount) * solLocalRate) + " " + localCurrency : "Local-currency estimate loads when the live SOL rate is available."}{solRateUpdatedAt ? " · Rate updated " + new Date(solRateUpdatedAt).toLocaleTimeString() : ""}</p>
                <div className="transfer-connector"><span><ArrowDownLeft size={15} /></span><i /></div>
                <label className="field-label">RECIPIENT GETS</label>
                <select className="recipient-method-select" value={recipientType} onChange={(event) => { setRecipientType(event.target.value); setRecipientProfile(null); setRecipientLookupStatus(""); setRecipientReference(""); setRecipientBank(""); setRecipientBankAccount(""); setRecipientBankName(""); setBankResearch(null); setRecipientLookupStatus(""); setDestination(event.target.value === "local-bank" ? "bank" : "solana"); if (event.target.value === "local-bank") setDestinationCurrency(({ NG: "NGN", GH: "GHS", KE: "KES", US: "USD" } as Record<string, string>)[recipientCountry] || "NGN"); }} aria-label="Recipient destination">
                  <option value="solana">SOL address</option>
                  <option value="myraven">MYRAVEN ID</option>
                  <option value="account">MYRAVEN account number</option>
                  <option value="local-bank">Local bank</option>
                </select>
                <label className="field-label preference-label">RECIPIENT IDENTIFIER</label>
                {recipientType === "local-bank" ? <div className="local-bank-fields">
                  <label className="field-label">RECIPIENT COUNTRY</label>
                  <select value={recipientCountry} onChange={(event) => { const code = event.target.value; setRecipientCountry(code); setRecipientBank(""); setRecipientBankName(""); setBankResearch(null); setRecipientLookupStatus(""); setDestinationCurrency(({ NG: "NGN", GH: "GHS", KE: "KES", US: "USD" } as Record<string, string>)[code] || "NGN"); }} aria-label="Recipient country">
                    <option value="NG">Nigeria · NGN</option><option value="GH">Ghana · GHS</option><option value="KE">Kenya · KES</option><option value="US">United States · USD</option>
                  </select>
                  <label className="field-label">BANK</label>
                  <select value={recipientBank} onChange={(event) => { setRecipientBank(event.target.value); setRecipientBankName(""); setBankResearch(null); setRecipientLookupStatus(""); }} aria-label="Recipient bank" disabled={bankDirectoryLoading || recipientBankOptions.length === 0}>
                    <option value="">{bankDirectoryLoading ? "Loading banks…" : recipientBankOptions.length ? "Choose a bank" : "No banks returned for this country"}</option>
                    {recipientBankOptions.map((bank) => <option key={bank.code} value={bank.code}>{bank.name}</option>)}
                  </select>
                  <label className="field-label">RECIPIENT ACCOUNT NUMBER</label>
                  <input value={recipientBankAccount} onChange={(event) => { setRecipientBankAccount(event.target.value); setRecipientBankName(""); setBankResearch(null); setRecipientLookupStatus(""); }} placeholder="Enter recipient account number" aria-label="Recipient bank account number" />
                  <p className="recipient-lookup-status">{bankDirectoryLoading ? "Loading the selected country's supported banks…" : "Bank options come from Flutterwave's test bank directory. Account-name lookup verifies the account only; it does not send money."}</p>
                </div> : <div className="recipient-lookup-row">
                  <input className="recipient-reference-input" value={recipientReference} onChange={(event) => { setRecipientReference(event.target.value); setRecipientProfile(null); setRecipientLookupStatus(""); }} placeholder={recipientType === "myraven" ? "MRV-XXXXXXXXXX" : recipientType === "account" ? "MYRAVEN account number" : "Paste Solana address"} aria-label="Recipient identifier" />
                </div>}
                {recipientType !== "local-bank" ? <button type="button" className="verify-recipient-button" onClick={verifyRecipient} disabled={recipientLookupLoading}>
                  <ShieldCheck size={13} /> {recipientLookupLoading ? "Checking recipient…" : recipientType === "solana" ? "Validate SOL address" : "Verify recipient"}
                </button> : <button type="button" className="verify-recipient-button" onClick={verifyRecipient} disabled={recipientLookupLoading || bankDirectoryLoading}><ShieldCheck size={13} /> {recipientLookupLoading ? "Checking account…" : "Verify account name"}</button>}
                {recipientBankName ? <div className="recipient-verification-card">
                  <div className="recipient-avatar">{recipientBankName.slice(0, 1).toUpperCase()}</div>
                  <div className="recipient-verification-copy"><b>{recipientBankName}</b><small>{recipientBankOptions.find((bank) => bank.code === recipientBank)?.name || "Selected bank"} · {recipientCountry} · ••••{recipientBankAccount.slice(-4)}</small><em><Check size={11} /> Account name matched · Flutterwave test</em></div>
                </div> : null}
                {recipientBankName ? <div style={{ marginTop: 12, padding: 14, border: "1px solid rgba(167,139,250,.2)", borderRadius: 13, background: "linear-gradient(120deg,rgba(139,92,246,.08),rgba(66,217,245,.035))" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                    <b style={{ display: "flex", alignItems: "center", gap: 7, color: "#ded5ff", fontSize: 10 }}><Sparkles size={13} /> FIRECRAWL · BANK RESEARCH</b>
                    <small style={{ color: bankResearch?.status === "completed" ? "#8ee6bd" : "#a9a2bd", fontSize: 9 }}>{bankResearch?.status === "completed" ? "SOURCES FOUND" : bankResearch?.status === "not_configured" ? "CONNECT API KEY" : bankResearch?.status === "unavailable" ? "RESEARCH UNAVAILABLE" : "CHECKING…"}</small>
                  </div>
                  <p style={{ margin: "9px 0", color: "#a9adbd", fontSize: 10, lineHeight: 1.6 }}>{bankResearch?.note ?? "Looking up public information about the selected bank. Your account number is not sent to Firecrawl."}</p>
                  {bankResearch?.sources.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "7px 0", borderTop: "1px solid rgba(255,255,255,.06)", color: "#c4b5fd", fontSize: 10, textDecoration: "none" }}>{source.title}<ArrowUpRight size={12} /></a>)}
                  <small style={{ display: "block", marginTop: 7, color: "#858b9b", fontSize: 9, lineHeight: 1.55 }}>Account ownership was matched separately by Flutterwave&apos;s test account-resolution API. Firecrawl researches public bank information; it does not certify the bank or guarantee a payment is safe.</small>
                </div> : null}
                {recipientProfile ? <div className="recipient-verification-card">
                  <div className="recipient-avatar">{(recipientProfile.displayName || "M").slice(0, 1).toUpperCase()}</div>
                  <div className="recipient-verification-copy">
                    <b>{recipientProfile.displayName || "MYRAVEN user"}</b>
                    <small>{recipientProfile.myravenId}{recipientProfile.countryCode ? " · " + recipientProfile.countryCode : ""}</small>
                    <em><Check size={11} /> MYRAVEN profile matched</em>
                  </div>
                </div> : null}
                {recipientLookupStatus ? <p className={recipientProfile ? "recipient-lookup-status verified" : "recipient-lookup-status"} role="status">{recipientLookupStatus}</p> : null}
                <label className="field-label preference-label">ROUTE PRIORITY</label>
                <div className="preference-options">{[{id:"balanced",label:"Balanced"},{id:"lowest-cost",label:"Lowest cost"},{id:"fastest",label:"Fastest"},{id:"most-reliable",label:"Reliability"}].map((option) => <button type="button" className={preference === option.id ? "preference-active" : ""} onClick={() => setPreference(option.id)} key={option.id}>{option.label}</button>)}</div>
                <button className="primary-action" type="submit" disabled={loading}>{loading ? <RefreshCw size={16} className="spin" /> : <Sparkles size={16} />}{loading ? "Comparing routes…" : "Find best route"}<ArrowUpRight size={16} /></button>
              </form>
              <div className="notice-line"><ShieldCheck size={14} /> No funds move during route comparison.</div>
            </section>

            <section className="panel route-panel">
              <div className="panel-heading"><div><span className="panel-kicker">INTELLIGENCE OUTPUT</span><h2>Route recommendations</h2><p>Ranked by your selected priorities.</p></div><span className="live-indicator"><i /> PREVIEW</span></div>
              {quotes.length === 0 ? <div className="empty-routes"><div className="empty-orbit"><ArrowLeftRight size={23} /></div><b>Your route options will appear here</b><p>Enter a payment amount and select “Find best route” to see a comparison.</p></div> : <div className="route-list">{quotes.map((quote, index) => <button className={`route-option ${selectedRoute === quote.id ? "route-selected" : ""}`} onClick={() => setSelectedRoute(quote.id)} key={quote.id}><span className={`route-icon ${quote.rail}`}>{quote.rail === "solana" ? "S" : "↗"}</span><span className="route-info"><b>{quote.label}{index === 0 ? <em>BEST MATCH</em> : null}</b><small>{quote.estimatedMinutes} min · {quote.reliability}% illustrative reliability</small></span><span className="route-output"><b>{money(quote.recipientAmount, destinationCurrency)}</b><small>Fee {money(quote.estimatedFee, sourceCurrency)}</small></span><span className="route-score">{quote.score}</span></button>)}</div>}
              {quotes.length > 0 ? <div className="route-explanation"><Sparkles size={15} /><span><b>Why this route?</b> {bestQuote?.reasons.join(" · ")}</span></div> : <div className="route-footnote"><span><span className="legend-dot purple" /> Cost</span><span><span className="legend-dot cyan" /> Speed</span><span><span className="legend-dot green" /> Reliability</span></div>}
              {quotes.length > 0 ? <button className="secondary-action" onClick={() => setApprovalOpen(true)}>Review payment details <ArrowUpRight size={15} /></button> : null}
              <p className="simulation-note">{notice}</p>
            </section>
          </div>

          ) : null}

          {activeSection === "funding" ? (
          <section className="panel wallet-panel funding-hub-panel" id="funding">
            <div className="panel-heading wallet-heading funding-heading">
              <div>
                <span className="panel-kicker">MYRAVEN FUNDING · ONE WALLET</span>
                <h2>Add money to your MYRAVEN wallet</h2>
                <p>Choose your country to see the funding routes that can serve it. Your local currency is identified from your selection.</p>
              </div>
              <span className="read-only-tag"><LockKeyhole size={12} /> TEST MODE · DEVNET</span>
            </div>

            <div className="funding-country-row">
              <div className="funding-country-field">
                <label className="field-label" htmlFor="funding-country">YOUR COUNTRY OR REGION</label>
                <select id="funding-country" value={fundingCountry} onChange={(event) => { const code = event.target.value; setFundingCountry(code); setFundingCurrency(fundingCountriesData.countries.find((item) => item.code === code)?.currency?.[0] ?? ""); }}>
                  <option value="">Choose a country or region</option>
                  {fundingCountriesData.countries.map((country) => (
                    <option value={country.code} key={country.code}>{country.name} ({country.code})</option>
                  ))}
                </select>
              </div>
              <div className="funding-currency-card">
                <span>DETECTED LOCAL CURRENCY</span>
                <strong>{fundingCountriesData.countries.find((country) => country.code === fundingCountry)?.currency?.join(" / ") || "—"}</strong>
                <small>{fundingCountriesData.countries.find((country) => country.code === fundingCountry)?.currencyName?.join(" / ") || "Select a country to identify its currency"}</small>
              </div>
            </div>

            <div className="funding-section-label">
              <div><span className="panel-kicker">FUNDING METHODS</span><h3>Choose how to add money</h3></div>
              <span className="funding-method-count">5 METHOD TYPES</span>
            </div>
            <div className="funding-method-grid">
              {[
                { id: "bank", title: "Bank transfer", detail: "Local or international bank transfer", note: "Bank partner required", icon: Landmark },
                { id: "local", title: "Local payment", detail: "Country-specific bank and payment rails", note: "Live country options not connected", icon: Globe2 },
                { id: "mobile", title: "Mobile money", detail: "Supported mobile-money providers", note: "Provider connection required", icon: Smartphone },
                { id: "card", title: "Debit or credit card", detail: "Add funds using an eligible card", note: "Card processor not connected", icon: CreditCard },
                { id: "solana", title: "Solana funding", detail: "Fund with supported SOL or SPL assets", note: "On-chain deposit monitoring not connected", icon: WalletCards },
              ].map((method) => {
                const Icon = method.icon;
                return (
                  <button type="button" key={method.id} onClick={() => setFundingMethod(method.id)} className={`funding-method-card ${fundingMethod === method.id ? "funding-method-selected" : ""}`}>
                    <span className="funding-method-icon"><Icon size={18} /></span>
                    <span className="funding-method-copy"><b>{method.title}</b><small>{method.detail}</small><em>{method.note}</em></span>
                    <span className="funding-method-radio">{fundingMethod === method.id ? <Check size={13} /> : null}</span>
                  </button>
                );
              })}
            </div>

            <div className="funding-route-status">
              <div className="funding-route-status-icon"><ShieldCheck size={17} /></div>
              <div>
                <span className="panel-kicker">COUNTRY ROUTE CHECK</span>
                <b>{fundingCountry ? `Funding route for ${fundingCountriesData.countries.find((country) => country.code === fundingCountry)?.name || fundingCountry}` : "Choose your country to check funding routes"}</b>
                <p>{fundingCountry ? "Your country and currency are identified. MYRAVEN will only display banks, payment providers or account details after a connected funding partner confirms they are available for this country and your account." : "Select a country above. MYRAVEN will use it to determine the local currency and check eligible funding methods."}</p>
              </div>
              <span className="funding-provider-status">NO LIVE PROVIDER</span>
            </div>

            <div className="funding-next-step">
              <div>
                <span className="panel-kicker">SELECTED METHOD</span>
                <b>{({ bank: "Bank transfer", local: "Local payment", mobile: "Mobile money", card: "Debit or credit card", solana: "Solana funding" } as Record<string, string>)[fundingMethod]}</b>
                <p>Fiat checkout is routed through Flutterwave. The exact methods shown at checkout depend on your country, currency and merchant account configuration.</p>
              </div>
              <span className="read-only-tag"><LockKeyhole size={11} /> TEST SETUP</span>
            </div>
            <div className="funding-checkout-controls">
              <label className="funding-country-field">
                <span className="field-label">AMOUNT TO ADD</span>
                <input type="number" min="1" max="1000000" step="0.01" value={fundingAmount} onChange={(event) => setFundingAmount(event.target.value)} />
              </label>
              <label className="funding-country-field">
                <span className="field-label">PAYMENT CURRENCY</span>
                <select value={fundingCurrency} onChange={(event) => setFundingCurrency(event.target.value)}>
                  {(fundingCountriesData.countries.find((item) => item.code === fundingCountry)?.currency ?? []).map((code) => <option value={code} key={code}>{code}</option>)}
                </select>
              </label>
              <label className="funding-country-field">
                <span className="field-label">WALLET ASSET</span>
                <select value={fundingTargetAsset} onChange={(event) => setFundingTargetAsset(event.target.value)}>
                  <option value="USDC">USDC · Solana</option>
                  <option value="SOL">SOL · Solana</option>
                </select>
              </label>
              <button type="button" className="primary-action funding-checkout-button" onClick={startFundingCheckout} disabled={fundingCheckoutLoading || fundingMethod === "solana"}>
                {fundingCheckoutLoading ? <RefreshCw size={16} className="spin" /> : <ArrowUpRight size={16} />}
                Continue to secure checkout
              </button>
            </div>
            {fundingMessage ? <p className="funding-disclaimer" role="status">{fundingMessage}</p> : null}
            <div className="funding-history">
              <div className="funding-history-heading">
                <div><span className="panel-kicker">YOUR WALLET FUNDING</span><h3>Recent funding activity</h3></div>
                <button type="button" className="connect-button" onClick={() => void loadFundingHistory()} disabled={fundingHistoryLoading}>
                  <RefreshCw size={13} className={fundingHistoryLoading ? "spin" : ""} /> Refresh
                </button>
              </div>
              {fundingHistoryMessage ? <p className="funding-disclaimer" role="status">{fundingHistoryMessage}</p> : null}
              {fundingHistory.length ? <div className="funding-history-list">
                {fundingHistory.map((deposit) => <div className="funding-history-item" key={deposit.id}>
                  <span className="funding-history-mark"><WalletCards size={15} /></span>
                  <span className="funding-history-copy">
                    <b>{money(Number(deposit.input_amount), deposit.input_currency)} · {deposit.target_asset} requested</b>
                    <small>{deposit.funding_method.replaceAll("_", " ")} · {new Date(deposit.created_at).toLocaleString()}</small>
                  </span>
                  <span className={`funding-history-status status-${deposit.status}`}>
                    {deposit.status === "credited" ? "Wallet funded"
                      : deposit.status === "converting" ? "Payment successful · conversion pending"
                      : deposit.status === "submitted_onchain" || deposit.status === "confirming" ? "Crypto settlement pending"
                      : deposit.status === "awaiting_payment" ? "Awaiting payment confirmation"
                      : deposit.status.replaceAll("_", " ")}
                    {deposit.credited_output_amount ? <small>{deposit.credited_output_amount} {deposit.target_asset} credited</small>
                      : deposit.status === "converting" ? <small>Fiat received · no crypto credited yet</small> : null}
                  </span>
                </div>)}
              </div> : <p className="funding-history-empty">{fundingHistoryLoading ? "Loading funding activity…" : "Your verified funding requests will appear here."}</p>}
            </div>
            <p className="funding-disclaimer"><ShieldCheck size={13} /> Test integration only. A successful fiat payment is verified server-side and held for conversion; MYRAVEN will not show SOL or USDC as available until the conversion and settlement provider is connected.</p>
          </section>
          ) : null}

          {activeSection === "wallets" ? (
          <section className="panel wallet-panel" id="wallets">
            <div className="panel-heading wallet-heading"><div><span className="panel-kicker">CONNECTED ASSETS</span><h2>Wallet connections</h2><p>Connect Phantom on Solana Devnet, view its test SOL balance and optionally sign a verifiable test transaction. MYRAVEN never asks for your seed phrase.</p></div><span className="read-only-tag"><ShieldCheck size={12} /> DEVNET TEST</span></div>
            <div className="wallet-connect-grid">
              <article className="wallet-connect-card"><div className="wallet-network-logo solana-logo">S</div><div className="wallet-copy"><b>Solana</b><small>Phantom · Devnet · Public address only</small></div><button onClick={connectSolana} className="connect-button">Connect wallet <Plus size={14} /></button></article>
              
            </div>
            {walletMessage ? <p className="wallet-message">{walletMessage}</p> : null}
            {wallets.length > 0 ? <div className="connected-list">{wallets.map((wallet) => <div className="connected-wallet" key={wallet.address}><span className={`mini-network ${wallet.network.toLowerCase()}`}>S</span><span><b>{wallet.name}</b><small>{shortAddress(wallet.address)}</small></span><span className="connected-label"><i /> Connected · Devnet</span><button onClick={() => { void navigator.clipboard.writeText(wallet.address); setWalletMessage("Connected wallet address copied."); }} className="disconnect-button">Copy</button><button onClick={() => disconnectWallet(wallet.address)} className="disconnect-button">Disconnect</button></div>)}</div> : <div className="wallet-empty"><WalletCards size={18} /><span>No wallets connected yet</span></div>}
            {wallets[0] ? <div className="receive-address-value external-receive-address"><div><span className="panel-kicker">EXTERNAL SOLANA DEVNET ADDRESS · READ ONLY</span><code>{wallets[0].address}</code></div><button className="connect-button" onClick={() => { void navigator.clipboard.writeText(wallets[0].address); setWalletMessage("External Solana address copied."); }}>Copy address</button></div> : null}
            <div className="wallet-balance-grid">
              <article className="wallet-balance-card myraven-wallet-card">
                <div className="wallet-balance-card-top"><span><Wallet size={15} /> MYRAVEN WALLET</span><small>{balanceSource === "solana_devnet" ? "SOLANA DEVNET" : "INTERNAL LEDGER"}</small></div>
                <strong>{balanceLoading ? "Loading…" : availableSol === null ? "— SOL" : `${availableSol.toLocaleString("en-US", { maximumFractionDigits: 8 })} SOL`}</strong>
                <p>Available to send from your MYRAVEN account. Pending funds are excluded.</p>
                <small className="wallet-card-foot">{balanceError ? "Balance could not be verified" : balanceSource === "solana_devnet" ? "Live on-chain balance · Solana Devnet · Test only" : "Ledger-backed balance · verified posted entries"}</small>
              </article>
              <article className="wallet-balance-card external-wallet-card">
                <div className="wallet-balance-card-top"><span><WalletCards size={15} /> CONNECTED WALLET</span><small>READ ONLY</small></div>
                <strong>{externalBalanceLoading ? "Checking…" : externalSolBalance === null ? "— SOL" : `${externalSolBalance.toLocaleString("en-US", { maximumFractionDigits: 8 })} SOL`}</strong>
                <p>{wallets.length ? shortAddress(wallets[0].address) : "Connect Phantom to view a public SOL balance."}</p>
                <small className="wallet-card-foot">{externalBalanceError || (wallets.length ? "External wallet · Devnet · Not MYRAVEN funds" : "No external wallet connected")}</small>
              </article>
            </div>
            <SolanaDevnetLab connectedAddress={wallets[0]?.address} />
            <div className="wallet-security"><ShieldCheck size={15} /><span>Wallet balances are informational. Only the separate Devnet test above requests transaction signing, and only after your explicit Phantom approval. MYRAVEN never accesses your seed phrase or private key.</span></div>
          </section>
          ) : null}

          {activeSection === "ussd" ? (
          <section className="panel ussd-panel" id="ussd">
            <div className="panel-heading"><div><span className="panel-kicker">INCLUSIVE PAYMENTS · DEMO</span><h2>USSD payment simulator</h2><p>Preview how a basic-phone user could start a payment without a smartphone app.</p></div><span className="step-badge">COMING SOON</span></div>
            <div className="ussd-layout"><div className="ussd-phone"><div className="ussd-phone-top">MYRAVEN MOBILE</div><div className="ussd-screen"><b>MYRAVEN</b><span>1. Send money</span><span>2. Check balance</span><span>3. Add funds</span><span>4. Help</span><small>Demo USSD menu · No carrier connection</small></div><div className="ussd-keypad">1　 2　 3<br/>4　 5　 6<br/>7　 8　 9<br/>*　 0　 #</div></div>
              <div className="ussd-form"><label className="field-label">RECIPIENT PHONE</label><input value={ussdPhone} onChange={(event) => setUssdPhone(event.target.value)} placeholder="+234 800 000 0000" />
                <label className="field-label">AMOUNT (USD DEMO)</label><input type="number" min="0.01" value={ussdAmount} onChange={(event) => setUssdAmount(event.target.value)} />
                <button className="primary-action" onClick={simulateUssd} disabled>USSD is coming soon <ArrowUpRight size={15} /></button>
                {ussdResult ? <p className="ussd-result">{ussdResult}</p> : null}
              </div>
            </div>
          </section>
          ) : null}

          {activeSection === "safety" ? <section className="bottom-grid" id="safety">
            <article className="panel safety-panel"><div className="mini-panel-heading"><span className="safety-icon"><ShieldCheck size={17} /></span><span className="panel-kicker">PAYMENT SAFETY</span></div><h3>You stay in control.</h3><p>Every payment requires a clear review and explicit approval. A quote alone never authorizes a transaction.</p><div className="safety-points"><span><Check size={13} /> Fees shown before approval</span><span><Check size={13} /> No automatic fund movement</span><span><Check size={13} /> No blind payment retries</span></div></article>
          </section> : null}
          {activeSection === "activity" ? <section className="panel activity-panel activity-centre" id="activity">
            <div className="activity-centre-heading"><div><span className="panel-kicker">TRANSACTION RECORD CENTRE</span><h2>Activity</h2><p>Real transfers and funding progress only. Preview quotes and approvals are not recorded as completed transactions.</p></div><button type="button" className="connect-button" onClick={() => void refreshActivity().catch(() => undefined)} disabled={activityRefreshing}><RefreshCw size={13} className={activityRefreshing ? "animate-spin" : ""} /> {activityRefreshing ? "Checking…" : "Refresh status"}</button></div>
            <div className="activity-tabs" role="tablist" aria-label="Activity categories">
              {([{key:"all",label:"All"},{key:"sent",label:"Sent"},{key:"received",label:"Received"},{key:"fund",label:"Fund"},{key:"pending",label:"Pending"},{key:"proof",label:"On-chain proof"}] as const).map((tab) => <button type="button" role="tab" aria-selected={activityFilter === tab.key} className={activityFilter === tab.key ? "activity-tab active" : "activity-tab"} key={tab.key} onClick={() => setActivityFilter(tab.key)}>{tab.label}<span>{activityCounts[tab.key]}</span></button>)}
            </div>
            <div className="activity-record-list">
              {filteredActivities.length ? filteredActivities.map((item) => <article className="activity-record" key={item.id}>
                <div className="activity-record-main"><span className="activity-mark"><ArrowLeftRight size={14} /></span><div className="activity-record-copy"><b>{item.title} · {item.counterparty}</b><small>{item.detail}</small><small>{item.time} · Ref {item.reference}</small>{item.fee ? <small>Fee · {item.fee}</small> : null}{item.signature ? <small className="activity-signature">Solana signature · {item.signature} <a href={`https://explorer.solana.com/tx/${encodeURIComponent(item.signature)}?cluster=devnet`} target="_blank" rel="noreferrer">Open Explorer</a></small> : null}</div><div className="activity-record-value"><b>{item.amount || "Amount unavailable"}</b><small className={item.status.toLowerCase().includes("completed") || item.status.toLowerCase().includes("confirmed") ? "activity-status-positive" : "activity-status-neutral"}>{item.status}</small></div></div>
                {item.progress?.length ? <div className="activity-progress-list">{item.progress.map((step, index) => <div className="activity-progress-step" key={`${item.id}-progress-${index}`}><i /><span><b>{step.stage}</b><small>{step.state}</small></span></div>)}</div> : null}
                {item.events?.length ? <div className="activity-event-list">{item.events.map((event, index) => <div className="activity-event" key={`${item.id}-${index}`}><i /><span><b>{event.stage}</b><small>{event.description} · {new Date(event.created_at).toLocaleString()}</small></span></div>)}</div> : null}
              </article>) : <div className="activity-empty"><Activity size={17} /><span><b>No {activityFilter} records yet</b><small>{activityFilter === "fund" ? "Your real Flutterwave payments, conversion stages and verified wallet credits will appear here." : activityFilter === "pending" ? "Scheduled sends and unsettled transfers or funding requests will appear here." : activityFilter === "sent" ? "Confirmed transfers you send will appear here with recipient, amount, date and status." : "Confirmed incoming transfers will appear here with sender, amount and status."}</small></span></div>}
            </div>
          </section> : null}
          {activeSection === "notifications" ? <section className="panel activity-panel" id="notifications"><div className="mini-panel-heading"><span className="panel-kicker">NOTIFICATIONS</span></div><div className="activity-empty"><Bell size={17} /><span><b>No new notifications</b><small>Account alerts and important updates will appear here.</small></span></div></section> : null}

          <footer className="app-footer"><span>© {new Date().getFullYear()} MYRAVEN</span><span>Money moves. Intelligence connects.</span><span>TEST MODE · SOLANA DEVNET ONLY</span></footer>
        </div>
      </section>

      {menuOpen ? <button className="mobile-scrim" onClick={() => setMenuOpen(false)} aria-label="Close navigation" /> : null}
      {approvalOpen && bestQuote ? <div className="modal-backdrop" role="presentation" onClick={() => setApprovalOpen(false)}><section className="approval-modal" role="dialog" aria-modal="true" aria-labelledby="approval-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setApprovalOpen(false)} aria-label="Close"><X size={18} /></button><span className="panel-kicker">PAYMENT REVIEW · SIMULATION</span><h2 id="approval-title">Review before you approve</h2><p>This is a preview only. No provider has been contacted and no funds can move.</p><div className="review-rows"><span>Recipient <b>{recipientProfile?.displayName ?? (recipientBankName || (recipientType === "solana" ? "External Solana wallet" : "Not verified"))}</b></span><span>Recipient check <b>{recipientProfile ? "MYRAVEN profile matched" : recipientBankName ? "Bank account name matched · test" : recipientLookupStatus || "Not checked"}</b></span><span>Identifier <b>{recipientType === "local-bank" ? `${recipientCountry} · ${recipientBankOptions.find((bank) => bank.code === recipientBank)?.name || "Bank not selected"} · ••••${recipientBankAccount.slice(-4)}` : recipientReference || "Not provided"}</b></span><span>You send <b>{money(Number(amount), sourceCurrency)}</b></span><span>Route <b>{bestQuote.label}</b></span><span>Estimated fee <b>{money(bestQuote.estimatedFee, sourceCurrency)}</b></span><span>Recipient receives <b>{money(bestQuote.recipientAmount, destinationCurrency)}</b></span></div>{approved ? <div className="approval-result"><Check size={16} /> Demo review approved locally. No transfer was submitted or recorded in Activity.</div> : <button className="primary-action" onClick={confirmDemoPayment}>Confirm demo approval <Check size={16} /></button>}<button className="cancel-review" onClick={() => setApprovalOpen(false)}>Go back</button></section></div> : null}
    </main>
  );
}

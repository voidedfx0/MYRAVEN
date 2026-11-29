"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Flame, LoaderCircle, MessageCircle, RotateCcw, Send, ShieldCheck, X } from "lucide-react";

type ChatMessage = { role: "user" | "assistant"; content: string };

const starterPrompts = [
  "Show me how to get started",
  "How does Swap work?",
  "Which services are available?",
];

export default function FirecrawlAssistant() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: "Hi! I’m your MYRAVEN Guide. I can walk you through the platform, explain features and show you where to go. What would you like to do?" },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 80);
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    }
  }, [open, messages, busy]);

  async function sendMessage(text = input) {
    const content = text.trim();
    if (!content || busy) return;
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const response = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-12) }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "I couldn’t answer just now. Please try again.");
      setMessages((current) => [...current, { role: "assistant", content: payload.reply }]);
    } catch (error) {
      setMessages((current) => [...current, { role: "assistant", content: error instanceof Error ? error.message : "Something went wrong. Please try again." }]);
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage();
  }

  return (
    <div className="mrv-guide-float">
      {open ? (
        <section className="mrv-guide-panel" role="dialog" aria-label="MYRAVEN Guide" aria-modal="false">
          <header className="mrv-guide-head">
            <span className="mrv-guide-avatar"><Flame size={17} /></span>
            <span className="mrv-guide-title"><b>MYRAVEN Guide</b><small>Platform help · AI assistant</small></span>
            <button className="mrv-guide-reset" type="button" onClick={() => setMessages([{ role: "assistant", content: "Hi again! What can I help you do on MYRAVEN?" }])} aria-label="Start a new chat" title="New chat"><RotateCcw size={15} /></button>
            <button className="mrv-guide-close" type="button" onClick={() => setOpen(false)} aria-label="Close assistant"><X size={17} /></button>
          </header>
          <div className="mrv-guide-context"><ShieldCheck size={13} /> I explain MYRAVEN’s features and guide you around the site. I can’t move funds or verify payments from chat.</div>
          <div className="mrv-guide-messages" ref={scrollRef} aria-live="polite">
            {messages.map((message, index) => (
              <div className={message.role === "user" ? "mrv-guide-message user" : "mrv-guide-message assistant"} key={index}>
                {message.role === "assistant" ? <span className="mrv-guide-mini-avatar"><Flame size={12} /></span> : null}
                <p>{message.content}</p>
              </div>
            ))}
            {busy ? <div className="mrv-guide-typing"><LoaderCircle size={13} className="mrv-guide-spin" /> MYRAVEN is thinking…</div> : null}
            {messages.length === 1 ? <div className="mrv-guide-prompts">{starterPrompts.map((prompt) => <button type="button" key={prompt} onClick={() => void sendMessage(prompt)}>{prompt}<ArrowUpRight size={12} /></button>)}</div> : null}
          </div>
          <form className="mrv-guide-compose" onSubmit={submit}>
            <input ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask how to do something…" maxLength={1200} aria-label="Message MYRAVEN Guide" />
            <button type="submit" disabled={!input.trim() || busy} aria-label="Send message"><Send size={16} /></button>
          </form>
          <div className="mrv-guide-foot"><span>Answers are guidance, not financial advice.</span><Link href="/intelligence" onClick={() => setOpen(false)}>Intelligence Centre <ArrowUpRight size={11} /></Link></div>
        </section>
      ) : null}
      <button className="mrv-guide-launch" type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={open ? "Close MYRAVEN Guide" : "Open MYRAVEN Guide"} title="Ask MYRAVEN">
        {open ? <X size={19} /> : <><Flame size={19} /><span className="mrv-guide-launch-dot" /></>}
      </button>
      <style jsx>{`
        .mrv-guide-float{position:fixed;right:20px;bottom:78px;z-index:1400;font-family:inherit}
        .mrv-guide-launch{position:relative;display:grid;place-items:center;width:46px;height:46px;border:1px solid rgba(167,139,250,.42);border-radius:50%;background:linear-gradient(145deg,#21183c,#101d2a);color:#d8caff;box-shadow:0 9px 28px rgba(0,0,0,.42),0 0 18px rgba(139,92,246,.15);cursor:pointer;transition:transform .18s,border-color .18s}
        .mrv-guide-launch:hover{transform:translateY(-2px);border-color:rgba(103,232,249,.6)}.mrv-guide-launch-dot{position:absolute;right:3px;top:3px;width:7px;height:7px;border:1px solid #10131c;border-radius:50%;background:#7de3d0}
        .mrv-guide-panel{position:absolute;right:0;bottom:58px;display:flex;flex-direction:column;width:min(390px,calc(100vw - 28px));height:min(570px,calc(100dvh - 150px));min-height:390px;overflow:hidden;border:1px solid rgba(167,139,250,.25);border-radius:18px;background:linear-gradient(155deg,#171827,#0c111a 70%);box-shadow:0 24px 75px rgba(0,0,0,.55);color:#f5f3ff}
        .mrv-guide-head{display:flex;align-items:center;gap:10px;padding:14px 15px;border-bottom:1px solid rgba(255,255,255,.07)}.mrv-guide-avatar{display:grid;place-items:center;width:35px;height:35px;border-radius:11px;background:rgba(139,92,246,.18);color:#c4b5fd}.mrv-guide-title{display:grid;gap:3px;flex:1}.mrv-guide-title b{font-size:12px}.mrv-guide-title small{font-size:9px;color:#858da0}.mrv-guide-reset,.mrv-guide-close{display:grid;place-items:center;width:29px;height:29px;border:0;border-radius:8px;background:transparent;color:#9299aa;cursor:pointer}.mrv-guide-reset:hover,.mrv-guide-close:hover{background:rgba(255,255,255,.07);color:white}
        .mrv-guide-context{display:flex;align-items:flex-start;gap:7px;margin:11px 13px 0;padding:9px 10px;border:1px solid rgba(84,217,239,.1);border-radius:9px;background:rgba(84,217,239,.045);color:#9ba8b9;font-size:9px;line-height:1.5}.mrv-guide-context svg{flex:none;color:#7bd9e9}
        .mrv-guide-messages{display:flex;flex:1;flex-direction:column;gap:12px;overflow:auto;padding:15px 13px;scroll-behavior:smooth}.mrv-guide-message{display:flex;align-items:flex-start;gap:7px;max-width:94%}.mrv-guide-message p{margin:0;padding:10px 12px;border:1px solid rgba(255,255,255,.075);border-radius:4px 13px 13px 13px;background:rgba(255,255,255,.045);color:#d5d9e5;font-size:11px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}.mrv-guide-message.user{align-self:flex-end;justify-content:flex-end}.mrv-guide-message.user p{border-color:rgba(155,123,255,.2);border-radius:13px 4px 13px 13px;background:rgba(139,106,231,.16);color:#f0eaff}.mrv-guide-mini-avatar{display:grid;place-items:center;flex:none;width:22px;height:22px;border-radius:7px;background:rgba(139,92,246,.16);color:#c4b5fd}
        .mrv-guide-typing{display:flex;align-items:center;gap:7px;color:#8f98aa;font-size:10px}.mrv-guide-spin{animation:mrv-guide-rotate 1s linear infinite}@keyframes mrv-guide-rotate{to{transform:rotate(360deg)}}
        .mrv-guide-prompts{display:grid;gap:6px;margin-top:2px}.mrv-guide-prompts button{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 10px;border:1px solid rgba(255,255,255,.08);border-radius:9px;background:rgba(255,255,255,.025);color:#c8c1df;text-align:left;font-size:10px;cursor:pointer}.mrv-guide-prompts button:hover{border-color:rgba(167,139,250,.35);background:rgba(139,92,246,.07)}
        .mrv-guide-compose{display:flex;align-items:center;gap:8px;margin:0 12px;padding:6px 7px 6px 12px;border:1px solid rgba(255,255,255,.12);border-radius:12px;background:rgba(0,0,0,.22)}.mrv-guide-compose input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:#f5f3ff;font-size:11px;padding:8px 0}.mrv-guide-compose input::placeholder{color:#6f788b}.mrv-guide-compose button{display:grid;place-items:center;width:34px;height:34px;border:0;border-radius:9px;background:linear-gradient(110deg,#b5a1ff,#7bd9e9);color:#10131b;cursor:pointer}.mrv-guide-compose button:disabled{opacity:.38;cursor:not-allowed}
        .mrv-guide-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px 12px;color:#687286;font-size:8px}.mrv-guide-foot a{display:flex;align-items:center;gap:3px;color:#b9a7f8}
        @media(max-width:560px){.mrv-guide-float{right:13px;bottom:72px}.mrv-guide-launch{width:43px;height:43px}.mrv-guide-panel{right:-1px;bottom:54px;width:min(390px,calc(100vw - 24px));height:min(590px,calc(100dvh - 130px));min-height:360px}}
        @media(prefers-reduced-motion:reduce){.mrv-guide-launch{transition:none}.mrv-guide-spin{animation:none}}
      `}</style>
    </div>
  );
}

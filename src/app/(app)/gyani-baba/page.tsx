"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Icon } from "@/components/icons";
import { Button, Card, Select, Alert, cx } from "@/components/ui";
import { SUBJECTS_BY_CLASS, LEARNING_MODES, PREFERRED_LANGUAGES, APP_EMAIL } from "@/lib/constants";
import { guestId } from "@/lib/guest";
import { useDevice } from "@/lib/use-device";

interface Msg {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  "Explain Newton's laws with simple examples",
  "How do I memorise formulas faster?",
  "Explain photosynthesis step by step",
  "What is the difference between mitosis and meiosis?",
  "Give me exam tips for maths",
];

export default function GyaniBabaPage() {
  const { profile, isGuest, user } = useAuth();
  const { isPhone } = useDevice();
  const [settingsOpenMobile, setSettingsOpenMobile] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "Namaste! 🙏 I'm Gyani Baba, your study partner. Ask me any question — I'll explain it in a way that sticks. What would you like to learn today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [configMissing, setConfigMissing] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [selectedMode, setSelectedMode] = useState("easy");
  const [selectedLang, setSelectedLang] = useState("en");

  const cls = (profile?.class_level ?? Number(user?.user_metadata?.class_level)) || 0;
  const stream = (profile?.stream as string) || (user?.user_metadata?.stream as string) || "";
  const subjectPool =
    cls >= 11 && stream && SUBJECTS_BY_CLASS[stream]
      ? SUBJECTS_BY_CLASS[stream]
      : SUBJECTS_BY_CLASS.core;

  const [selectedSubject, setSelectedSubject] = useState<string>(() => subjectPool[0] ?? "");

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  const send = useCallback(
    async (text?: string) => {
      const q = (text ?? input).trim();
      if (!q || busy) return;
      setInput("");
      setError(null);
      setConfigMissing(false);

      setMessages((m) => [...m, { role: "user", content: q }]);
      setBusy(true);

      const payload = {
        messages: [...messages.filter((m) => m.content), { role: "user", content: q }],
        subject: selectedSubject,
        classLevel: cls,
        stream,
        language: selectedLang,
        mode: selectedMode,
        guestId: isGuest ? guestId() : undefined,
      };

      try {
        const res = await fetch("/api/gyani", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const contentType = res.headers.get("content-type") ?? "";
        const isEventStream = contentType.includes("text/event-stream");

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          if (res.status === 503) {
            setConfigMissing(true);
            setMessages((m) => [
              ...m,
              {
                role: "assistant",
                content:
                  "I'm not configured yet — the school hasn't added an AI key. Please contact the administrator at " +
                  APP_EMAIL +
                  " to enable me.",
              },
            ]);
            return;
          }
          setError(data.error || "Something went wrong. Try again.");
          return;
        }

        // Streaming path: read the SSE body and progressively fill the reply.
        if (isEventStream && res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let pendingText = "";

          // Reserve an empty assistant bubble that fills up as tokens arrive.
          setMessages((m) => [...m, { role: "assistant", content: "" }]);

          const appendPending = () => {
            const token = pendingText;
            pendingText = "";
            if (!token) return;
            setMessages((m) => {
              const next = [...m];
              for (let i = next.length - 1; i >= 0; i--) {
                if (next[i].role === "assistant") {
                  next[i] = { role: "assistant", content: next[i].content + token };
                  break;
                }
              }
              return next;
            });
          };

          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";
            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data:")) continue;
              const raw = trimmed.slice(5).trim();
              if (!raw || raw === "[DONE]") continue;
              let parsed: { text?: string };
              try {
                parsed = JSON.parse(raw) as { text?: string };
              } catch {
                continue;
              }
              if (typeof parsed?.text === "string" && parsed.text) {
                pendingText += parsed.text;
                appendPending();
              }
            }
          }
          return;
        }

        // Fallback: a single JSON blob (e.g. served from the response cache).
        const data = await res.json().catch(() => ({}));
        if (typeof data.text === "string") {
          setMessages((m) => [...m, { role: "assistant", content: data.text }]);
        } else if (typeof data.error === "string") {
          setError(data.error);
        }
      } catch {
        setError("Network error. Check your connection and retry.");
      } finally {
        setBusy(false);
      }
    },
    [input, busy, messages, selectedSubject, cls, stream, selectedLang, selectedMode, isGuest]
  );

  function copy(text: string) {
    navigator.clipboard?.writeText(text);
    setCopied(text);
    setTimeout(() => setCopied(null), 1500);
  }

  const clearChat = () => {
    setMessages([
      {
        role: "assistant",
        content:
          "Namaste! 🙏 I'm Gyani Baba, your study partner. Ask me any question — I'll explain it in a way that sticks. What would you like to learn today?",
      },
    ]);
    setError(null);
    setConfigMissing(false);
  };

  // Text announced to screen readers when assistant state changes
  // (new response, busy, or error).
  const latestAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const liveStatus = busy
    ? "Gyani Baba is thinking…"
    : error
      ? error
      : configMissing
        ? "The AI assistant is not enabled yet."
        : latestAssistant
          ? latestAssistant.content
          : "";

  return (
    <div className="flex min-h-0 flex-col gap-4 lg:h-[calc(100vh-7.5rem)] lg:flex-row">
      {/* Chat panel */}
      <Card className="flex h-[64dvh] min-h-[420px] flex-1 flex-col p-0 lg:h-auto lg:min-h-0">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 sm:gap-3 border-b border-line px-3.5 py-3 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <span className="relative grid h-9 w-9 sm:h-10 sm:w-10 shrink-0 place-items-center rounded-full bg-leaf-deep text-white shadow-soft">
              <Icon name="bot" size={18} />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-kraft" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-display font-semibold text-ink">Gyani Baba</p>
              <p className="truncate text-xs text-moss">Study partner · Online</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="outline" size="sm" onClick={clearChat} icon="refresh">
              New chat
            </Button>
          </div>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={cx("sv-pop flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div
                className={cx(
                  "max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-xs",
                  m.role === "user"
                    ? "bg-leaf-deep text-white rounded-br-sm"
                    : "glass text-ink rounded-bl-sm"
                )}
              >
                <p className="whitespace-pre-wrap">{m.content}</p>
                {m.role === "assistant" && (
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      onClick={() => copy(m.content)}
                      className="flex items-center gap-1 text-xs text-inksoft transition-colors hover:text-brand"
                    >
                      <Icon name={copied === m.content ? "check" : "copy"} size={13} />
                      {copied === m.content ? "Copied" : "Copy"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && (
            <div className="sv-pop flex justify-start">
              <div className="glass flex items-center gap-2.5 rounded-2xl px-4 py-3">
                <span className="flex items-center gap-1">
                  <span className="sv-typing-dot h-2 w-2 rounded-full bg-leaf-deep" />
                  <span className="sv-typing-dot h-2 w-2 rounded-full bg-leaf-deep [animation-delay:0.2s]" />
                  <span className="sv-typing-dot h-2 w-2 rounded-full bg-tea [animation-delay:0.4s]" />
                </span>
                <span className="text-sm text-moss">Gyani Baba is thinking…</span>
              </div>
            </div>
          )}
          {error && (
            <Alert tone="error">
              <span>{error}</span>
            </Alert>
          )}
          {configMissing && (
            <Alert tone="warning">
              <span>
                AI assistant isn&apos;t enabled yet. Contact {APP_EMAIL} to set it up.
              </span>
            </Alert>
          )}
        </div>

        {/* Live region: screen-reader announcement of assistant busy / error / new-response states */}
        <div aria-live="polite" className="sr-only">
          {liveStatus}
        </div>

        {/* Input */}
        <div className="border-t border-line p-3 sm:p-4">
          <div className="flex gap-2">
            <label htmlFor="gyani-input" className="sr-only">
              Message Gyani Baba
            </label>
            <input
              id="gyani-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Ask Gyani Baba anything…"
              className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 sm:px-4"
            />
            <Button
              variant="primary"
              onClick={() => send()}
              loading={busy}
              icon="send"
              aria-label="Send message"
            >
              <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5 sm:gap-2">
            {SUGGESTIONS.slice(0, isPhone ? 2 : 4).map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="cursor-pointer rounded-full border border-line bg-surface2/80 px-3 py-1.5 text-left text-xs font-medium text-inksoft transition-all hover:-translate-y-0.5 hover:border-brand/50 hover:text-brand dark:hover:text-brand-soft"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Sidebar (collapsible on phone, always visible on laptop) */}
      <Card className="w-full p-4 sm:p-5 lg:w-72">
        <button
          type="button"
          onClick={() => setSettingsOpenMobile((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between lg:cursor-default"
        >
          <span className="text-sm font-bold text-ink">Tutor settings</span>
          <span className="flex items-center gap-1.5 text-xs font-medium text-inksoft lg:hidden">
            <span>{selectedSubject} · {selectedMode}</span>
            <Icon name={settingsOpenMobile ? "chevronUp" : "chevronDown"} size={15} />
          </span>
        </button>

        <div className={cx("mt-4 space-y-4", settingsOpenMobile ? "block" : "hidden lg:block")}>
          <div>
            <p className="mb-1 text-xs font-medium text-inksoft">Subject</p>
            <Select value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)}>
              {subjectPool.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-inksoft">Mode</p>
            <div className="grid grid-cols-1 gap-1.5">
              {LEARNING_MODES.map((m) => (
                <button
                  key={m.value}
                  onClick={() => setSelectedMode(m.value)}
                  className={cx(
                    "flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all",
                    selectedMode === m.value
                      ? "border-brand bg-brand-faint text-brand dark:text-brand-soft shadow-xs"
                      : "border-line text-inksoft hover:border-brand/40 hover:text-ink"
                  )}
                >
                  <Icon name={m.icon} size={15} />
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1 text-xs font-medium text-inksoft">Language</p>
            <Select value={selectedLang} onChange={(e) => setSelectedLang(e.target.value)}>
              {PREFERRED_LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </Select>
          </div>

          {!isGuest && (
            <p className="rounded-lg bg-surface2 p-3 text-xs text-inksoft">
              Class {cls || "—"}
              {stream ? ` · ${stream}` : ""} · {selectedMode} mode
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}

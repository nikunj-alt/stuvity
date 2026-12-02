"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Icon } from "@/components/icons";
import { Button, Card, Select, Alert, cx } from "@/components/ui";
import { SUBJECTS_BY_CLASS, LEARNING_MODES, PREFERRED_LANGUAGES, APP_EMAIL } from "@/lib/constants";
import { guestId } from "@/lib/guest";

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

      try {
        const res = await fetch("/api/gyani", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [...messages.filter((m) => m.content), { role: "user", content: q }],
            subject: selectedSubject,
            classLevel: cls,
            stream,
            language: selectedLang,
            mode: selectedMode,
            guestId: isGuest ? guestId() : undefined,
          }),
        });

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

        if (!res.ok) {
          setError(data.error || "Something went wrong. Try again.");
          return;
        }

        setMessages((m) => [...m, { role: "assistant", content: data.text }]);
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

  return (
    <div className="flex h-[calc(100vh-7.5rem)] flex-col gap-4 lg:flex-row">
      {/* Chat panel */}
      <Card className="flex min-h-0 flex-1 flex-col p-0">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="relative grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand to-brand-strong text-white shadow-sm">
              <Icon name="bot" size={20} />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-positive ring-2 ring-surface" />
            </span>
            <div>
              <p className="font-bold text-ink">Gyani Baba</p>
              <p className="text-xs text-inksoft">AI study copilot · Online</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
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
                  "max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm",
                  m.role === "user"
                    ? "bg-gradient-to-br from-brand to-brand-strong text-white rounded-br-sm"
                    : "bg-surface2/90 text-ink border border-line rounded-bl-sm backdrop-blur-md"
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
              <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface2/90 px-4 py-3 backdrop-blur-md">
                <span className="flex items-center gap-1">
                  <span className="sv-typing-dot h-2 w-2 rounded-full bg-brand" />
                  <span className="sv-typing-dot h-2 w-2 rounded-full bg-brand [animation-delay:0.2s]" />
                  <span className="sv-typing-dot h-2 w-2 rounded-full bg-positive [animation-delay:0.4s]" />
                </span>
                <span className="text-sm text-inksoft">Gyani Baba is thinking…</span>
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

        {/* Input */}
        <div className="border-t border-line p-4">
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Ask Gyani Baba anything…"
              className="flex-1 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
            <Button variant="primary" onClick={() => send()} loading={busy} icon="send">
              Send
            </Button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {SUGGESTIONS.slice(0, 4).map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="cursor-pointer rounded-full border border-line bg-surface2/80 px-3 py-1.5 text-xs font-medium text-inksoft transition-all hover:-translate-y-0.5 hover:border-brand/50 hover:text-brand dark:hover:text-brand-soft"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Sidebar */}
      <Card className="w-full p-5 lg:w-72">
        <h2 className="text-sm font-bold text-ink">Tutor settings</h2>

        <div className="mt-4 space-y-4">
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

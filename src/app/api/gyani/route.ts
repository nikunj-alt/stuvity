import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  GEMINI_API_KEY,
  GEMINI_MODEL,
  GEMINI_BASE_URL,
  MAX_REQUEST_CHARS,
  MAX_MESSAGES,
  RATE_LIMIT_MAX,
} from "@/lib/gemini/config";
import { appendUsage, getRateLimitInfo } from "@/lib/gemini/usage";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (body.messages.length > MAX_MESSAGES) {
    return NextResponse.json({ error: "Too many messages" }, { status: 400 });
  }
  if (body.messages.some((m: { content?: string }) => typeof m.content !== "string")) {
    return NextResponse.json({ error: "Invalid message content" }, { status: 400 });
  }
  const totalChars = body.messages.reduce(
    (acc: number, m: { content: string }) => acc + m.content.length,
    0
  );
  if (totalChars > MAX_REQUEST_CHARS) {
    return NextResponse.json({ error: "Message too long" }, { status: 400 });
  }

  const supabase = await createClient();
  let userId: string | null = null;

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  }

  const isGuestRequest = !userId && typeof body.guestId === "string" && body.guestId.trim().length > 0;
  if (!userId && !isGuestRequest) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  // Rate limiting (for authenticated users with database configured)
  if (userId && supabase) {
    const info = await getRateLimitInfo(userId);
    if (info.count >= RATE_LIMIT_MAX) {
      const waitSeconds = Math.max(1, Math.ceil((info.resetAt - Date.now()) / 1000));
      return NextResponse.json(
        { error: `Rate limit reached. Try again in ${waitSeconds}s.` },
        { status: 429 }
      );
    }
  }

  const apiKey = process.env.GEMINI_API_KEY || GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "AI not configured. Ask the administrator to set GEMINI_API_KEY." },
      { status: 503 }
    );
  }

  const { subject, classLevel, stream, language, mode } = body;

  const systemPrompt = `You are Gyani Baba, a warm, encouraging AI tutor for StuVity. You help Indian students in classes 8-12. Talk in ${language === "hi" ? "Hindi (with some English)" : "English"}. Be friendly, structured, and use simple language. Adapt difficulty to class ${classLevel || "8-12"}${stream ? ` (${stream})` : ""}. Subject: ${subject || "general"}. Mode: ${mode || "easy"}. Format answers with short sections and bullet points when useful. Don't claim to be human, and never ask for personal details.`;

  const url = `${GEMINI_BASE_URL}/v1beta/models/${GEMINI_MODEL}:generateContent`;

  try {
    const geminiRes = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
        "User-Agent": "aistudio-build",
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: body.messages.map((m: { role: string; content: string }) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
      }),
    });

    if (!geminiRes.ok) {
      return NextResponse.json(
        { error: `AI service error (${geminiRes.status})` },
        { status: 502 }
      );
    }

    const data = await geminiRes.json();
    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text || "")
        .join("") || "";

    if (!text) {
      return NextResponse.json({ error: "Empty AI response" }, { status: 502 });
    }

    if (userId) {
      await appendUsage(userId, body.messages.length, text.length, {
        model: GEMINI_MODEL,
        mode: body.mode,
        subject: body.subject,
      });
    }

    return NextResponse.json({ text });
  } catch (e) {
    console.error("Gemini error:", e);
    return NextResponse.json({ error: "AI request failed" }, { status: 500 });
  }
}

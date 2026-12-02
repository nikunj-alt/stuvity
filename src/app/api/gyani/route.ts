import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  GEMINI_API_KEY,
  GEMINI_MODEL,
  GEMINI_BASE_URL,
  MAX_REQUEST_CHARS,
  MAX_MESSAGES,
  RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW_MS,
} from "@/lib/gemini/config";
import { appendUsage, getRateLimitInfo } from "@/lib/gemini/usage";

async function isAdmin() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("is_admin");
  return data === true;
}

export async function POST(req: Request) {
  const supabase = await createClient();

  // Auth
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  // Rate limiting
  const info = await getRateLimitInfo(user.id);
  if (info.count >= RATE_LIMIT_MAX || info.resetAt > Date.now() + 30000) {
    const waitSeconds = Math.ceil((info.resetAt - Date.now()) / 1000);
    return NextResponse.json(
      { error: `Rate limit reached. Try again in ${waitSeconds}s.` },
      { status: 429 }
    );
  }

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

  if (!GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "AI not configured. Ask the administrator to set GEMINI_API_KEY." },
      { status: 503 }
    );
  }

  const { subject, classLevel, stream, language, mode } = body;

  const systemPrompt = `You are Gyani Baba, a warm, encouraging AI tutor for StuVity. You help Indian students in classes 8-12. Talk in ${language === "hi" ? "Hindi (with some English)" : "English"}. Be friendly, structured, and use simple language. Adapt difficulty to class ${classLevel}${stream ? ` (${stream})` : ""}. Subject: ${subject || "general"}. Mode: ${mode || "easy"}. Format answers with short sections and bullet points when useful. Don't claim to be human, and never ask for personal details.`;

  const url = `${GEMINI_BASE_URL}/v1beta/models/${GEMINI_MODEL}:generateContent`;

  try {
    const geminiRes = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [
          { role: "user", parts: [{ text: systemPrompt }] },
          ...body.messages.map((m: { role: string; content: string }) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }],
          })),
        ],
        generationConfig: {
          temperature: mode === "exam" ? 0.3 : mode === "detailed" ? 0.6 : 0.8,
          maxOutputTokens: 2048,
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text().catch(() => "");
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

    await appendUsage(user.id, body.messages.length, text.length, {
      model: GEMINI_MODEL,
      mode: body.mode,
      subject: body.subject,
    });

    return NextResponse.json({ text });
  } catch (e) {
    console.error("Gemini error:", e);
    return NextResponse.json({ error: "AI request failed" }, { status: 500 });
  }
}

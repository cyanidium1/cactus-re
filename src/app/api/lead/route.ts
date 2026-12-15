import { NextResponse } from "next/server";
import { formatLeadMessage, validateLead, type LeadInput } from "@/lib/lead";

// Same bot and group as the old site; override with env on Vercel when needed.
const TOKEN = process.env.TELEGRAM_BOT_TOKEN || "7288882293:AAERlr3h2Bc_964edkBtCATi6dEhDGoXRE0";
const CHAT_ID = process.env.TELEGRAM_CHAT_ID || "-1002246310405";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 });
  }

  const input: LeadInput = {
    name: str(body.name, 120),
    phone: str(body.phone, 40),
    email: str(body.email, 160),
    message: str(body.message, 3000),
    selectedOption: body.selectedOption === "rent" ? "rent" : body.selectedOption === "buy" ? "buy" : undefined,
    pageURL: str(body.pageURL, 400)?.startsWith("http") ? str(body.pageURL, 400) : undefined,
  };

  const valid = validateLead(input);
  if (!valid.ok) return NextResponse.json({ ok: false, error: valid.field }, { status: 400 });

  const text = formatLeadMessage(input);

  // Test runs of the verification scripts never post to the real group.
  if (process.env.LEAD_DRY_RUN === "1") return NextResponse.json({ ok: true, dryRun: true, text });

  try {
    const res = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: CHAT_ID, parse_mode: "html", text }),
    });
    if (!res.ok) {
      // HTML parse errors (a "<" in the message) would lose the lead: resend as plain text.
      const retry = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: CHAT_ID, text }),
      });
      if (!retry.ok) return NextResponse.json({ ok: false, error: "telegram" }, { status: 502 });
    }
  } catch {
    return NextResponse.json({ ok: false, error: "telegram" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}

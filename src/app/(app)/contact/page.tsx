"use client";

import { Card } from "@/components/ui";
import { Icon } from "@/components/icons";
import { APP_EMAIL, TELEGRAM_URL, TELEGRAM_HANDLE } from "@/lib/constants";

const CHANNELS = [
  {
    label: "Email us",
    value: APP_EMAIL,
    href: `mailto:${APP_EMAIL}`,
    icon: "mail",
  },
  {
    label: "Telegram community",
    value: TELEGRAM_HANDLE,
    href: TELEGRAM_URL,
    icon: "telegram",
  },
] as const;

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Contact</h1>
        <p className="mt-1 text-sm text-inksoft">
          We&apos;d love to hear from you. Reach out through any channel.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {CHANNELS.map((c) => (
          <a key={c.label} href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
            <Card className="flex items-center gap-4 p-5 transition-colors hover:border-brand">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-faint text-brand">
                <Icon name={c.icon} size={20} />
              </span>
              <div>
                <p className="font-semibold text-ink">{c.label}</p>
                <p className="text-sm text-inksoft">{c.value}</p>
              </div>
            </Card>
          </a>
        ))}
      </div>

      <Card className="p-6">
        <h2 className="font-bold text-ink">Get in touch</h2>
        <p className="mt-2 text-sm text-inksoft">
          For support requests, please use the{" "}
          <a href="/support" className="font-medium text-brand hover:underline">
            Support
          </a>{" "}
          form so we can track your issue. For everything else, email us directly.
        </p>
        <p className="mt-3 text-sm text-inksoft">
          We typically reply within 1–2 business days.
        </p>
      </Card>
    </div>
  );
}

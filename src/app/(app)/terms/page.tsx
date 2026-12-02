import { Card } from "@/components/ui";
import { APP_EMAIL, TELEGRAM_URL } from "@/lib/constants";

export const metadata = { title: "Terms of Service — StuVity" };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Terms of Service</h1>
        <p className="mt-1 text-sm text-inksoft">Last updated: 2 December 2026</p>
      </div>

      <Card className="p-6 space-y-5 text-sm leading-relaxed text-inksoft">
        <Section title="1. Acceptance">
          <p>
            By using StuVity, you agree to these terms. If you do not agree, please do not use the
            service.
          </p>
        </Section>

        <Section title="2. Eligibility">
          <p>
            You must be at least 13 years old. Students under 18 should use the app with a parent or
            guardian&apos;s permission.
          </p>
        </Section>

        <Section title="3. Account">
          <ul className="list-disc pl-5 space-y-1">
            <li>Keep your login credentials secure.</li>
            <li>You are responsible for activity under your account.</li>
            <li>Provide accurate information when you register.</li>
          </ul>
        </Section>

        <Section title="4. Acceptable use">
          <p>You agree not to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Use the service for any unlawful purpose.</li>
            <li>Attempt to access other users&apos; data or admin functions.</li>
            <li>Abuse or spam the AI tutor or support system.</li>
            <li>Reverse-engineer, scrape, or disrupt the service.</li>
          </ul>
        </Section>

        <Section title="5. AI tutor (Gyani Baba)">
          <p>
            Gyani Baba is a generative AI tool. It can make mistakes. Always verify important
            information with your teacher or textbooks. Do not rely on it for exam-critical or
            personal decisions.
          </p>
        </Section>

        <Section title="6. Subscriptions">
          <p>
            The current school demo simulates billing — no real payments are taken. Pro features are
            granted for demonstration. A future public launch may add real payments under new terms.
          </p>
        </Section>

        <Section title="7. Content">
          <p>
            Study materials in Padhaku Corner are provided for educational use. Respect copyright:
            do not redistribute materials beyond personal study.
          </p>
        </Section>

        <Section title="8. Third-party links">
          <p>
            Chillama links to external sites (movies, anime). We are not responsible for their
            content. Use them at your own discretion and leave the zone to study.
          </p>
        </Section>

        <Section title="9. Service availability">
          <p>
            We work to keep StuVity available but do not guarantee uninterrupted service. We may
            update or remove features over time.
          </p>
        </Section>

        <Section title="10. Changes & contact">
          <p>
            We may update these terms. Continued use means you accept the changes. Questions? Email{" "}
            <a href={`mailto:${APP_EMAIL}`} className="font-medium text-brand hover:underline">
              {APP_EMAIL}
            </a>{" "}
            or join us on{" "}
            <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" className="font-medium text-brand hover:underline">
              Telegram
            </a>
            .
          </p>
        </Section>
      </Card>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}

import { Card } from "@/components/ui";

// Role-based contact for privacy / grievance redressal (not a personal Gmail).
const DPO_EMAIL = "dpo@stuvity.com";

export const metadata = { title: "Privacy Policy — StuVity" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Privacy Policy</h1>
        <p className="mt-1 text-sm text-inksoft">Last updated: 2 December 2026</p>
      </div>

      <Card className="p-6 space-y-5 text-sm leading-relaxed text-inksoft">
        <Section title="1. Introduction">
          <p>
            StuVity (&quot;we&quot;, &quot;us&quot;) respects your privacy. This policy explains what we collect,
            why we collect it, and the choices you have.
          </p>
          <p className="mt-2">
            This notice is available in English and Hindi. यह सूचना अंग्रेज़ी और हिन्दी दोनों भाषाओं में उपलब्ध है।
          </p>
        </Section>

        <Section title="2. Information we collect">
          <p>We collect information you give us directly:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Account details — name, email, password (hashed), class, stream, language.</li>
            <li>Study preferences — daily study time, subjects, goals.</li>
            <li>Activity — saved sessions, timetables, progress, resources downloaded.</li>
            <li>Support messages you send us via the support form.</li>
            <li>
              AI usage — records of Gemini tutoring messages, keyed to your account and stored with the
              learning mode and subject you used, are kept for fair-use monitoring. This data is personal
              and pseudonymized, not anonymized.
            </li>
          </ul>
        </Section>

        <Section title="3. How we use information">
          <ul className="list-disc pl-5 space-y-1">
            <li>To run your account and personalize the app.</li>
            <li>To generate your timetable and track study progress.</li>
            <li>To power the Gyani Baba tutor (requests are sent to Google Gemini).</li>
            <li>To respond to support requests.</li>
            <li>To prevent abuse and keep the service fair.</li>
          </ul>
        </Section>

        <Section title="4. What we don't do">
          <ul className="list-disc pl-5 space-y-1">
            <li>We never sell your personal data.</li>
            <li>We never show ads or share your data with advertisers.</li>
            <li>We never store your password in plaintext — it is hashed.</li>
          </ul>
        </Section>

        <Section title="5. Third parties">
          <p>
            We use <strong>Supabase</strong> for authentication, database and file storage, and{" "}
            <strong>Google Gemini</strong> for AI tutoring. Your chat messages are sent to Gemini
            to produce answers. We do not control these services&apos; separate policies.
          </p>
        </Section>

        <Section title="6. Data retention">
          <p>
            We keep your data while your account is active, and delete it when you delete your
            account. You can request deletion at any time (see Contact below).
          </p>
        </Section>

        <Section title="7. Your rights">
          <p>
            You may access, correct, or delete your personal information. To do so, contact us at{" "}
            <a href={`mailto:${DPO_EMAIL}`} className="font-medium text-brand hover:underline">
              {DPO_EMAIL}
            </a>
            .
          </p>
        </Section>

        <Section title="8. Children's Data">
          <p>
            StuVity is a study platform for students, including minors. We take children&apos;s privacy seriously.
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Who it applies to:</strong> users under 18 years of age (the platform is designed for
              classes 8–12, generally ages 13–18).
            </li>
            <li>
              <strong>Parental rights:</strong> parents or guardians may request access to, correction of, or
              deletion of a child&apos;s personal data at any time.
            </li>
            <li>
              <strong>Consent:</strong> for children below the age of consent, we require verifiable consent
              from a parent or guardian before processing personal data.
            </li>
            <li>
              <strong>Withdrawal:</strong> a parent or guardian may withdraw consent at any time. Withdrawal may
              limit certain features (for example, the AI tutor) and may result in deletion of the child&apos;s data.
            </li>
          </ul>
        </Section>

        <Section title="9. Data Protection Officer / Grievance Officer">
          <p>
            For any privacy concern, grievance, or request (including parental requests under Section 8), please
            contact our Data Protection Officer / Grievance Officer at{" "}
            <a href={`mailto:${DPO_EMAIL}`} className="font-medium text-brand hover:underline">
              {DPO_EMAIL}
            </a>
            . We acknowledge requests within 48 hours and aim to resolve them within 30 days.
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

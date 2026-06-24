import { APP_NAME } from "@/lib/constants";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

const sections = [
  {
    title: "AI Generated Responses",
    body: "The responses provided by this application are generated using Artificial Intelligence technology."
  },
  {
    title: "Accuracy Disclaimer",
    body: "AI responses may contain mistakes, incomplete information, or inaccurate results."
  },
  {
    title: "Verification Requirement",
    body: "Users must verify important information before making decisions."
  },
  {
    title: "No Professional Advice",
    body: "This application does not replace professional advice from doctors, lawyers, financial advisors, or other experts."
  },
  {
    title: "User Responsibility",
    body: "Users are responsible for decisions taken based on AI responses."
  },
  {
    title: "Privacy",
    body: "Users should avoid entering confidential or sensitive personal information."
  },
  {
    title: "Service Availability",
    body: "The application may change, update, or temporarily stop services."
  },
  {
    title: "Acceptance",
    body: "By using this application users agree to these terms and conditions."
  }
];

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-paper px-4 py-6 text-slate-950 dark:bg-ink dark:text-white">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-100 dark:border-white/10 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
        >
          <ArrowLeft size={17} />
          Back
        </Link>

        <section className="rounded-[1.35rem] border border-slate-200 bg-white p-6 shadow-soft dark:border-white/10 dark:bg-white/10 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-700 dark:text-brand-100">{APP_NAME}</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">Terms and Conditions</h1>
          <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Please review these terms before using the application. They explain the limits of AI-generated content and your responsibilities as a user.
          </p>

          <div className="mt-8 space-y-6">
            {sections.map((section) => (
              <article key={section.title} className="border-t border-slate-200 pt-5 dark:border-white/10">
                <h2 className="text-lg font-semibold text-slate-950 dark:text-white">{section.title}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{section.body}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

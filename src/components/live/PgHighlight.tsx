import { ChevronDown, FileDown, IndianRupee } from "lucide-react";
import { PdfPopupLink } from "./PdfPopup";
import type { PgHighlightData } from "./types";

/** Button that opens the admissions PDF popup (view + download). */
function PdfButton({ pdf, className = "" }: { pdf: PgHighlightData["pdf"]; className?: string }) {
  return (
    <PdfPopupLink
      driveId={pdf.driveId}
      title={pdf.title}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--hl)] px-4 py-2.5 text-sm font-semibold leading-snug text-brand-ink transition-colors hover:bg-[var(--hl-deep)] ${className}`}
    >
      <FileDown aria-hidden="true" className="h-5 w-5 shrink-0" />
      <span>{pdf.label}</span>
    </PdfPopupLink>
  );
}

/** Admissions + stipend row above the postgraduate programme cards (Ramapuram M.Tech.); same look as the Undergraduate Eligibility row. */
export function PgHighlightCard({ data }: { data: PgHighlightData }) {
  return (
    <details id="mtech-admissions" className="group mb-4 scroll-mt-28 overflow-hidden rounded-2xl border border-brand/15 bg-brand-soft/50">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand">
          <IndianRupee aria-hidden="true" className="h-4 w-4" />
        </span>
        <span className="flex-1">
          <span className="block text-sm font-semibold uppercase text-ink">{data.heading}</span>
          <span className="block text-xs text-muted">{data.summary}</span>
        </span>
        <ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 text-brand transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-brand/10 bg-white px-5 py-5 text-sm leading-relaxed text-muted">
        <p className="font-semibold text-ink">{data.stipendLabel}</p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {data.stipends.map((s) => (
            <li key={s.amount} className="rounded-xl border border-line px-4 py-3">
              <p className="font-display text-xl font-semibold tabular-nums text-brand">{s.amount}</p>
              <p className="font-semibold text-ink">{s.label}</p>
              <p className="mt-0.5">{s.text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs leading-relaxed">{data.note}</p>
        <PdfButton pdf={data.pdf} className="mt-4 w-full sm:w-auto" />
      </div>
    </details>
  );
}

/** Postgraduate eligibility block in the Eligibility section, with the PDF link. */
export function PgEligibilityCard({ data }: { data: PgHighlightData }) {
  return (
    <article className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-surface-alt/60 p-5 lg:col-span-3 lg:flex-row lg:items-center lg:gap-8">
      <div className="flex-1">
        <h3 className="font-display text-lg text-brand">{data.eligibility.heading}</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink/85">{data.eligibility.text}</p>
      </div>
      <PdfButton pdf={data.pdf} className="lg:max-w-xs lg:shrink-0" />
    </article>
  );
}

/** One-line link in the homepage banner. */
export function PgHeroLink({ data }: { data: PgHighlightData }) {
  return (
    <PdfPopupLink
      driveId={data.pdf.driveId}
      title={data.pdf.title}
      className="inline-flex min-h-11 items-center gap-2.5 rounded-xl border border-brand/25 bg-white px-3.5 py-2 text-sm leading-snug text-ink transition-colors hover:border-brand"
    >
      <FileDown aria-hidden="true" className="h-5 w-5 shrink-0 text-brand" />
      <span>
        <span className="font-semibold text-brand underline underline-offset-4">{data.hero.title}</span> <span className="whitespace-nowrap">{data.hero.text}</span>
      </span>
    </PdfPopupLink>
  );
}

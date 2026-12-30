"use client";

import { ArrowDown, ChevronDown, FileDown, FileText, GraduationCap, IndianRupee } from "lucide-react";
import { KeepYears, Rupee } from "./parts";
import { PdfPopupLink } from "./PdfPopup";
import type { PgHighlightData } from "./types";

export const PG_ROW_ID = "mtech-admissions";
/** fired by the banner link, handled in LiveCourses */
export const PG_OPEN_EVENT = "pg-highlight:open";

/** Button that opens the admissions PDF popup (view + download). */
function PdfButton({ pdf, className = "" }: { pdf: PgHighlightData["pdf"]; className?: string }) {
  if (!pdf.driveId) return null;
  const Icon = pdf.viewOnly ? FileText : FileDown;
  return (
    <PdfPopupLink
      viewOnly={pdf.viewOnly}
      driveId={pdf.driveId}
      title={pdf.title}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--hl)] px-4 py-2.5 text-sm font-semibold leading-snug text-brand-ink transition-colors hover:bg-[var(--hl-deep)] ${className}`}
    >
      <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
      <span>{pdf.label}</span>
    </PdfPopupLink>
  );
}

/** Admissions + stipend row above the postgraduate programme cards (M.Tech. / M.E.); same look as the Undergraduate Eligibility row. */
export function PgHighlightCard({ data }: { data: PgHighlightData }) {
  return (
    <details id={PG_ROW_ID} className="group mb-4 scroll-mt-28 overflow-hidden rounded-2xl border border-brand/15 bg-brand-soft/50">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand">
          <IndianRupee aria-hidden="true" className="h-4 w-4" />
        </span>
        <span className="flex-1">
          <span className="block text-sm font-semibold uppercase text-ink"><KeepYears text={data.heading} /></span>
          <span className="block text-xs text-muted">{data.summary}</span>
        </span>
        <ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 text-brand transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-brand/10 bg-white px-5 py-5 text-sm leading-relaxed text-muted">
        <p className="font-semibold text-ink">{data.stipendLabel}</p>
        <ul className={`mt-3 grid gap-3 ${data.stipends.length > 2 ? "md:grid-cols-3" : "sm:grid-cols-2"}`}>
          {data.stipends.map((s) => (
            <li key={s.amount} className="rounded-xl border border-line px-4 py-3">
              <p className="font-display text-xl font-semibold tabular-nums text-brand"><Rupee text={s.amount} /></p>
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

/** Postgraduate eligibility block in the Eligibility section, with the PDF link (wide: button beside the text on desktop). */
export function PgEligibilityCard({ data, wide = false }: { data: PgHighlightData; wide?: boolean }) {
  return (
    <article className={`flex flex-1 flex-col gap-4 ${wide ? "lg:flex-row lg:items-center lg:gap-8" : ""} rounded-[var(--radius-card)] border border-line bg-surface-alt/60 p-5`}>
      <div>
        <h3 className="font-display text-lg text-brand">{data.eligibility.heading}</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink/85">{data.eligibility.text}</p>
      </div>
      <PdfButton pdf={data.pdf} className={wide ? "w-full lg:w-auto lg:shrink-0" : "mt-auto w-full"} />
    </article>
  );
}

/** One-line banner link: LiveCourses switches to the right faculty tab, opens the row and scrolls to it. */
export function PgHeroLink({ data }: { data: PgHighlightData }) {
  return (
    <a
      href="#offer" // the row may sit in a closed tab, so the plain link goes to the Programmes section
      onClick={(e) => {
        e.preventDefault();
        window.dispatchEvent(new Event(PG_OPEN_EVENT));
      }}
      className="group inline-flex min-h-11 items-center gap-2.5 rounded-xl border border-brand/25 bg-white px-3.5 py-2 text-sm leading-snug text-ink transition-colors hover:border-brand"
    >
      <GraduationCap aria-hidden="true" className="h-5 w-5 shrink-0 text-brand" />
      <span className="font-semibold"><KeepYears text={data.hero.title} /></span>
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-semibold text-brand underline underline-offset-4">
        {data.hero.text}
        <ArrowDown aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
      </span>
    </a>
  );
}

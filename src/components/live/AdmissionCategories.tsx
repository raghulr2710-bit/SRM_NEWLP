"use client";

import { useState } from "react";
import { ChevronDown, FileText } from "lucide-react";
import type { LiveInternational } from "./types";

/**
 * One "Documents Required" toggle; inside, a tab per applicant category (e.g. Foreign Nationals, NRI / OCI / PIO)
 * with its eligibility text and document list. The tab shows the title up to " & ", the panel shows it in full.
 */
export function AdmissionCategories({ items }: { items: NonNullable<LiveInternational["admissionCategories"]>["items"] }) {
  const [active, setActive] = useState(0);
  return (
    <details className="group overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 bg-brand-soft/60 px-5 py-3 font-display text-lg text-brand transition-colors hover:bg-brand-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
        <FileText aria-hidden="true" className="h-5 w-5 shrink-0" />
        <span className="flex-1">Documents Required</span>
        <ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="border-t border-line p-4 sm:p-5">
        <div role="tablist" aria-label="Admission categories" className="grid grid-cols-2 gap-1 rounded-xl bg-surface-alt p-1 sm:inline-grid">
          {items.map((c, i) => {
            const on = i === active;
            return (
              <button
                key={c.title}
                id={`docs-tab-${i}`}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls={`docs-panel-${i}`}
                onClick={() => setActive(i)}
                className={`min-h-11 rounded-lg px-3 py-2 text-sm font-semibold leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-brand sm:px-6 ${on ? "bg-brand text-white" : "text-ink hover:bg-white"}`}
              >
                {c.title.split(" & ")[0]}
              </button>
            );
          })}
        </div>
        {items.map((c, i) => (
          <div key={c.title} id={`docs-panel-${i}`} role="tabpanel" aria-labelledby={`docs-tab-${i}`} hidden={i !== active} className="pt-5">
            <h3 className="font-semibold leading-snug text-brand">{c.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/85">{c.text}</p>
            <ul className="mt-4 gap-x-8 border-t border-line pt-4 text-sm leading-relaxed text-ink/85 md:columns-2">
              {c.documents.map((t) => (
                <li key={t} className="flex break-inside-avoid gap-2.5 pb-2.5">
                  <span aria-hidden="true" className="mt-[0.5rem] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--hl-deep)]" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}

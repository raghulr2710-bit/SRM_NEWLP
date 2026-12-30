import { ChevronDown, FileText, Globe2, IdCard, Users, type LucideIcon } from "lucide-react";
import type { LiveInternational } from "./types";

const ICONS: LucideIcon[] = [Globe2, Users, IdCard];

/**
 * Eligibility by applicant category (e.g. Foreign Nationals, NRI / OCI / PIO); the document list opens from a toggle row.
 * Desktop: the cards share their rows (subgrid), so headers, texts and toggles line up. Each card ends with its own
 * toggle panel, so opening one does not leave empty space in the others.
 */
export function AdmissionCategories({ items }: { items: NonNullable<LiveInternational["admissionCategories"]>["items"] }) {
  return (
    <ul className={`grid gap-5 ${items.length === 2 ? "lg:grid-cols-2" : "lg:grid-cols-3"} lg:grid-rows-[auto_auto_auto] lg:gap-y-0`}>
      {items.map((c, i) => {
        const Icon = ICONS[i % ICONS.length];
        return (
          <li key={c.title} className="grid min-w-0 lg:row-span-3 lg:grid-rows-subgrid">
            <div className="flex items-center gap-3.5 rounded-t-2xl bg-brand px-5 py-4 text-white">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--hl)] text-brand-ink">
                <Icon aria-hidden="true" className="h-5 w-5" />
              </span>
              <h3 className="font-display text-lg font-semibold leading-snug">{c.title}</h3>
            </div>
            <p className="border-x border-line bg-white p-5 text-sm leading-relaxed text-ink/85">{c.text}</p>
            <details className="group self-start overflow-hidden rounded-b-2xl border border-line bg-white">
              <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2.5 bg-brand-soft/60 px-5 py-3 text-sm font-bold text-brand transition-colors hover:bg-brand-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
                <FileText aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span className="flex-1">Documents Required</span>
                <ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <ul className="space-y-2.5 border-t border-line p-5 text-sm leading-relaxed text-ink/85">
                {c.documents.map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <span aria-hidden="true" className="mt-[0.5rem] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--hl-deep)]" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        );
      })}
    </ul>
  );
}

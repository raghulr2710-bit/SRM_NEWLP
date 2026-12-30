import { FileText, Globe2, IdCard, Users, type LucideIcon } from "lucide-react";
import type { LiveInternational } from "./types";

const ICONS: LucideIcon[] = [Globe2, Users, IdCard];

/** Eligibility by applicant category (Foreign Nationals / NRI / OCI), each with its document list. */
export function AdmissionCategories({ items }: { items: NonNullable<LiveInternational["admissionCategories"]>["items"] }) {
  return (
    <ul className="grid gap-5 lg:grid-cols-3">
      {items.map((c, i) => {
        const Icon = ICONS[i % ICONS.length];
        return (
          <li key={c.title} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
            <div className="flex items-center gap-3.5 bg-brand px-5 py-4 text-white lg:min-h-[6.5rem]">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--hl)] text-brand-ink">
                <Icon aria-hidden="true" className="h-5 w-5" />
              </span>
              <h3 className="font-display text-lg font-semibold leading-snug">{c.title}</h3>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <p className="text-sm leading-relaxed text-ink/85">{c.text}</p>
              <h4 className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-sm font-bold text-brand">
                <FileText aria-hidden="true" className="h-4 w-4" /> Documents Required
              </h4>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-ink/85">
                {c.documents.map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <span aria-hidden="true" className="mt-[0.5rem] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--hl-deep)]" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

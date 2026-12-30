import Image from "next/image";
import { ArrowLeftRight, GraduationCap, Handshake, Plane, type LucideIcon } from "lucide-react";
import type { LiveInternational } from "./types";
import { PARTNERSHIPS_ID } from "./feeTabs";

const ICONS: LucideIcon[] = [Plane, ArrowLeftRight, GraduationCap];

/** Global Partnerships band inside the international intro (above "Why choose …"): optional partner map + study-abroad routes. */
export function GlobalPartnerships({ data }: { data: NonNullable<LiveInternational["partnerships"]> }) {
  return (
    <div id={PARTNERSHIPS_ID} className="relative scroll-mt-16 overflow-hidden border-t border-white/10 py-10 lg:py-14">
      {data.mapBg && (
        <Image src={data.mapBg.src} alt="" aria-hidden="true" width={data.mapBg.width} height={data.mapBg.height} sizes="(min-width:1024px) 100vw, 900px" className="pointer-events-none absolute left-1/2 top-4 w-[56rem] max-w-none -translate-x-1/2 opacity-20 lg:top-1/2 lg:w-full lg:-translate-y-1/2" />
      )}
      <div className="container-x relative">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <h2 className="font-display text-[1.75rem] leading-tight text-white sm:text-4xl">{data.heading}</h2>
          {data.badge && (
            <p className="inline-flex items-center gap-2 rounded-full bg-[var(--hl)] px-3.5 py-1.5 text-sm font-bold text-brand-ink">
              <Handshake aria-hidden="true" className="h-4 w-4" /> {data.badge}
            </p>
          )}
        </div>

        {/* phones: the map keeps a readable size and scrolls sideways */}
        {data.map && (
          <>
            <div className="mt-6 overflow-x-auto rounded-2xl bg-white p-3 sm:p-5" tabIndex={0} role="group" aria-label="Partner universities map">
              <Image src={data.map.src} alt={data.map.alt} width={data.map.width} height={data.map.height} sizes="(min-width:1440px) 1320px, (min-width:768px) 95vw, 720px" className="h-auto w-full min-w-[44rem] md:min-w-0" />
            </div>
            <p className="mt-2 text-xs text-white/70 md:hidden">Swipe the map sideways to see all partner universities.</p>
          </>
        )}

        <h3 className={`${data.map ? "mt-8 lg:mt-10" : "mt-5"} font-display text-xl leading-snug text-[var(--hl)] sm:text-2xl`}>{data.programmesHeading}</h3>
        <ul className="mt-5 grid gap-4 lg:grid-cols-3">
          {data.programmes.map((p, i) => {
            const Icon = ICONS[i % ICONS.length];
            return (
              <li key={p.title} className="rounded-2xl bg-white p-5 text-ink sm:p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <h4 className="font-display text-lg leading-snug text-brand">{p.title}</h4>
                </div>
                {p.durations && (
                  <div className="mt-4">
                    <p className="text-sm font-semibold text-ink">{p.durations.label}</p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {p.durations.items.map((d) => (
                        <li key={d} className="rounded-full bg-[var(--hl-soft)] px-2.5 py-1 text-xs font-bold tabular-nums text-[var(--hl-ink)] ring-1 ring-[var(--hl)]/50">{d}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-ink/85">
                  {p.points.map((t) => (
                    <li key={t} className="flex gap-2.5">
                      <span aria-hidden="true" className="mt-[0.5rem] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--hl-deep)]" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

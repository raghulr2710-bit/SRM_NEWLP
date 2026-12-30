"use client";

/**
 * International admissions + fee structure (Ramapuram).
 * One section: client intro (who it is for, why choose) and a four-tab fee panel
 * (Domestic / International / Hostel & Mess / Scholarships & Concessions).
 * The tab bar's "Fee Structure" dropdown opens a tab via the "lp:fees-tab" event or a #fees-<tab> hash.
 */

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, BedDouble, ScrollText, Dumbbell, Globe2, GraduationCap, Headset, House, IndianRupee, MapPin, ReceiptText, Shirt, Soup, Trophy, Users, Wallet, type LucideIcon } from "lucide-react";
import type { IntlFeeTable, LiveInternational, PgHighlightData } from "./types";
import { PgEligibilityCard } from "./PgHighlight";
import { facultyLabel, plainFeeLabel, splitFeeLabel, splitTitle, type FeeLabels, type LiveCourse, type UgEligibility } from "./LiveCourses";
import { Heading, KeepYears } from "./parts";
import { useCenterTab } from "./useCenterTab";
import { AdmissionCategories } from "./AdmissionCategories";
import { GlobalPartnerships } from "./GlobalPartnerships";
import { FEES_TAB_EVENT, feeTabsFor, type FeeTab } from "./feeTabs";


const WHY_ICONS: LucideIcon[] = [Wallet, GraduationCap, House, ReceiptText, Headset];
const AMENITY_ICONS: LucideIcon[] = [BedDouble, Soup, Shirt, Dumbbell, Users, Globe2];
const cleanTitle = (t: string) => t.replace(/\s*\((Duration[^)]*)\)\s*$/i, "").replace(/\s*\(Duration[^)]*\)/i, "");

function FeeTable({ items, pick, valueHead, note }: { items: LiveCourse[]; pick: (c: LiveCourse) => string | undefined; valueHead: string; note?: string }) {
  const rows = items.filter((c) => pick(c));
  const groups = useMemo(() => [...new Set(rows.map((c) => c.faculty))], [rows]);
  const [group, setGroup] = useState(groups[0]);
  const strip = useCenterTab<HTMLDivElement>(group);
  const shown = rows.filter((c) => c.faculty === (groups.includes(group) ? group : groups[0]));
  return (
    <div>
      <div ref={strip} role="group" aria-label="Faculty" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {groups.map((g) => {
          const on = g === group;
          return (
            <button
              key={g}
              type="button"
              aria-pressed={on}
              onClick={() => setGroup(g)}
              className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors ${on ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-brand/40"}`}
            >
              {facultyLabel(g)}
            </button>
          );
        })}
      </div>
      <div className="mt-4 overflow-hidden rounded-xl border border-line">
        <table className="w-full text-left text-sm">
          <thead className="bg-brand text-white">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Programme</th>
              <th scope="col" className="w-[38%] px-4 py-3 text-right font-semibold sm:w-56">
                {splitFeeLabel(valueHead)[0]}
                {splitFeeLabel(valueHead)[1] && !(shown[0] && plainFeeLabel(shown[0].faculty)) && <span className="mt-0.5 block text-xs font-medium leading-snug text-white/80 sm:whitespace-nowrap">{splitFeeLabel(valueHead)[1]}</span>}
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((c, i) => {
              const { degree, name } = splitTitle(cleanTitle(c.title));
              return (
                <tr key={`${c.title}|${c.section ?? ""}`} className={i % 2 ? "bg-surface-alt/60" : "bg-white"}>
                  <td className="px-4 py-2.5 text-ink">
                    {degree && <span className="mr-1.5 font-semibold text-brand">{degree.replace(/\*$/, "")}</span>}
                    {name}
                    {/second shift/i.test(c.section ?? "") && <span className="ml-1.5 whitespace-nowrap rounded-full bg-surface-alt px-2 py-0.5 text-xs font-semibold text-muted">Second shift</span>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold text-ink">{pick(c)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {note && <p className="mt-3 text-sm text-muted">{note}</p>}
    </div>
  );
}

/** Key fee facts under the matrix ("Label: text" lines), highlighted so they are not missed below the wide table. */
function FeeNotes({ notes }: { notes: string[] }) {
  if (!notes.length) return null;
  return (
    <ul className={`mt-4 grid gap-4 rounded-xl border border-[var(--hl-deep)] bg-[color-mix(in_srgb,var(--hl)_22%,white)] p-4 sm:p-5 lg:gap-6 ${notes.length > 1 ? "lg:grid-cols-2" : ""}`}>
      {notes.map((n) => {
        const [, label, text] = n.match(/^([^:]+):\s*(.+)$/) ?? [null, null, n];
        const Icon = /^payment/i.test(n) ? Wallet : ReceiptText;
        return (
          <li key={n} className="flex items-start gap-3">
            <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand text-[var(--hl)]">
              <Icon className="h-5 w-5" />
            </span>
            <p className="min-w-0 text-[0.95rem] leading-relaxed text-ink">
              {label && <span className="block font-bold text-brand">{label}:</span>}
              <span className="font-semibold">{text}</span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}

/** International tab with several fee columns: faculty chips, horizontal scroll on phones with the programme column pinned. */
function FeeMatrix({ table, note }: { table: IntlFeeTable; note?: string }) {
  const groups = useMemo(() => [...new Set(table.rows.map((r) => r.group))], [table]);
  const [group, setGroup] = useState(groups[0]);
  const strip = useCenterTab<HTMLDivElement>(group);
  const shown = table.rows.filter((r) => r.group === group);
  /** one or two fee columns fit a phone without scrolling */
  const compact = table.columns.length <= 2;
  const hasDuration = shown.some((r) => r.duration);
  const durationCell = `max-sm:hidden text-center ${compact ? "px-4" : "px-3"}`;
  return (
    <div>
      {groups.length > 1 && (
        <div ref={strip} role="group" aria-label="Faculty" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {groups.map((g) => {
            const on = g === group;
            return (
              <button
                key={g}
                type="button"
                aria-pressed={on}
                onClick={() => setGroup(g)}
                className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors ${on ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-brand/40"}`}
              >
                {facultyLabel(g)}
              </button>
            );
          })}
        </div>
      )}
      {table.intro && <p className="mt-4 text-sm font-semibold text-ink">{table.intro}</p>}
      <div className="mt-4 overflow-x-auto rounded-xl border border-line">
        <table className={`w-full text-left text-sm ${compact ? "max-sm:text-[0.8125rem]" : table.columns.length <= 4 ? "min-w-[34rem] sm:min-w-[56rem]" : "min-w-[56rem]"}`}>
          <thead className="bg-brand text-white">
            <tr>
              <th scope="col" className={`sticky left-0 z-10 bg-brand px-3 py-3 sm:px-4 align-bottom font-semibold ${compact ? "max-sm:pr-1 sm:w-1/2" : "w-[9rem] sm:w-[15rem]"}`}>Programme</th>
              {hasDuration && (
                <th scope="col" className={`py-3 align-bottom font-semibold leading-snug ${durationCell}`}>
                  Duration<span className="mt-0.5 block text-xs font-medium text-white/80">years</span>
                </th>
              )}
              {table.columns.map((col) => (
                <th key={`${col.label}|${col.sub ?? ""}`} scope="col" className={`py-3 text-right align-bottom font-semibold leading-snug ${compact ? "px-1.5 max-sm:last:pr-3 sm:px-4" : "px-3"}`}>
                  {col.label}
                  {col.sub && <span className="mt-0.5 block text-xs font-medium text-white/80">{col.sub}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => {
              const { degree, name } = splitTitle(r.title);
              const bg = i % 2 ? "bg-surface-alt" : "bg-white";
              return (
                <tr key={r.title} className={bg}>
                  <th scope="row" className={`sticky left-0 z-10 px-3 py-2.5 font-normal text-ink sm:px-4 ${compact ? "max-sm:pr-1" : ""} ${bg}`}>
                    {degree && <span className={`mr-1.5 font-semibold text-brand ${compact ? "max-sm:block" : ""}`}>{degree}</span>}
                    {name}
                    {r.duration && <span className="block text-xs text-muted sm:hidden">{r.duration} years</span>}
                  </th>
                  {hasDuration && <td className={`py-2.5 text-ink ${durationCell}`}>{r.duration}</td>}
                  {r.values.map((v, j) => (
                    <td key={j} className={`whitespace-nowrap py-2.5 text-right font-semibold text-ink ${compact ? "px-1.5 max-sm:last:pr-3 sm:px-4" : "px-3"}`}>
                      {v}
                      {r.subs?.[j] && <span className="block text-xs font-medium text-muted">{r.subs[j]}</span>}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <FeeNotes notes={[...(table.notes ?? []), ...(note ? [note] : [])]} />
    </div>
  );
}

/** NRI / PIO / OCI tab: USD fee without and with hostel, for the courses that have one */
const nriTable = (items: LiveCourse[]): IntlFeeTable => ({
  intro: "Annual Fee for NRI / PIO / OCI (USD, All-Inclusive, After Scholarship)",
  columns: [{ label: "Without Hostel" }, { label: "With Hostel" }],
  rows: items.flatMap((c) => (c.feesNri ? [{ group: c.faculty, title: cleanTitle(c.title).replace("*", ""), values: [c.feesNri.withoutHostel, c.feesNri.withHostel] }] : [])),
});

/** the columns of the full fee table that one tab shows */
const pickColumns = (t: IntlFeeTable, v: { intro?: string; columns: number[] }): IntlFeeTable => ({
  ...t,
  intro: v.intro,
  columns: v.columns.map((i) => t.columns[i]),
  rows: t.rows.map((r) => ({ ...r, values: v.columns.map((i) => r.values[i]), subs: r.subs && v.columns.map((i) => r.subs![i] ?? null) })),
});

export function IntlFees({ data, items, feeLabels }: { data: LiveInternational; items: LiveCourse[]; feeLabels?: FeeLabels }) {
  const tabs = feeTabsFor(data.tabs).map((t) => ({ id: t.id, label: data.tabLabels?.[t.id] ?? t.label }));
  const [tab, setTab] = useState<FeeTab>(tabs[0]?.id ?? "domestic");
  const strip = useCenterTab<HTMLDivElement>(tab);
  const nri = useMemo(() => nriTable(items), [items]);
  const view = tab === "nri" || tab === "international" || tab === "nepal" ? data.feeTableTabs?.[tab] : undefined;

  useEffect(() => {
    const fromHash = () => {
      const m = location.hash.match(/^#fees-(\w+)/);
      if (m && tabs.some((t) => t.id === m[1])) setTab(m[1] as FeeTab);
    };
    const onEvent = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (tabs.some((t) => t.id === id)) setTab(id as FeeTab);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    window.addEventListener(FEES_TAB_EVENT, onEvent);
    return () => {
      window.removeEventListener("hashchange", fromHash);
      window.removeEventListener(FEES_TAB_EVENT, onEvent);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tabs come from static page data
  }, []);

  const c = data.concessions;
  const registrationNote = (data.feeTable?.notes ?? []).filter((n) => /^registration fee/i.test(n));
  return (
    <section id="fees" className={`scroll-mt-10 bg-surface-alt ${tabs.length ? "pb-12 lg:pb-16" : ""} ${data.heading ? "" : "pt-2"}`}>
        {/* ---------- international admissions intro: content + student photo, reasons row ---------- */}
        {data.heading && (
        <div className="relative isolate overflow-hidden bg-brand-ink text-white">
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 z-10 h-1.5 bg-[var(--hl)]" />
          <div className="grid lg:grid-cols-[1.25fr_1fr]">
            {/* photo first on mobile, right column on desktop */}
            {data.photo && (
              <div className="relative order-first aspect-[4/3] sm:aspect-[16/10] lg:order-last lg:aspect-auto lg:min-h-[36rem]">
                <Image src={data.photo.src} alt={data.photo.alt} fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" style={{ objectPosition: data.photoPosition ?? "50% 22%" }} />
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-brand-ink to-transparent lg:hidden" />
              </div>
            )}
            <div className="relative px-5 py-8 sm:p-8 lg:py-14 lg:pr-12 lg:pl-[max(2rem,calc((100vw-1440px)/2+2.5rem))]">
              <span aria-hidden="true" className="absolute -left-24 -top-24 -z-10 h-72 w-72 rounded-full bg-white/5" />
              <p className="inline-flex items-center gap-2 rounded-full bg-[var(--hl)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-ink">
                <Globe2 aria-hidden="true" className="h-3.5 w-3.5" /> <KeepYears text={data.eyebrow ?? ""} />
              </p>
              <h2 className="mt-5 font-display text-[1.75rem] leading-[1.15] text-white sm:text-4xl lg:text-[2.6rem]">
                {data.heading.split(/(?<=\.)\s+/).map((part, i) => (
                  <span key={i} className={`block ${i === 1 ? "text-[var(--hl)]" : ""}`}>{part}</span>
                ))}
              </h2>
              <p className="mt-4 flex items-start gap-2 text-sm text-white/80 sm:text-base">
                <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--hl)]" /> {data.campus}
              </p>
              {data.rank && (
              <p className="mt-4 inline-flex items-start gap-2.5 rounded-xl bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white">
                <Trophy aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--hl)]" /> {data.rank}
              </p>
              )}
              <p className="mt-6 text-sm leading-relaxed text-white/85 sm:text-base">{data.lead}</p>
              <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {(data.audiences ?? []).map((a) => (
                  <li key={a} className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-3 text-sm font-semibold">
                    <BadgeCheck aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--hl)]" /> {a}
                  </li>
                ))}
              </ul>
              <FeeNotes notes={registrationNote} />
            </div>
          </div>
          {data.partnerships && <GlobalPartnerships data={data.partnerships} />}
          {/* why choose: one row of reasons */}
          <div className="border-t border-white/10 bg-white/[0.04] py-8 lg:py-10">
            <div className="container-x">
            <h3 className="font-display text-lg text-white">{data.whyHeading}</h3>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {(data.why ?? []).map((w, i) => {
                const Icon = WHY_ICONS[i % WHY_ICONS.length];
                return (
                  <li key={w} className="flex items-start gap-3 rounded-xl bg-white p-4 text-sm font-medium leading-snug text-ink lg:flex-col">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </span>
                    {w}
                  </li>
                );
              })}
            </ul>
            </div>
          </div>
        </div>
        )}

      {tabs.length > 0 && (
      <div className="container-x">
        {/* ---------- fee structure tabs (none when data.tabs is empty) ---------- */}
        <div id="fee-tabs" className="mt-10 scroll-mt-24 lg:mt-12">
          <Heading eyebrow="Fee Structure" Icon={IndianRupee}>
            <KeepYears text={`Fee Structure ${data.feeYear ?? "2027–28"}`} />
          </Heading>
          <div ref={strip} role="tablist" aria-label="Fee structure" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:[justify-content:safe_center]">
            {tabs.map((t) => {
              const on = t.id === tab;
              return (
                <button
                  key={t.id}
                  id={`fees-tab-${t.id}`}
                  role="tab"
                  type="button"
                  aria-selected={on}
                  aria-controls={`fees-panel-${t.id}`}
                  onClick={() => setTab(t.id)}
                  className={`min-h-11 shrink-0 rounded-xl px-4 text-sm font-semibold transition-colors sm:px-5 ${on ? "bg-[var(--hl)] text-brand-ink shadow-[0_10px_24px_-14px_rgba(8,15,40,0.6)]" : "bg-white text-ink ring-1 ring-line hover:ring-brand/40"}`}
                >
                  {data.shortTabLabels ? t.label.replace(/ Fee Structure$/, "") : t.label}
                </button>
              );
            })}
          </div>

          <div id={`fees-panel-${tab}`} role="tabpanel" aria-labelledby={`fees-tab-${tab}`} className="mt-6 rounded-[var(--radius-card)] border border-line bg-white p-4 sm:p-6">
            {tab === "domestic" && <FeeTable items={items} pick={(x) => x.fees} valueHead={feeLabels?.domestic ?? "Fees (INR)"} note="Course-wise eligibility and details are under View details in Programmes." />}
            {view && data.feeTable && <FeeMatrix key={tab} table={pickColumns(data.feeTable, view)} />}
            {tab === "nri" && !view && <FeeMatrix table={nri} />}
            {tab === "international" && data.feeTable && !view && (
              <FeeMatrix table={data.feeTable} note={c.payment ? `Payment: ${c.payment.replace(/\s+\|\s+/, " | ")}` : undefined} />
            )}
            {tab === "international" && !data.feeTable && (
              <FeeTable
                items={items}
                pick={(x) => x.feesForeign}
                valueHead={feeLabels?.foreign ?? "Fees (USD, all-inclusive)"}
                note={c.payment ? `Payment: ${c.payment.replace(/\s+\|\s+/, " | ")}` : undefined}
              />
            )}
            {tab === "international" && data.foreignFeeNote && <FeeNotes notes={[data.foreignFeeNote]} />}
            {tab === "international" && data.guidelines && (
              <div className="mt-8 border-t border-line pt-6">
                <h3 className="font-display text-xl text-ink">{data.guidelines.heading}</h3>
                <FeeNotes notes={data.guidelines.items} />
              </div>
            )}
            {tab === "hostel" && data.hostel && (
              <div className={`grid gap-6 lg:grid-cols-[1fr_1.2fr] ${data.hostel.domestic ? "" : "lg:items-start"}`}>
                <div>
                  <h3 className="font-display text-xl text-ink">{data.hostel.heading}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{data.hostel.text}</p>
                  {data.hostel.price && (
                  <div className="mt-5 rounded-2xl bg-brand-ink p-5 text-white">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--hl)]">{data.hostel.priceLabel}</p>
                    <p className="mt-1 font-display text-3xl">{data.hostel.price}</p>
                    <p className="mt-1 text-sm text-white/80">{data.hostel.priceNote}</p>
                  </div>
                  )}
                  {data.hostel.domestic && (
                  <div className="mt-3 rounded-2xl bg-brand-ink p-5 text-white">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--hl)]">{data.hostel.domestic.label}</p>
                    <p className="mt-1 font-display text-xl sm:text-2xl">{data.hostel.domestic.text}</p>
                  </div>
                  )}
                </div>
                <ul className={`grid gap-3 sm:grid-cols-2 ${data.hostel.domestic ? "lg:auto-rows-fr" /* two fee boxes on the left: cards fill the same height */ : ""}`}>
                  {data.hostel.amenities.map((a, i) => {
                    const Icon = AMENITY_ICONS[i % AMENITY_ICONS.length];
                    return (
                      <li key={a} className="flex items-center gap-3 rounded-xl border border-line bg-surface-alt/60 p-3.5 text-sm font-medium text-ink">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--hl)] text-brand-ink">
                          <Icon aria-hidden="true" className="h-5 w-5" />
                        </span>
                        {a}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {tab === "scholarships" && (
              <div>
                <h3 className="font-display text-xl text-ink">{c.heading}</h3>
                {c.subheading && <p className="mt-1 text-sm text-muted">{c.subheading}</p>}
                {c.rows?.length ? (
                <>
                <div className="mt-4 overflow-x-auto rounded-xl border border-line">
                  <table className="w-full min-w-[40rem] text-center text-sm">
                    <thead className="bg-brand text-white">
                      <tr>
                        <th scope="col" className="sticky left-0 z-10 bg-brand px-4 py-3 text-left font-semibold">Particulars</th>
                        {(c.columns ?? []).map((h) => (
                          <th key={h} scope="col" className="px-3 py-3 font-semibold">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {c.rows.map((r, i) => (
                        <tr key={r.label} className={i % 2 ? "bg-surface-alt/60" : "bg-white"}>
                          <th scope="row" className={`sticky left-0 z-10 w-36 px-4 py-3 text-left font-semibold text-ink shadow-[1px_0_0_var(--line)] sm:w-auto ${i % 2 ? "bg-surface-alt" : "bg-white"}`}>{r.label}</th>
                          {r.values.map((v, k) => (
                            <td key={k} className={`px-3 py-3 ${r.highlight && /%/.test(v) ? "bg-emerald-50 font-display text-lg font-bold text-emerald-700" : "text-ink/85"}`}>{v}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-xs text-muted sm:hidden">Swipe the table sideways to see all categories.</p>
                </>
                ) : null}
                {c.benefits?.length ? (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {c.benefits.map((b) => (
                    <div key={b.title} className="flex items-center gap-4 rounded-xl border border-line bg-surface-alt/60 p-4">
                      {b.value && <p className="font-display text-3xl font-bold text-emerald-700">{b.value}</p>}
                      <div>
                        <p className="font-semibold text-ink">{b.title}</p>
                        <p className="text-sm text-muted">{b.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
                ) : null}
                {c.payment && (
                <p className="mt-5 text-sm text-ink">
                  <span className="font-semibold text-brand">Payment flexibility: </span>
                  {c.payment}
                </p>
                )}
                {c.conditions?.length ? (
                <ul className="mt-3 space-y-1.5 text-sm text-muted">
                  {c.conditions.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
      )}
    </section>
  );
}

/** Eligibility at a glance: Indian (regular), international applicants and lateral entry. */
type LevelEligibility = { label: string; text: string; levels: string[]; degrees: string[] };

/** One eligibility rule (a level or levels sharing the same wording): icon header, rule, degrees it covers. */
function LevelCard({ l, index }: { l: LevelEligibility; index: number }) {
  const Icon = l.levels.includes("UG") ? GraduationCap : ScrollText;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_48px_-36px_rgba(60,10,20,0.55)] transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:border-[var(--hl)] hover:shadow-[0_28px_56px_-34px_rgba(60,10,20,0.6)]">
      <div className="relative flex items-center gap-4 overflow-hidden bg-gradient-to-br from-brand to-[var(--brand-deep)] px-5 py-5 text-white sm:px-6">
        <span aria-hidden="true" className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/[0.07]" />
        <span aria-hidden="true" className="absolute -bottom-12 right-14 h-24 w-24 rounded-full bg-white/[0.05]" />
        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--hl)] text-brand-ink shadow-[0_10px_20px_-10px_rgba(0,0,0,0.5)]">
          <Icon aria-hidden="true" className="h-6 w-6" />
        </span>
        <div className="relative min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--hl)]">{String(index + 1).padStart(2, "0")} · {l.levels.join(" / ").replace("PhD", "Ph.D.")}</p>
          <h3 className="mt-0.5 font-display text-xl leading-snug text-white sm:text-[1.35rem]">{l.label} Eligibility</h3>
        </div>
      </div>
      <div className="flex flex-1 flex-col px-5 py-5 sm:px-6">
        <p className="flex gap-3 text-[0.95rem] leading-relaxed text-ink/85">
          <BadgeCheck aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
          <span>{l.text}</span>
        </p>
        {l.degrees.length ? (
          <div className="mt-auto pt-5">
            <p className="border-t border-line pt-4 text-xs font-semibold uppercase tracking-wider text-muted">Applies to</p>
            <ul className="mt-2.5 flex flex-wrap gap-2" aria-label={`${l.label} degrees`}>
              {l.degrees.map((d) => (
                <li key={d} className="rounded-full bg-[var(--hl-soft)] px-3 py-1 text-sm font-semibold text-[var(--hl-ink)] ring-1 ring-[var(--hl)]/40">
                  {d}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function EligibilityBlock({ pg, ug, lateral, intl, levels = [], intro }: { pg?: PgHighlightData; ug?: UgEligibility; lateral?: { eligibility: string }; intl?: LiveInternational; levels?: LevelEligibility[]; intro?: string }) {
  const noteLine = ug?.text.find((t) => /^Note:/i.test(t)) ?? intl?.applicantNote;
  const regular = ug?.text.filter((t) => t !== noteLine) ?? [];
  const showIntl = Boolean(noteLine || intl?.concessions.payment);
  const cats = intl?.admissionCategories;
  if (cats)
    return (
      <section id="eligibility" className="scroll-mt-10 bg-white py-12 lg:py-16">
        <div className="container-x">
          <Heading eyebrow="Eligibility" Icon={GraduationCap} intro={cats.intro}>
            {cats.heading}
          </Heading>
          <AdmissionCategories items={cats.items} />
        </div>
      </section>
    );
  return (
    <section id="eligibility" className="scroll-mt-10 bg-white py-12 lg:py-16">
      <div className="container-x">
        <Heading eyebrow="Eligibility" Icon={GraduationCap} intro={intro}>
          Eligibility Criteria
        </Heading>
        {!ug && levels.length ? (
          <ul className={`mx-auto grid gap-5 sm:gap-6 ${levels.length === 1 ? "max-w-2xl" : levels.length === 2 ? "max-w-5xl md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"}`}>
            {levels.map((l, i) => (
              <li key={l.text}>
                <LevelCard l={l} index={i} />
              </li>
            ))}
          </ul>
        ) : null}
        {/* no UG panel (Easwari, TRP): the PG card runs under the level cards */}
        {!ug && pg && (
          <div className={`mx-auto max-w-5xl ${levels.length ? "mt-6" : ""}`}>
            <PgEligibilityCard data={pg} wide />
          </div>
        )}
        <div className={`grid gap-4 lg:grid-cols-3 ${!ug && !showIntl && !lateral?.eligibility ? "hidden" : !ug && levels.length ? "mt-6" : ""}`}>
          {ug && (
            <article className="rounded-[var(--radius-card)] border border-line bg-white p-5 lg:col-span-2">
              <h3 className="font-display text-lg text-brand">Undergraduate eligibility – B.Tech</h3>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink/85">
                {regular.map((t) => (
                  <li key={t} className="flex gap-2">
                    <span aria-hidden="true" className="mt-[0.5rem] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--hl)]" />
                    {t}
                  </li>
                ))}
              </ul>
              {ug.qualifyingExamination && (
                <div className="mt-4 rounded-xl border-l-4 border-[var(--hl)] bg-[var(--hl-soft)] p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--hl-ink)]">Qualifying examination</p>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink/80">{ug.qualifyingExamination}</p>
                </div>
              )}
            </article>
          )}
          {/* with a PG card: it fills the right column and lateral entry runs full width below */}
          <div className={ug && pg ? "flex flex-col gap-4" : "grid content-start gap-4"}>
            {showIntl && noteLine && (
              <article className="rounded-[var(--radius-card)] bg-brand-ink p-5 text-white">
                <h3 className="flex items-center gap-2 font-display text-lg">
                  <Globe2 aria-hidden="true" className="h-5 w-5 text-[var(--hl)]" /> International applicants
                </h3>
                {noteLine && <p className="mt-2 text-sm leading-relaxed text-white/85">{noteLine}</p>}
                {intl?.concessions.payment && <p className="mt-2 text-sm text-white/85">{intl.concessions.payment}</p>}
                {intl?.applyLabel && (
                  <a href="#enquire" className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[var(--hl)] px-4 py-2.5 text-center text-sm font-semibold leading-snug text-brand-ink transition-colors hover:bg-[var(--hl-deep)]">
                    {intl.applyLabel}
                  </a>
                )}
              </article>
            )}
            {ug && pg && <PgEligibilityCard data={pg} />}
            {!(ug && pg) && lateral?.eligibility && (
              <article className="rounded-[var(--radius-card)] border border-line bg-surface-alt/60 p-5">
                <h3 className="font-display text-lg text-brand">Lateral entry (B.Tech 2nd year)</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/85">{lateral.eligibility.replace(/^Eligibility Criteria\s*-\s*/i, "")}</p>
              </article>
            )}
          </div>
          {ug && pg && lateral?.eligibility && (
            <article className="rounded-[var(--radius-card)] border border-line bg-surface-alt/60 p-5 lg:col-span-3">
              <h3 className="font-display text-lg text-brand">Lateral entry (B.Tech 2nd year)</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink/85">{lateral.eligibility.replace(/^Eligibility Criteria\s*-\s*/i, "")}</p>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}

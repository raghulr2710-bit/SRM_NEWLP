"use client";

/**
 * International admissions + fee structure (Ramapuram).
 * One section: client intro (who it is for, why choose) and a four-tab fee panel
 * (Domestic / International / Hostel & Mess / Scholarships & Concessions).
 * The tab bar's "Fee Structure" dropdown opens a tab via the "lp:fees-tab" event or a #fees-<tab> hash.
 */

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, BedDouble, Dumbbell, Globe2, GraduationCap, Headset, House, IndianRupee, MapPin, ReceiptText, Shirt, Soup, Trophy, Users, Wallet, type LucideIcon } from "lucide-react";
import type { LiveInternational } from "./types";
import { facultyLabel, splitTitle, type LiveCourse, type UgEligibility } from "./LiveCourses";
import { Heading } from "./parts";
import { FEE_TABS, FEES_TAB_EVENT, type FeeTab } from "./feeTabs";


const WHY_ICONS: LucideIcon[] = [Wallet, GraduationCap, House, ReceiptText, Headset];
const AMENITY_ICONS: LucideIcon[] = [BedDouble, Soup, Shirt, Dumbbell, Users, Globe2];
const cleanTitle = (t: string) => t.replace(/\s*\((Duration[^)]*)\)\s*$/i, "").replace(/\s*\(Duration[^)]*\)/i, "");

function FeeTable({ items, pick, valueHead, note }: { items: LiveCourse[]; pick: (c: LiveCourse) => string | undefined; valueHead: string; note?: string }) {
  const rows = items.filter((c) => pick(c));
  const groups = useMemo(() => [...new Set(rows.map((c) => c.faculty))], [rows]);
  const [group, setGroup] = useState(groups[0]);
  const shown = rows.filter((c) => c.faculty === (groups.includes(group) ? group : groups[0]));
  return (
    <div>
      <div role="group" aria-label="Faculty" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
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
              <th scope="col" className="w-[38%] px-4 py-3 text-right font-semibold sm:w-56">{valueHead}</th>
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

export function IntlFees({ data, items }: { data: LiveInternational; items: LiveCourse[] }) {
  const [tab, setTab] = useState<FeeTab>("domestic");

  useEffect(() => {
    const fromHash = () => {
      const m = location.hash.match(/^#fees-(\w+)/);
      if (m && FEE_TABS.some((t) => t.id === m[1])) setTab(m[1] as FeeTab);
    };
    const onEvent = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (FEE_TABS.some((t) => t.id === id)) setTab(id as FeeTab);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    window.addEventListener(FEES_TAB_EVENT, onEvent);
    return () => {
      window.removeEventListener("hashchange", fromHash);
      window.removeEventListener(FEES_TAB_EVENT, onEvent);
    };
  }, []);

  const c = data.concessions;
  return (
    <section id="fees" className="scroll-mt-10 bg-surface-alt pb-12 lg:pb-16">
        {/* ---------- international admissions intro: content + student photo, reasons row ---------- */}
        <div className="relative isolate overflow-hidden bg-brand-ink text-white">
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 z-10 h-1.5 bg-[var(--hl)]" />
          <div className="grid lg:grid-cols-[1.25fr_1fr]">
            {/* photo first on mobile, right column on desktop */}
            {data.photo && (
              <div className="relative order-first aspect-[4/3] sm:aspect-[16/10] lg:order-last lg:aspect-auto lg:min-h-[36rem]">
                <Image src={data.photo.src} alt={data.photo.alt} fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover object-[50%_22%]" />
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-brand-ink to-transparent lg:hidden" />
              </div>
            )}
            <div className="relative px-5 py-8 sm:p-8 lg:py-14 lg:pr-12 lg:pl-[max(2rem,calc((100vw-1440px)/2+2.5rem))]">
              <span aria-hidden="true" className="absolute -left-24 -top-24 -z-10 h-72 w-72 rounded-full bg-white/5" />
              <p className="inline-flex items-center gap-2 rounded-full bg-[var(--hl)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-ink">
                <Globe2 aria-hidden="true" className="h-3.5 w-3.5" /> {data.eyebrow}
              </p>
              <h2 className="mt-5 font-display text-[1.75rem] leading-[1.15] text-white sm:text-4xl lg:text-[2.6rem]">
                {data.heading.split(/(?<=\.)\s+/).map((part, i) => (
                  <span key={i} className={`block ${i === 1 ? "text-[var(--hl)]" : ""}`}>{part}</span>
                ))}
              </h2>
              <p className="mt-4 flex items-start gap-2 text-sm text-white/80 sm:text-base">
                <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--hl)]" /> {data.campus}
              </p>
              <p className="mt-4 inline-flex items-start gap-2.5 rounded-xl bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white">
                <Trophy aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--hl)]" /> {data.rank}
              </p>
              <p className="mt-6 text-sm leading-relaxed text-white/85 sm:text-base">{data.lead}</p>
              <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {data.audiences.map((a) => (
                  <li key={a} className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-3 text-sm font-semibold">
                    <BadgeCheck aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--hl)]" /> {a}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          {/* why choose: one row of reasons */}
          <div className="border-t border-white/10 bg-white/[0.04] py-8 lg:py-10">
            <div className="container-x">
            <h3 className="font-display text-lg text-white">{data.whyHeading}</h3>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {data.why.map((w, i) => {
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

      <div className="container-x">
        {/* ---------- fee structure tabs ---------- */}
        <div id="fee-tabs" className="mt-10 scroll-mt-24 lg:mt-12">
          <Heading eyebrow="Fee Structure" Icon={IndianRupee}>
            Fee Structure 2027–28
          </Heading>
          <div role="tablist" aria-label="Fee structure" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:justify-center">
            {FEE_TABS.map((t) => {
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
                  {t.label}
                </button>
              );
            })}
          </div>

          <div id={`fees-panel-${tab}`} role="tabpanel" aria-labelledby={`fees-tab-${tab}`} className="mt-6 rounded-[var(--radius-card)] border border-line bg-white p-4 sm:p-6">
            {tab === "domestic" && <FeeTable items={items} pick={(x) => x.fees} valueHead="Fees (INR)" note="Course-wise eligibility and details are under View details in Programmes." />}
            {tab === "international" && (
              <FeeTable
                items={items}
                pick={(x) => x.feesForeign}
                valueHead="Fees (USD, all-inclusive)"
                note={`Payment: ${c.payment.replace(/\s+\|\s+/, " | ")}`}
              />
            )}
            {tab === "hostel" && (
              <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr] lg:items-start">
                <div>
                  <h3 className="font-display text-xl text-ink">{data.hostel.heading}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{data.hostel.text}</p>
                  <div className="mt-5 rounded-2xl bg-brand-ink p-5 text-white">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--hl)]">{data.hostel.priceLabel}</p>
                    <p className="mt-1 font-display text-3xl">{data.hostel.price}</p>
                    <p className="mt-1 text-sm text-white/80">{data.hostel.priceNote}</p>
                  </div>
                </div>
                <ul className="grid gap-3 sm:grid-cols-2">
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
                <div className="mt-4 overflow-x-auto rounded-xl border border-line">
                  <table className="w-full min-w-[40rem] text-center text-sm">
                    <thead className="bg-brand text-white">
                      <tr>
                        <th scope="col" className="sticky left-0 z-10 bg-brand px-4 py-3 text-left font-semibold">Particulars</th>
                        {c.columns.map((h) => (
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
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {c.benefits.map((b) => (
                    <div key={b.title} className="flex items-center gap-4 rounded-xl border border-line bg-surface-alt/60 p-4">
                      <p className="font-display text-3xl font-bold text-emerald-700">{b.value}</p>
                      <div>
                        <p className="font-semibold text-ink">{b.title}</p>
                        <p className="text-sm text-muted">{b.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-5 text-sm text-ink">
                  <span className="font-semibold text-brand">Payment flexibility: </span>
                  {c.payment}
                </p>
                <ul className="mt-3 space-y-1.5 text-sm text-muted">
                  {c.conditions.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Eligibility at a glance: Indian (regular), international applicants and lateral entry. */
export function EligibilityBlock({ ug, lateral, intl }: { ug?: UgEligibility; lateral?: { eligibility: string }; intl?: LiveInternational }) {
  const noteLine = ug?.text.find((t) => /^Note:/i.test(t)) ?? intl?.applicantNote;
  const regular = ug?.text.filter((t) => t !== noteLine) ?? [];
  return (
    <section id="eligibility" className="scroll-mt-10 bg-white py-12 lg:py-16">
      <div className="container-x">
        <Heading eyebrow="Eligibility" Icon={GraduationCap} intro="Programme-wise eligibility is listed under View details for every programme.">
          Eligibility Criteria
        </Heading>
        <div className="grid gap-4 lg:grid-cols-3">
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
          <div className="grid content-start gap-4">
            {(noteLine || intl) && (
              <article className="rounded-[var(--radius-card)] bg-brand-ink p-5 text-white">
                <h3 className="flex items-center gap-2 font-display text-lg">
                  <Globe2 aria-hidden="true" className="h-5 w-5 text-[var(--hl)]" /> International applicants
                </h3>
                {noteLine && <p className="mt-2 text-sm leading-relaxed text-white/85">{noteLine}</p>}
                {intl && <p className="mt-2 text-sm text-white/85">{intl.concessions.payment}</p>}
              </article>
            )}
            {lateral?.eligibility && (
              <article className="rounded-[var(--radius-card)] border border-line bg-surface-alt/60 p-5">
                <h3 className="font-display text-lg text-brand">Lateral entry (B.Tech 2nd year)</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/85">{lateral.eligibility.replace(/^Eligibility Criteria\s*-\s*/i, "")}</p>
              </article>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

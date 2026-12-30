"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  FlaskConical,
  HeartPulse,
  Layers,
  ChevronDown,
  Clock,
  Cpu,
  GraduationCap,
  IndianRupee,
  Info,
  Ruler,
  Search,
  UserCog,
  Globe2,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEnquiry } from "@/components/common/EnquiryContext";
import { useCenterTab } from "./useCenterTab";
import type { PgHighlightData, ProgrammeNotice } from "./types";
import { PG_OPEN_EVENT, PG_ROW_ID, PgHighlightCard } from "./PgHighlight";

export interface LiveCourse {
  faculty: string;
  section: string | null;
  title: string;
  eligibility: string | null;
  /** programme-wise eligible qualifications (M.E.): shown in the card instead of the common "eligibility" line */
  qualifications?: string;
  lateralEntry: boolean;
  partTime: boolean;
  level: string;
  /** careers = placement opportunities; careerPath = job roles */
  profile?: { overview: string; careerPath?: string[]; careers: string[]; higherStudies: string[] };
  duration?: string;
  /** Optional honours / fourth-year information supplied with the duration. */
  durationNote?: string;
  fees?: string;
  /** overrides the "Degree Level" tile (e.g. "Postgraduate Diploma") */
  levelLabel?: string;
  /** fee for foreign nationals (e.g. "USD 3,000", all-inclusive) */
  feesForeign?: string;
  /** NRI / PIO / OCI annual fee in USD (fee tab "nri") */
  feesNri?: { withoutHostel: string; withHostel: string };
  /** replaces the line under the domestic fee label for this course only (e.g. "for Domestic") */
  feesFor?: string;
  /** marked "New Course" in the client's course & fee list */
  isNew?: boolean;
  /** overrides the degree chip derived from the title (e.g. "B.Tech – Lateral Entry") */
  degree?: string;
  /** hide the "View eligibility" / "Enquire" footer (e.g. Ph.D. "Available in all disciplines") */
  hideActions?: boolean;
}

export interface UgEligibility {
  heading: string;
  text: string[];
  qualifyingExamination?: string;
  gceALevel?: string;
  internationalBaccalaureate?: { text: string; table: Record<string, string>[] };
  note?: string | string[];
  /** faculty tab the panel belongs to (defaults to the first tab) */
  faculty?: string;
}

const LATERAL = "LATERAL ENTRY PROGRAMME";
const LATERAL_SECTION = "Lateral Entry – Direct 2nd Year B.Tech";
const ICON = (f: string): LucideIcon =>
  /PH.?D/i.test(f)
    ? FlaskConical
    : f === LATERAL
    ? ArrowUpRight
    : /ENGINEER|TECHNOLOG|COMPUT/.test(f)
      ? Cpu
      : /ARCHITECT|DESIGN/.test(f)
        ? Ruler
        : /MEDIC|HEALTH|NURS|PHARM|ALLIED|PHYSIO/.test(f)
          ? HeartPulse
          : /SCIENCE|RESEARCH/.test(f)
            ? FlaskConical
            : /LIBERAL|ARTS|HUMANIT|LAW/.test(f)
              ? BookOpen
              : /MANAGEMENT|BUSINESS|COMMERCE|HOTEL/.test(f)
                ? Briefcase
                : /POST ?GRAD|\bPG\b|MASTER/.test(f)
                  ? GraduationCap
                  : /UNDER ?GRAD|\bUG\b|BACHELOR/.test(f)
                    ? Layers
                    : UserCog;
export const facultyLabel = (f: string) => label(f);
const label = (f: string) =>
  f === LATERAL
    ? "Lateral Entry"
    : /^[A-Z]{2,6}\b\s*(\(|$)/.test(f)
      ? f.match(/^[A-Z]{2,6}/)![0]
      : f
        .replace(/\s*\(.*\)$/, "")
        .replace(/ PROGRAMME$/, "")
        .replace("WORKING PROFESSIONAL COURSES(WPC)", "Working Professional")
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .replace("And", "and");

/** "B.Tech - Civil Engineering" → { degree: "B.Tech", name: "Civil Engineering" } (display only; source text unchanged). */
export function splitTitle(t: string) {
  const m = t.match(/^(.+?)\s+[-–]\s+(.+)$/);
  if (m && m[1].length <= 22) return { degree: m[1].trim(), name: m[2].trim() };
  const first = t.split(" ")[0];
  return /^[A-Z][A-Za-z.()/]*\.[A-Za-z]/.test(first) ? { degree: first, name: t.slice(first.length).trim() } : { degree: "", name: t };
}
/** "UNDERGRADUATE COURSES (DURATION 4 YEARS)" → { title: "Undergraduate courses", duration: "4 years" } */
function splitSection(s: string) {
  if (s === LATERAL_SECTION) return { title: s, duration: null }; // already in title case
  const m = s.match(/\(DURATION ([^)]+)\)/i);
  const title = s.replace(/\s*\(DURATION [^)]+\)/i, "").trim();
  const nice = title.charAt(0) + title.slice(1).toLowerCase();
  return { title: nice, duration: m ? m[1].toLowerCase() : null };
}
const LEVEL_LABEL: Record<string, string> = { UG: "Undergraduate", PG: "Postgraduate", Diploma: "Diploma", PhD: "Doctoral" };
const LEVEL_OF = (c: LiveCourse) => (/DIPLOMA/i.test(c.section ?? "") ? "Diploma" : c.level === "PG" ? "PG" : c.level === "UG" ? "UG" : c.level);

/**
 * "Courses We Offer and Eligibility Criteria" – every course from the live page,
 * eligibility shown verbatim. Desktop: faculty sidebar + filterable course cards.
 * Mobile: faculty chips + the same cards in one column.
 */
/** Fee labels: domestic = INR card tile + domestic table head; foreign = USD card tile + international table head. */
export type FeeLabels = { domestic?: string; foreign?: string };
/** "Annual Fee for Foreign Nationals (…)" → ["Annual Fee", "for Foreign Nationals (…)"]: the qualifier is shown smaller on its own line */
/** Lateral Entry and Working Professional courses: domestic fee label without its "for Domestic / NRI / PIO / OCI (INR)" line (client, Dec 2026) */
export const plainFeeLabel = (faculty: string) => /^(LATERAL ENTRY|WORKING PROFESSIONAL)/.test(faculty);
export const splitFeeLabel = (s: string): [string, string | undefined] => {
  const i = s.indexOf(" for ");
  return i < 0 ? [s, undefined] : [s.slice(0, i), s.slice(i + 1)];
};

export function LiveCourses({
  items,
  ugEligibility,
  flabsUgNote,
  flabsStats,
  wording,
  commonEligibility,
  compactCards = false,
  lateral,
  overviewOnly = false,
  feeLabels,
  notice,
  pgHighlight,
}: {
  items: LiveCourse[];
  ugEligibility?: UgEligibility;
  flabsUgNote?: string;
  flabsStats?: { heading: string; items: { value: string; label: string }[] };
  wording?: { one: string; many: string; group: string };
  commonEligibility?: Record<string, { items: { label: string; text: string }[]; note?: string }>;
  /** compact cards: one small title size for all names, footer without grey band, button on the left */
  compactCards?: boolean;
  lateral?: { eligibility: string; programmes: string[]; degreeLabel?: string; durationNote?: string; profiles?: Record<string, Pick<LiveCourse, "duration" | "fees" | "profile">> };
  /** "Explore" toggle that opens the programme overview alone (eligibility only when there is no overview) */
  overviewOnly?: boolean;
  /** per-site fee labels (Ramapuram); the foreign label then carries "all-inclusive" itself */
  feeLabels?: FeeLabels;
  /** info box under the course list, shown on every faculty tab */
  notice?: ProgrammeNotice;
  /** admissions + stipend card on top of one course section */
  pgHighlight?: PgHighlightData;
}) {
  const { openEnquiry } = useEnquiry();
  const W = wording ?? { one: "course", many: "courses", group: "Faculty" };
  const Many = W.many.charAt(0).toUpperCase() + W.many.slice(1);
  const faculties = useMemo(() => [...new Set(items.map((i) => i.faculty)), ...(lateral?.programmes.length ? [LATERAL] : [])], [items, lateral]);
  // Notes such as "Ph.D. – Available in all Disciplines" (no Enquire button) are not programmes: leave them out of the counts.
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    items.forEach((i) => m.set(i.faculty, (m.get(i.faculty) ?? 0) + (i.hideActions ? 0 : 1)));
    if (lateral) m.set(LATERAL, lateral.programmes.length);
    return m;
  }, [items, lateral]);
  const total = useMemo(() => items.filter((i) => !i.hideActions).length, [items]);

  const [tab, setTab] = useState(faculties[0]);
  const [level, setLevel] = useState<string>("All");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const query = q.trim().toLowerCase();

  const base: LiveCourse[] =
    tab === LATERAL && lateral
      ? lateral.programmes.map((t) => ({ faculty: LATERAL, section: LATERAL_SECTION, title: t, eligibility: lateral.eligibility, lateralEntry: true, partTime: false, level: "UG", degree: lateral.degreeLabel, durationNote: lateral.durationNote, ...lateral.profiles?.[t] }))
      : items.filter((i) => i.faculty === tab);
  const pool = query ? items : base;
  const levels = ["All", ...new Set(pool.map(LEVEL_OF))].filter((l, i, a) => a.indexOf(l) === i);
  const filtered = pool.filter(
    (c) => (level === "All" || LEVEL_OF(c) === level) && (!query || `${c.title} ${c.eligibility ?? ""} ${c.qualifications ?? ""}`.toLowerCase().includes(query)),
  );
  const common = !query ? commonEligibility?.[tab] : undefined;
  const groups = new Map<string, LiveCourse[]>();
  for (const c of filtered) {
    const key = query ? label(c.faculty) : c.section ?? Many;
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }

  /** horizontal faculty strip (mobile/tablet): bring the chosen tab to the centre */
  const strip = useCenterTab<HTMLUListElement>(tab);

  // banner link: show the faculty that holds the row, then open it and scroll to it
  const pgFaculty = pgHighlight && (pgHighlight.faculty ?? items.find((i) => i.section === pgHighlight.section)?.faculty);
  useEffect(() => {
    if (!pgFaculty) return;
    let timer = 0;
    const show = () => {
      setTab(pgFaculty);
      setQ("");
      setLevel("All");
      setOpen(null);
      window.clearTimeout(timer);
      let tries = 0;
      // the old tab fades out first, so wait until the row is on the page
      const find = () => {
        const row = document.getElementById(PG_ROW_ID) as HTMLDetailsElement | null;
        if (!row) {
          if (tries++ < 20) timer = window.setTimeout(find, 100);
          return;
        }
        row.open = true;
        row.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
        row.querySelector("summary")?.focus({ preventScroll: true });
      };
      timer = window.setTimeout(find, 50);
    };
    window.addEventListener(PG_OPEN_EVENT, show);
    return () => {
      window.removeEventListener(PG_OPEN_EVENT, show);
      window.clearTimeout(timer);
    };
  }, [pgFaculty]);

  const choose = (f: string) => {
    setTab(f);
    setQ("");
    setLevel("All");
    setOpen(null);
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[18.5rem_minmax(0,1fr)] lg:gap-8">
      {/* ---------- faculty navigation ---------- */}
      <LayoutGroup>
        <nav aria-label="Faculties" className="min-w-0 lg:sticky lg:top-36 lg:self-start lg:overflow-hidden lg:rounded-3xl lg:border lg:border-brand/10 lg:bg-gradient-to-b lg:from-brand-soft lg:to-[var(--hl-soft)] lg:p-3 lg:shadow-[0_24px_48px_-36px_rgba(10,20,50,0.45)]">
          <div className="relative mb-3 hidden items-center justify-between overflow-hidden rounded-2xl bg-brand px-4 py-3.5 text-white lg:flex">
            <span aria-hidden="true" className="absolute -right-6 -top-8 h-24 w-24 rounded-full border-[0.9rem] border-[var(--hl)]/40" />
            <span className="relative">
              <span className="block text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-white/70">Choose a</span>
              <span className="block font-display text-base font-semibold">{W.group}</span>
            </span>
            <span className="relative rounded-full bg-[var(--hl)] px-2.5 py-0.5 text-xs font-bold text-brand-ink">{total} {W.many}</span>
          </div>
          <ul ref={strip} role="tablist" className="no-scrollbar relative -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:px-0">
            {faculties.map((f) => {
              const active = !query && tab === f;
              const Icon = ICON(f);
              return (
                <li key={f} className="shrink-0">
                  <button
                    role="tab"
                    aria-selected={active}
                    onClick={() => choose(f)}
                    className={`group relative isolate flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-semibold transition-colors lg:py-2.5 ${
                      active ? "text-on-brand" : "border border-line bg-white text-ink hover:border-[var(--hl)]/70 hover:text-brand lg:border-white lg:bg-white/80 lg:shadow-[0_1px_2px_rgba(10,20,50,0.05)] lg:hover:bg-white"
                    }`}
                  >
                    {active && <motion.span layoutId="faculty-pill" className="absolute inset-0 -z-10 rounded-xl bg-brand shadow-[0_12px_24px_-14px_color-mix(in_srgb,var(--brand)_80%,transparent)]" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${active ? "bg-[var(--hl)] text-brand-ink" : "bg-brand-soft text-brand group-hover:bg-[var(--hl)]/30"}`}>
                      <Icon aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <span className={`flex-1 whitespace-nowrap lg:whitespace-normal lg:leading-snug ${label(f).length > 30 ? "lg:text-[0.8125rem] lg:tracking-tight" : ""}`}>{label(f)}</span>
                    {counts.get(f) ? <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${active ? "bg-white/20 text-white" : "bg-brand-soft text-brand"}`}>{counts.get(f)}</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </LayoutGroup>

      {/* ---------- results ---------- */}
      <div className="min-w-0">
        {/* toolbar */}
        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-3 shadow-[0_1px_2px_rgba(10,20,50,0.04)] sm:flex-row sm:items-center">
          <label className="relative block flex-1">
            <span className="sr-only">Search all {W.many}</span>
            <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setLevel("All");
              }}
              placeholder={`Search all ${total} ${W.many} or eligibility…`}
              className="min-h-11 w-full rounded-xl bg-surface-alt pl-10 pr-10 text-sm outline-none transition-[box-shadow,background-color] focus:bg-white focus:ring-4 focus:ring-brand/15"
            />
            {q && (
              <button type="button" onClick={() => setQ("")} className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:text-ink">
                <X aria-hidden="true" className="h-4 w-4" />
                <span className="sr-only">Clear search</span>
              </button>
            )}
          </label>
          {levels.length > 2 && (
            <div role="group" aria-label="Filter by level" className="flex gap-1 rounded-xl bg-surface-alt p-1">
              {levels.map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={level === l}
                  onClick={() => setLevel(l)}
                  className={`min-h-10 rounded-lg px-3.5 text-sm font-semibold transition-colors ${level === l ? "bg-white text-brand shadow-sm" : "text-muted hover:text-ink"}`}
                >
                  {l}
                </button>
              ))}
            </div>
          )}
        </div>

        <p className="mt-4 text-sm text-muted" aria-live="polite">
          {query ? (
            <>
              <strong className="text-ink">{filtered.length}</strong> result{filtered.length === 1 ? "" : "s"} for “{q}”
            </>
          ) : (
            <>
              {wording ? (
                <>
                  <strong className="text-ink">{filtered.length}</strong> {Many} Offered
                </>
              ) : (
                <>
                  <strong className="text-ink">{filtered.length}</strong> courses in {label(tab)}
                </>
              )}
            </>
          )}
        </p>

        {/* general UG eligibility – progressive disclosure */}
        {ugEligibility && !query && tab === (ugEligibility.faculty ?? items[0]?.faculty) && (
          <details className="group mt-4 overflow-hidden rounded-2xl border border-brand/15 bg-brand-soft/50">
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand">
                <Info aria-hidden="true" className="h-4 w-4" />
              </span>
              <span className="flex-1">
                <span className="block text-sm font-semibold text-ink">{ugEligibility.heading}</span>
                <span className="block text-xs text-muted">{ugEligibility.gceALevel ? "Nationality, age, qualifying examination, GCE A-level and IB requirements" : "General eligibility for undergraduate admission"}</span>
              </span>
              <ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 text-brand transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-4 border-t border-brand/10 bg-white px-5 py-5 text-sm leading-relaxed text-muted">
              <ul className="list-disc space-y-1 pl-5">
                {ugEligibility.text.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              {ugEligibility.qualifyingExamination && (
                <div>
                  <p className="font-semibold text-ink">QUALIFYING EXAMINATION</p>
                  <p className="mt-1 whitespace-pre-line">{ugEligibility.qualifyingExamination}</p>
                </div>
              )}
              {ugEligibility.gceALevel && (
                <div>
                  <p className="font-semibold text-ink">GCE A-level</p>
                  <p className="mt-1">{ugEligibility.gceALevel}</p>
                </div>
              )}
              {ugEligibility.internationalBaccalaureate && (
              <div>
                <p className="font-semibold text-ink">International Baccalaureate DIPLOMA/CERTIFICATE</p>
                <p className="mt-1">{ugEligibility.internationalBaccalaureate.text}</p>
                <div className="mt-3 overflow-x-auto rounded-xl border border-line">
                  <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
                    <thead className="bg-surface-alt">
                      <tr>
                        {Object.keys(ugEligibility.internationalBaccalaureate.table[0] ?? {}).map((h) => (
                          <th key={h} className="px-3 py-2 font-semibold text-ink">
                            {h === "program" ? "Program" : h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {ugEligibility.internationalBaccalaureate.table.map((row, i) => (
                        <tr key={i} className="border-t border-line">
                          {Object.values(row).map((v, j) => (
                            <td key={j} className="px-3 py-2 align-top">
                              {v}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              )}
              {ugEligibility.note && (
                <div>
                  <p className="font-semibold text-ink">NOTE</p>
                  <p className="mt-1 whitespace-pre-line">{Array.isArray(ugEligibility.note) ? ugEligibility.note.join("\n") : ugEligibility.note}</p>
                </div>
              )}
            </div>
          </details>
        )}

        {/* course groups */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={`${query ? "q" : tab}-${level}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="mt-6 space-y-8">
            {[...groups.entries()].map(([section, courses]) => {
              const { title, duration } = query ? { title: section, duration: null } : splitSection(section);
              return (
                <div key={section}>
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-semibold text-ink">{title}</h3>
                    {duration && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--hl)]/25 px-2.5 py-0.5 text-xs font-semibold text-brand-ink">
                        <Clock aria-hidden="true" className="h-3 w-3" /> {duration}
                      </span>
                    )}
                    <span className="ml-auto text-xs font-medium text-muted">{courses.length} {W.many}</span>
                  </div>
                  {pgHighlight && !query && tab === pgFaculty && (pgHighlight.section ?? Many) === section && <PgHighlightCard data={pgHighlight} />}
                  <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
                    {courses.map((c, i) => {
                      const id = `${c.faculty}-${c.title}-${i}`;
                      const isOpen = open === id;
                      const split = splitTitle(c.title);
                      const { name } = split;
                      const degree = c.degree ?? split.degree;
                      return (
                        <li
                          key={id}
                          className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-white transition-[border-color,box-shadow,transform] duration-300 ${
                            isOpen
                              ? "border-[var(--hl)] shadow-[0_24px_48px_-30px_rgba(10,20,50,0.45)] sm:col-span-2 xl:col-span-3"
                              : "border-line hover:-translate-y-0.5 hover:border-[var(--hl)]/70"
                          }`}
                        >
                          {/* yellow accent rule */}
                          <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 origin-left bg-[var(--hl)] transition-transform duration-500 ${isOpen ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
                          <div className="flex flex-1 flex-col p-4 pb-3">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                                {degree && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold tracking-wide text-brand">
                                    <GraduationCap aria-hidden="true" className="h-3 w-3" />
                                    {degree}
                                  </span>
                                )}
                                {c.partTime && <span className="rounded-full bg-surface-alt px-2 py-0.5 text-xs font-semibold text-muted">Part time</span>}
                                {/second shift/i.test(c.section ?? "") && <span className="rounded-full bg-surface-alt px-2 py-0.5 text-xs font-semibold text-muted">Second shift</span>}
                                {c.isNew && <span className="rounded-full bg-[var(--hl)] px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-brand-ink">New</span>}
                              </div>
                              {/* closed card: duration top-right (full details show in the tiles when opened) */}
                              {c.duration && !isOpen && (
                                <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-muted">
                                  <Clock aria-hidden="true" className="h-3.5 w-3.5 text-brand" />
                                  <span className="capitalize">{c.duration}</span>
                                </span>
                              )}
                            </div>
                            <p title={c.title} className={`mt-2 font-display font-medium leading-[1.45] text-ink sm:mt-3 ${compactCards ? "text-[0.78125rem] tracking-tight lg:text-[0.90625rem] lg:font-semibold" : name.length > 70 ? "text-[0.78125rem] tracking-tight" : name.length > 56 ? "text-[0.8125rem]" : "text-[0.9375rem]"} ${isOpen ? "" : `${name.length > 56 ? "line-clamp-3" : "line-clamp-2"} sm:min-h-[2.75rem]`}`}>
                              {name}
                            </p>
                            <AnimatePresence initial={false}>
                              {isOpen && (
                                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                                  {(c.duration || c.fees || c.feesForeign) && (
                                    <dl className={`mt-3 grid gap-2.5 ${feeLabels && !c.fees !== !c.feesForeign && !plainFeeLabel(c.faculty) && !c.feesFor ? "sm:grid-cols-2 lg:grid-cols-[auto_auto_minmax(0,1fr)]" /* long label, one fee tile (TRP): it takes the room the short tiles do not need */ : [c.duration, c.fees, c.feesForeign].filter(Boolean).length >= 3 ? "sm:grid-cols-2 lg:grid-cols-4" : [c.duration, c.fees, c.feesForeign].filter(Boolean).length === 1 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
                                      {[
                                        { t: "Degree Level", v: c.levelLabel ?? LEVEL_LABEL[LEVEL_OF(c)] ?? LEVEL_OF(c), Icon: GraduationCap },
                                        { t: "Duration", v: c.duration, Icon: Clock },
                                        { t: feeLabels?.domestic ? (plainFeeLabel(c.faculty) ? splitFeeLabel(feeLabels.domestic)[0] : c.feesFor ? `${splitFeeLabel(feeLabels.domestic)[0]} ${c.feesFor}` : feeLabels.domestic) : "Fees", v: c.fees, Icon: IndianRupee },
                                        { t: feeLabels?.foreign ?? "Foreign Nationals", v: c.feesForeign, note: common || feeLabels?.foreign ? undefined : "All-inclusive", Icon: Globe2 },
                                      ]
                                        .filter((m) => m.v)
                                        .map(({ t, v, Icon, note }: { t: string; v?: string; Icon: LucideIcon; note?: string }) => (
                                          <div key={t} className="flex items-start gap-3 rounded-xl border border-line bg-white p-3 shadow-[0_1px_2px_rgba(10,20,50,0.04)]">
                                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--hl)] text-brand-ink">
                                              <Icon aria-hidden="true" className="h-[1.125rem] w-[1.125rem]" />
                                            </span>
                                            <span className="min-w-0">
                                              <dt className="font-display text-sm font-semibold text-brand">
                                                {splitFeeLabel(t)[0]}
                                                {splitFeeLabel(t)[1] && <span className="mt-0.5 block font-sans text-xs font-medium leading-snug text-muted">{splitFeeLabel(t)[1]}</span>}
                                              </dt>
                                              <dd className="mt-0.5 text-sm font-medium capitalize text-ink">{v}</dd>
                                              {note && <dd className="text-xs text-muted">{note}</dd>}
                                            </span>
                                          </div>
                                        ))}
                                    </dl>
                                  )}
                                  {c.durationNote && <p className="mt-3 text-sm leading-relaxed text-muted">{c.durationNote}</p>}
                                  {c.profile?.overview && <p className={`mt-3 text-sm leading-relaxed ${overviewOnly ? "text-ink/80" : "text-muted"}`}>{c.profile.overview}</p>}
                                  {(c.qualifications || !(overviewOnly && c.profile?.overview)) && (
                                  <div className="mt-3 rounded-xl border-l-4 border-[var(--hl)] bg-[var(--hl-soft)] p-3.5">
                                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--hl-ink)]">Eligibility</p>
                                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink/80">
                                      {c.qualifications ?? c.eligibility ?? "Eligibility not published on the admissions page – ask a counsellor."}
                                    </p>
                                  </div>
                                  )}
                                  {c.profile && (
                                    <div className={`mt-3 grid gap-3 sm:grid-cols-2 ${[c.profile.careerPath?.length, c.profile.careers.length, c.profile.higherStudies.length].filter(Boolean).length === 3 ? "lg:grid-cols-3" : ""}`}>
                                      {[
                                        { t: "Career path", Icon: UserCog, items: c.profile.careerPath ?? [] },
                                        { t: "Placement opportunities", Icon: Briefcase, items: c.profile.careers },
                                        { t: "Higher studies", Icon: GraduationCap, items: c.profile.higherStudies },
                                      ].filter((b) => b.items.length).map(({ t, Icon, items }) => (
                                        <div key={t} className="rounded-xl border border-line bg-surface-alt/60 p-3.5">
                                          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand">
                                            <Icon aria-hidden="true" className="h-3.5 w-3.5" /> {t}
                                          </p>
                                          <ul className="mt-2 space-y-1.5 text-sm leading-snug text-ink/80">
                                            {items.map((x) => (
                                              <li key={x} className="flex gap-2">
                                                <span aria-hidden="true" className="mt-[0.45rem] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--hl)]" />
                                                {x}
                                              </li>
                                            ))}
                                          </ul>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                          {/* common-eligibility campuses (TRP) have no details toggle, so the USD fee sits on the card */}
                          {common && c.feesForeign && !c.profile && (
                            <p className="mx-4 mt-1 inline-flex w-fit items-center gap-1.5 rounded-lg bg-brand-soft px-2.5 py-1 text-xs text-ink">
                              <Globe2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-brand" />
                              <span>International fee:</span>
                              <span className="font-semibold">{c.feesForeign}</span>
                            </p>
                          )}
                          {!c.hideActions && (
                          <div className={`flex items-center gap-2 px-4 ${compactCards ? "pb-4 pt-1" : "bg-surface-alt/70 py-2"} ${compactCards ? (common && c.profile ? "justify-between" : "justify-start") : common && !c.profile ? "justify-end" : "justify-between"}`}>
                            {(!common || c.profile) && (
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              onClick={() => setOpen(isOpen ? null : id)}
                              className="inline-flex min-h-10 items-center gap-1 text-[0.8125rem] font-medium text-brand transition-colors hover:text-brand-ink"
                            >
                              {overviewOnly ? (isOpen ? "Close" : "Explore") : c.profile ? (isOpen ? "Hide details" : "View details") : isOpen ? "Hide eligibility" : "View eligibility"}
                              <ChevronDown aria-hidden="true" className={`h-3.5 w-3.5 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
                            </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEnquiry({ intent: "programme" })}
                              className="inline-flex min-h-10 items-center gap-1 rounded-full bg-[var(--hl)] px-4 text-[0.8125rem] font-semibold text-brand-ink transition-[filter,transform] hover:brightness-105 active:translate-y-px"
                            >
                              Enquire
                            </button>
                          </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">
                No {W.one} matches “{q}”. Try a shorter word such as “CSE”, “MBA” or “Design”.
              </div>
            )}
            {common && (
              <div className="rounded-2xl border border-brand/15 bg-brand-soft/50 p-5 sm:p-6">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand">
                  <Info aria-hidden="true" className="h-4 w-4" /> Eligibility – common for all departments
                </p>
                <dl className="mt-3 space-y-3 text-sm leading-relaxed">
                  {common.items.map((e) => (
                    <div key={e.label}>
                      <dt className="font-semibold text-ink">{e.label}</dt>
                      <dd className="mt-0.5 text-ink/80">{e.text}</dd>
                    </div>
                  ))}
                </dl>
                {common.note && <p className="mt-3 inline-block rounded-full bg-[var(--hl)]/30 px-3 py-1 text-xs font-semibold text-[var(--hl-ink)]">{common.note}</p>}
              </div>
            )}
            {!query && /^(LIBERAL|FLABS)/.test(tab) && flabsUgNote && <p className="text-sm text-muted">{flabsUgNote}</p>}
            {!query && notice && (
              <div className="flex items-start gap-4 rounded-2xl border border-brand/15 bg-brand-soft/50 p-5 sm:p-6">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--hl)] text-brand-ink">
                  <GraduationCap aria-hidden="true" className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-base font-semibold text-ink sm:text-lg">{notice.heading}</h3>
                  {notice.subheading && <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-brand">{notice.subheading}</p>}
                  <p className="mt-1.5 text-sm leading-relaxed text-ink/80">{notice.text}</p>
                  {notice.link && (
                    <p className="mt-2 text-sm leading-relaxed text-ink/80">
                      {notice.link.intro}{" "}
                      <a href={notice.link.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline underline-offset-2">
                        {notice.link.label}
                      </a>
                    </p>
                  )}
                </div>
              </div>
            )}
            {!query && /^(LIBERAL|FLABS)/.test(tab) && flabsStats?.items.length ? (
              <div className="on-dark relative mt-2 overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-brand to-[var(--brand-deep)] px-6 py-8 text-white sm:px-10">
                <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.14)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_right,black,transparent_70%)]" />
                <span aria-hidden="true" className="absolute -right-10 -top-14 h-40 w-40 rounded-full border-[1.25rem] border-[var(--hl)]/20" />
                <h3 className="relative text-center font-display text-lg font-semibold leading-snug sm:text-xl">
                  <span className="eyebrow mb-2 block text-[var(--hl)]">Placements</span>
                  {flabsStats.heading}
                </h3>
                <dl className="relative mt-6 grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4 lg:divide-x lg:divide-white/15">
                  {flabsStats.items.map((s) => (
                    <div key={s.label} className="flex flex-col-reverse justify-end text-center lg:px-4">
                      <dt className="mt-1.5 text-xs font-medium uppercase tracking-[0.12em] text-white/75 sm:text-[0.8125rem]">{s.label}</dt>
                      <dd className="font-display text-[1.875rem] font-semibold leading-none tracking-tight text-white sm:text-4xl">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

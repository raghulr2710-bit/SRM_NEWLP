"use client";

import Image from "next/image";
import { createElement, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { ArrowLeft, ArrowRight, Briefcase, Building2, Cpu, Languages, Leaf, Lightbulb, MapPin, Music2, Plane, Play, Quote, Sparkles, Users, type LucideIcon } from "lucide-react";
import { youTubeId } from "@/components/common/VideoEmbed";
import { AutoScrollRow } from "../AutoScrollRow";
import type { LiveImg } from "../types";

/** Easwari client pieces (state / pointer / scroll driven). Server sections pass plain data + children only. */

type Dir = "top" | "right" | "bottom" | "left";

function entryDir(e: { clientX: number; clientY: number }, el: HTMLElement): Dir {
  const r = el.getBoundingClientRect();
  const x = (e.clientX - r.left - r.width / 2) * (r.width > r.height ? r.height / r.width : 1);
  const y = (e.clientY - r.top - r.height / 2) * (r.height > r.width ? r.width / r.height : 1);
  const d = Math.round((Math.atan2(y, x) * (180 / Math.PI) + 180) / 90 + 3) % 4;
  return (["top", "right", "bottom", "left"] as const)[d];
}

const OFFSET: Record<Dir, { x: string; y: string }> = {
  top: { x: "0%", y: "-100%" },
  right: { x: "100%", y: "0%" },
  bottom: { x: "0%", y: "100%" },
  left: { x: "-100%", y: "0%" },
};

/**
 * Motion Studio: aceternity-components-direction-aware-hover.
 * Uniform photo tile; the caption panel slides in from the side the pointer entered
 * (and leaves the way it exits). Keyboard focus slides it up from the bottom; on
 * touch (no hover) captions are always visible; reduced motion = fade only.
 */
export function DirectionTile({ image, title, index }: { image: LiveImg; title: string; index: number }) {
  const reduce = useReducedMotion();
  const [state, setState] = useState<{ on: boolean; dir: Dir }>({ on: false, dir: "bottom" });
  const off = reduce ? { x: "0%", y: "0%" } : OFFSET[state.dir];
  return (
    <div
      tabIndex={0}
      onMouseEnter={(e) => setState({ on: true, dir: entryDir(e, e.currentTarget) })}
      onMouseLeave={(e) => setState({ on: false, dir: entryDir(e, e.currentTarget) })}
      onFocus={() => setState({ on: true, dir: "bottom" })}
      onBlur={() => setState({ on: false, dir: "bottom" })}
      className="group relative aspect-square overflow-hidden rounded-2xl bg-brand-soft outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-brand"
    >
      <Image
        src={image.src}
        alt={image.alt}
        fill
        sizes="(min-width:1024px) 22vw, (min-width:640px) 30vw, 46vw"
        className="object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.06]"
      />
      <span aria-hidden="true" className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 font-display text-xs font-semibold text-brand backdrop-blur-sm">
        {String(index + 1).padStart(2, "0")}
      </span>
      <motion.div
        initial={false}
        animate={state.on ? { x: "0%", y: "0%", opacity: 1 } : { ...off, opacity: 0 }}
        transition={{ duration: reduce ? 0.2 : 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 flex items-end bg-gradient-to-t from-[var(--brand-deep)]/90 via-[var(--brand-deep)]/45 to-transparent p-3 sm:p-4 [@media(hover:none)]:transform-none! [@media(hover:none)]:opacity-100!"
      >
        <h3 className="border-l-[3px] border-[var(--hl)] pl-2.5 font-display text-sm font-semibold leading-snug text-white sm:text-base">{title}</h3>
      </motion.div>
    </div>
  );
}

/**
 * Motion Studio: aceternity-components-card-spotlight.
 * A soft maroon radial spotlight follows the pointer inside the card.
 */
export function SpotlightCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--sx", `${e.clientX - r.left}px`);
    el.style.setProperty("--sy", `${e.clientY - r.top}px`);
  };
  return (
    <div ref={ref} onPointerMove={move} className={`group relative overflow-hidden ${className}`} style={{ "--sx": "50%", "--sy": "0%" } as CSSProperties}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 [background:radial-gradient(260px_circle_at_var(--sx)_var(--sy),color-mix(in_srgb,var(--brand)_14%,transparent),transparent_70%)]"
      />
      <div className="relative h-full">{children}</div>
    </div>
  );
}

/**
 * Motion Studio: aceternity-components-3d-card.
 * Subtle pointer tilt (max ~8deg) with the inner logo lifted on the Z axis.
 * Static for touch and reduced motion.
 */
export function TiltCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 180, damping: 18 });
  const sry = useSpring(ry, { stiffness: 180, damping: 18 });
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 16);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 16);
  };
  const reset = () => {
    rx.set(0);
    ry.set(0);
  };
  return (
    <div className="h-full [perspective:900px]">
      <motion.div onPointerMove={move} onPointerLeave={reset} style={{ rotateX: srx, rotateY: sry, transformStyle: "preserve-3d" }} className={className}>
        {children}
      </motion.div>
    </div>
  );
}

/** Pill tabs shared by the partner logos and the student life gallery. */
function PillTabs({ tabs, active, onPick, label, counts }: { tabs: string[]; active: string; onPick: (t: string) => void; label: string; counts?: number[] }) {
  return (
    <div role="tablist" aria-label={label} className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:justify-center">
      {tabs.map((t, i) => {
        const on = t === active;
        return (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onPick(t)}
            className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--hl)] ${
              on ? "border-transparent bg-brand text-white" : "border-line bg-white text-ink hover:border-brand/40"
            }`}
          >
            {t}
            {counts && <span className={`rounded-full px-1.5 text-xs tabular-nums ${on ? "bg-[var(--hl)] text-brand-ink" : "bg-brand-soft text-brand"}`}>{counts[i]}</span>}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Partner logos by category. Every logo file is the same padded 480 × 200 canvas,
 * so the cards line up at one size whatever the logo's shape.
 */
export function PartnerLogoTabs({ groups }: { groups: { title: string; items: { name: string; logo: LiveImg }[] }[] }) {
  const [tab, setTab] = useState(groups[0]?.title ?? "");
  const reduce = useReducedMotion();
  const cur = groups.find((g) => g.title === tab) ?? groups[0];
  if (!cur) return null;
  return (
    <div className="mt-10 lg:mt-12">
      <div className="flex justify-center">
        <PillTabs tabs={groups.map((g) => g.title)} active={cur.title} onPick={setTab} label="Partner categories" counts={groups.map((g) => g.items.length)} />
      </div>
      <ul role="tabpanel" aria-label={cur.title} className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-6">
        {cur.items.map((p, i) => (
          <motion.li
            key={cur.title + p.name}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: Math.min(i, 12) * 0.025, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center rounded-2xl border border-line bg-white p-3 shadow-[0_18px_40px_-34px_rgba(60,10,20,0.45)] transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[var(--hl)] sm:p-4"
          >
            <span className="relative block aspect-[12/5] w-full">
              <Image src={p.logo.src} alt={p.logo.alt} fill sizes="(min-width:1280px) 180px, (min-width:640px) 30vw, 45vw" className="object-contain" />
            </span>
            <span aria-hidden="true" className="mt-2 block h-0.5 w-6 rounded-full bg-[var(--hl)]" />
            <p className="mt-1.5 text-center text-xs font-medium leading-snug text-muted sm:text-[0.8125rem]">{p.name}</p>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

type GalleryItem = LiveImg & { title: string; tag?: string };

function GalleryCard({ it }: { it: GalleryItem }) {
  return (
    <figure className="group relative h-60 overflow-hidden rounded-2xl bg-brand-soft shadow-[0_18px_36px_-26px_rgba(60,10,20,0.6)] sm:h-72 lg:h-80" style={{ aspectRatio: `${Math.min(Math.max(it.width / it.height, 0.75), 1.6)}` }}>
      <Image src={it.src} alt={it.alt} fill sizes="(min-width:1024px) 520px, 80vw" className="object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--brand-deep)]/80 via-transparent to-transparent" />
      <figcaption className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-1.5 p-4">
        {it.tag && <span className="rounded-full bg-[var(--hl)] px-2.5 py-0.5 text-xs font-semibold text-brand-ink">{it.tag}</span>}
        <span className="font-display text-base font-semibold leading-snug text-white drop-shadow sm:text-lg">{it.title}</span>
      </figcaption>
    </figure>
  );
}

/**
 * Student life: "All" plus one tab per category (the photo's tag, first-seen order).
 * Four or more photos run in the shared auto-scrolling row with arrows (same as the
 * other landing pages); smaller categories sit in a centred static row.
 */
export function CampusTabs({ items }: { items: GalleryItem[] }) {
  const ALL = "All";
  const tags = [ALL, ...new Set(items.map((it) => it.tag ?? "Campus"))];
  const [tab, setTab] = useState(ALL);
  const shown = tab === ALL ? items : items.filter((it) => (it.tag ?? "Campus") === tab);
  return (
    <div>
      <PillTabs tabs={tags} active={tab} onPick={setTab} label="Student life categories" counts={tags.map((t) => (t === ALL ? items.length : items.filter((it) => (it.tag ?? "Campus") === t).length))} />
      <div role="tabpanel" aria-label={tab} className="mt-4 sm:mt-5">
        {shown.length >= 4 ? (
          <AutoScrollRow key={tab} label={`${tab} photos`}>
            {shown.map((it) => (
              <GalleryCard key={it.src} it={it} />
            ))}
          </AutoScrollRow>
        ) : (
          <ul key={tab} className="no-scrollbar flex gap-5 overflow-x-auto py-3 sm:justify-center">
            {shown.map((it) => (
              <li key={it.src} className="shrink-0">
                <GalleryCard it={it} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/**
 * Motion Studio: aceternity-components-timeline (scroll beam).
 * Vertical rail that fills in maroon → yellow as the list scrolls through view.
 * Reduced motion shows the rail fully filled.
 */
export function TimelineRail({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 55%"] });
  const scaleY = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <div ref={ref} className={`relative ${className}`}>
      <span aria-hidden="true" className="absolute bottom-6 left-[1.375rem] top-6 w-0.5 -translate-x-1/2 rounded-full bg-line" />
      <motion.span
        aria-hidden="true"
        style={{ scaleY: reduce ? 1 : scaleY }}
        className="absolute bottom-6 left-[1.375rem] top-6 w-0.5 origin-top -translate-x-1/2 rounded-full bg-gradient-to-b from-brand to-[var(--hl-deep)]"
      />
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Testimonials – Motion Studio: aceternity-components-animated-       */
/* testimonials (one story at a time, slide + word reveal, arrows,      */
/* avatar dots, auto-advance that pauses on hover / focus).             */
/* ------------------------------------------------------------------ */

type Story = { name: string; line2: string; line3: string; quote?: string; photo?: LiveImg | null };

export function QuoteSlider({ items, interval = 6500 }: { items: Story[]; interval?: number }) {
  const [[active, dir], setState] = useState<[number, number]>([0, 1]);
  const [hold, setHold] = useState(false);
  const reduce = useReducedMotion();
  const n = items.length;
  const go = (d: number) => setState(([a]) => [(a + d + n) % n, d]);
  const to = (i: number) => setState(([a]) => [i, i >= a ? 1 : -1]);
  useEffect(() => {
    if (hold || reduce || n < 2) return;
    const t = window.setTimeout(() => setState(([a]) => [(a + 1) % n, 1]), interval);
    return () => window.clearTimeout(t);
  }, [active, hold, reduce, n, interval]);
  const cur = items[active];
  if (!cur) return null;
  const words = (cur.quote ?? "").split(" ");

  return (
    <div
      className="mx-auto max-w-5xl"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
    >
      <div className="relative overflow-hidden rounded-[2rem] border border-line bg-white shadow-[0_40px_80px_-50px_rgba(60,10,20,0.55)]">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.figure
            key={active}
            custom={dir}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: dir * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir * -40 }}
            transition={{ duration: reduce ? 0.15 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-[minmax(0,1fr)] md:min-h-[20rem] md:grid-cols-[17rem_minmax(0,1fr)]"
            aria-live="polite"
          >
            {/* person */}
            <figcaption className="relative flex flex-col items-center justify-center gap-3 overflow-hidden bg-gradient-to-br from-brand to-[var(--brand-deep)] px-6 py-8 text-center text-white">
              <span aria-hidden="true" className="absolute inset-0 opacity-[0.08] [background-image:repeating-linear-gradient(135deg,white_0_1px,transparent_1px_14px)]" />
              <span aria-hidden="true" className="absolute -bottom-14 -left-14 h-40 w-40 rounded-full border-[1.25rem] border-[var(--hl)]/20" />
              {cur.photo && (
                <span className="relative h-28 w-28 overflow-hidden rounded-full bg-brand-soft ring-4 ring-[var(--hl)] ring-offset-4 ring-offset-transparent">
                  <Image src={cur.photo.src} alt={cur.photo.alt} fill sizes="112px" className="object-cover object-top" />
                </span>
              )}
              <span className="relative mt-1 block font-display text-xl font-semibold leading-tight">{cur.name}</span>
              {cur.line2 && <span className="relative block text-sm leading-snug text-white/80">{cur.line2}</span>}
              {cur.line3 && <span className="relative block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--hl)]">{cur.line3}</span>}
            </figcaption>
            {/* quote */}
            <div className="relative flex flex-col justify-center p-6 sm:p-10">
              <Quote aria-hidden="true" className="absolute right-6 top-6 h-14 w-14 text-[var(--hl)]/35 sm:right-8 sm:top-8" strokeWidth={1.25} />
              <blockquote className="relative font-display text-xl italic leading-relaxed text-ink sm:text-2xl">
                <p>
                  “
                  {words.map((w, i) => (
                    <motion.span
                      key={i}
                      initial={reduce ? false : { filter: "blur(6px)", opacity: 0, y: 4 }}
                      animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, ease: "easeOut", delay: reduce ? 0 : 0.015 * i }}
                      className="inline-block"
                    >
                      {w}&nbsp;
                    </motion.span>
                  ))}
                  ”
                </p>
              </blockquote>
            </div>
          </motion.figure>
        </AnimatePresence>
      </div>

      {/* controls */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2" role="group" aria-label="Choose testimonial">
          {items.map((t, i) => (
            <button
              key={t.name}
              type="button"
              onClick={() => to(i)}
              aria-current={i === active ? "true" : undefined}
              className={`relative h-11 w-11 cursor-pointer overflow-hidden rounded-full bg-brand-soft transition-[transform,box-shadow,opacity] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--hl)] ${i === active ? "scale-105 ring-[3px] ring-[var(--hl)]" : "opacity-60 ring-1 ring-line hover:opacity-100"}`}
            >
              {t.photo && <Image src={t.photo.src} alt="" fill sizes="44px" className="object-cover object-top" />}
              <span className="sr-only">Show testimonial from {t.name}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <p className="font-display text-sm font-semibold tabular-nums text-muted">
            <span className="text-ink">{String(active + 1).padStart(2, "0")}</span> / {String(n).padStart(2, "0")}
          </p>
          {([[-1, ArrowLeft, "Previous testimonial"], [1, ArrowRight, "Next testimonial"]] as const).map(([d, Icon, l]) => (
            <button
              key={l}
              type="button"
              onClick={() => go(d)}
              className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-line bg-white text-ink shadow-sm transition-[background-color,color,transform] hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--hl)] active:scale-95"
            >
              <Icon aria-hidden="true" className="h-5 w-5" />
              <span className="sr-only">{l}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Why – Motion Studio: motion-examples tab-select + aceternity tabs:   */
/* every reason visible as a selectable card; the active one shows its  */
/* photo large (crossfade) and a progress bar while it auto-advances.   */
/* ------------------------------------------------------------------ */

const WHY_ICON = (t: string): LucideIcon =>
  /language/i.test(t)
    ? Languages
    : /excellence/i.test(t)
      ? Cpu
      : /chennai|located|city/i.test(t)
    ? MapPin
    : /infrastructure|lab/i.test(t)
      ? Building2
      : /abroad|semester|international/i.test(t)
        ? Plane
        : /vibrant|culture|campus life/i.test(t)
          ? Music2
          : /green|eco/i.test(t)
            ? Leaf
            : /placement|mnc|career/i.test(t)
              ? Briefcase
              : /club|student/i.test(t)
                ? Users
                : /innovation|start|research/i.test(t)
                  ? Lightbulb
                  : Sparkles;

type WhyItem = { title: string; image: LiveImg | null; videoUrl?: string };

/** Click-to-play YouTube tile for the Why panel: thumbnail first, player only after a click. */
function WhyVideo({ url, title, onPlay }: { url: string; title: string; onPlay: () => void }) {
  const id = youTubeId(url);
  const [playing, setPlaying] = useState(false);
  const [thumb, setThumb] = useState(id ? `https://i.ytimg.com/vi/${id}/maxresdefault.jpg` : "");
  const toHq = () => setThumb((t) => (t.includes("hqdefault") ? t : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`));
  if (!id) return null;
  if (playing)
    return (
      <iframe
        className="absolute inset-0 h-full w-full bg-black"
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  return (
    <button
      type="button"
      onClick={() => {
        setPlaying(true);
        onPlay();
      }}
      className="group absolute inset-0 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[var(--hl)]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- remote YouTube thumbnail with fallback */}
      <img
        src={thumb}
        alt=""
        loading="lazy"
        onLoad={(e) => e.currentTarget.naturalWidth < 200 && toHq()}
        onError={toHq}
        className="absolute inset-0 h-full w-full scale-[1.02] object-cover transition-transform duration-700 group-hover:scale-[1.06]"
      />
      <span className="absolute inset-0 z-10 flex items-center justify-center">
        <span aria-hidden="true" className="absolute h-24 w-24 rounded-full border border-white/60 transition-transform duration-500 group-hover:scale-110" />
        <span className="relative flex h-[4.25rem] w-[4.25rem] items-center justify-center rounded-full bg-[var(--hl)] text-brand-ink shadow-lg transition-transform duration-300 group-hover:scale-105">
          <Play aria-hidden="true" className="ml-1 h-7 w-7 fill-current" />
        </span>
      </span>
      <span className="sr-only">Play video: {title}</span>
    </button>
  );
}

export function WhyShowcase({ items, interval = 4500 }: { items: WhyItem[]; interval?: number }) {
  const [active, setActive] = useState(0);
  const [hold, setHold] = useState(false);
  const [videoOn, setVideoOn] = useState(false);
  const reduce = useReducedMotion();
  const n = items.length;
  const pick = (i: number) => {
    if (i !== active) setVideoOn(false);
    setActive(i);
  };
  useEffect(() => {
    if (hold || videoOn || reduce || n < 2) return;
    const t = window.setTimeout(() => setActive((a) => (a + 1) % n), interval);
    return () => window.clearTimeout(t);
  }, [active, hold, videoOn, reduce, n, interval]);
  const cur = items[active];
  if (!cur) return null;

  return (
    <div
      className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-stretch lg:gap-8"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
    >
      {/* reasons – always visible */}
      <ul className="order-2 grid grid-cols-2 gap-2.5 sm:gap-3 lg:order-1" aria-label="Reasons to choose SRM Easwari, Chennai">
        {items.map((it, i) => {
          const on = i === active;
          const Icon = WHY_ICON(it.title);
          return (
            <li key={it.title}>
              <button
                type="button"
                onClick={() => pick(i)}
                onMouseEnter={() => pick(i)}
                aria-pressed={on}
                className={`group relative flex h-full min-h-[4.75rem] w-full cursor-pointer items-center gap-3 overflow-hidden rounded-2xl border p-3 text-left transition-[background-color,border-color,color,box-shadow] duration-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--hl)] sm:min-h-[5.5rem] sm:gap-4 sm:p-4 ${
                  on ? "border-transparent bg-gradient-to-br from-brand to-[var(--brand-deep)] text-white shadow-[0_18px_36px_-22px_rgba(60,10,20,0.7)]" : "border-line bg-white text-ink hover:border-[var(--hl)]"
                }`}
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors sm:h-11 sm:w-11 ${on ? "bg-[var(--hl)] text-brand-ink" : "bg-brand-soft text-brand group-hover:bg-[var(--hl)]/30"}`}>
                  <Icon aria-hidden="true" className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className={`block font-display text-xs font-semibold tracking-[0.12em] ${on ? "text-[var(--hl)]" : "text-brand/60"}`}>{String(i + 1).padStart(2, "0")}</span>
                  <span className="block text-[0.8125rem] font-semibold leading-snug sm:text-[0.95rem]">{it.title}</span>
                </span>
                {on && !reduce && !hold && !videoOn && (
                  <motion.span
                    key={`p${active}`}
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-1 origin-left bg-[var(--hl)]"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: interval / 1000, ease: "linear" }}
                  />
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {/* active photo */}
      <div className="relative order-1 aspect-[4/3] overflow-hidden rounded-3xl bg-brand-soft shadow-[0_40px_80px_-50px_rgba(60,10,20,0.7)] lg:order-2 lg:aspect-auto lg:min-h-[24rem]">
        <AnimatePresence initial={false}>
          <motion.div
            key={cur.image?.src ?? cur.videoUrl ?? cur.title}
            className="absolute inset-0"
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0.15 : 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            {cur.image ? (
              <Image src={cur.image.src} alt={cur.image.alt} fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
            ) : cur.videoUrl ? (
              <WhyVideo url={cur.videoUrl} title={cur.title} onPlay={() => setVideoOn(true)} />
            ) : (
              <WhyPlaceholder title={cur.title} />
            )}
          </motion.div>
        </AnimatePresence>
        {!videoOn && (
          <>
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--brand-deep)]/85 via-transparent to-transparent" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-6 left-0 w-1.5 rounded-r-full bg-[var(--hl)]" />
          </>
        )}
        <div className={`pointer-events-none absolute inset-x-5 bottom-5 text-white transition-opacity ${videoOn ? "opacity-0" : ""}`} aria-live="polite">
          <p className="font-display text-sm font-semibold tracking-[0.14em] text-[var(--hl)]">
            {String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
          </p>
          <p className="mt-1 font-display text-xl font-semibold leading-snug sm:text-2xl">{cur.title}</p>
        </div>
      </div>
    </div>
  );
}

/** Branded stand-in for a reason whose photo has not been supplied yet. */
function WhyPlaceholder({ title }: { title: string }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-brand to-[var(--brand-deep)]">
      {createElement(WHY_ICON(title), { "aria-hidden": true, className: "h-28 w-28 text-[var(--hl)]/80", strokeWidth: 1.25 })}
    </div>
  );
}

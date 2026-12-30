/**
 * Content contract for a "live" landing page (src/data/live/<key>.json).
 * Text comes verbatim from the institution's live registration site; optional
 * sections are simply omitted (the template hides them).
 */

export type LiveImg = { src: string; alt: string; width: number; height: number };

/** Course details from a client course guide. careers = placement opportunities. */
export interface CourseProfile {
  overview: string;
  careerPath?: string[];
  careers: string[];
  higherStudies: string[];
}

export interface LiveStat {
  value: string; // "5700+", "A++", "55 LPA"
  label: string;
}

/** Postgraduate admissions + stipend highlight with a PDF download (Ramapuram M.Tech.) */
export interface PgHighlightData {
  /** course section (programmes.items[].section) the card sits on top of */
  section: string | null;
  /** faculty tab that holds the section (needed when several faculties share a section name, or section is null) */
  faculty?: string;
  heading: string;
  /** second line of the closed row */
  summary: string;
  stipendLabel: string;
  stipends: { amount: string; label: string; text: string }[];
  note: string;
  /** public Google Drive file ("Anyone with the link"), opened in a popup; no button until driveId is set */
  pdf: {
    driveId?: string;
    title: string;
    label: string;
    /** popup without its Download button */
    viewOnly?: boolean;
  };
  eligibility: { heading: string; text: string };
  hero: { title: string; text: string };
}

export interface LiveData {
  sourceUrl: string;
  meta: {
    /** Short institution name for eyebrows / aria labels, e.g. "SRM IST, Ramapuram". */
    shortName: string;
    /** Tab + header label for the "why" section, e.g. "Why SRM". */
    whyLabel: string;
    /** Title of the promo video, e.g. "SRM IST Ramapuram Campus". */
    videoTitle?: string;
  };
  hero: {
    /** Exactly two lines; line 2 renders in the brand colour. */
    headline: [string, string];
    /** Sub-line under the headline, e.g. "Registrations Open for 2027". */
    button: string;
    /** Optional hero paragraph shown under the headline (replaces the `button` sub-line). */
    text?: string;
    /** Pill above the headline and form-card title, e.g. "Admissions Open 2027". */
    formHeading: string;
    /** Looping scholarship cards under the hero buttons (TRP). value = big figure; a globe icon shows when absent. */
    scholarships?: { heading: string; items: { value?: string; title: string; text: string }[] };
  };
  logo: LiveImg;
  rankings?: {
    heading: string;
    items: { title?: string; text: string; badge: LiveImg | null; body: string }[]; // body = issuing body, e.g. "NAAC"
  };
  /** poster = optional local HD thumbnail (when YouTube has no HD one) */
  promo?: { heading: string; text: string; videoUrl?: string; poster?: string };
  /** Exactly 3 figures each for the two blue bands (placements / academics). */
  stats1?: LiveStat[];
  stats2?: LiveStat[];
  /** Milestone row (auto-looping). icon = lucide name from MILESTONE_ICONS in LiveMotion.tsx. */
  facts?: (LiveStat & { icon?: string })[];
  /** Optional heading/intro above the facts (where the campus design shows one). */
  factsHeading?: { eyebrow?: string; heading: string; intro?: string };
  /** Student + institutional achievements: headline figures and a few highlight cards. */
  achievements?: { heading: string; intro?: string; stats?: LiveStat[]; itemsHeading?: string; items: { tag?: string; title: string; text: string }[] };
  /** Research & Innovation stat tiles (TRP). */
  research?: { eyebrow?: string; heading: string; intro?: string; stats: (LiveStat & { icon?: string })[] };
  /** International admissions + fee structure (Ramapuram) */
  international?: LiveInternational;
  /** Highlight banners rebuilt as text (only if the site has such banners). */
  highlightSlides?: {
    parts: { text: string; big?: boolean; accent?: boolean; value?: number; suffix?: string }[];
    image: LiveImg; // transparent cut-out preferred
    logo?: boolean; // badge/logo image: rendered smaller, centred
  }[];
  programmes: {
    heading: string;
    ugEligibility?: unknown; // see UgEligibility in LiveCourses.tsx (optional)
    flabsUgNote?: string;
    /** info box under the course list on every faculty tab (e.g. Ramapuram's Minor Degree Program) */
    notice?: ProgrammeNotice;
    pgHighlight?: PgHighlightData;
    lateralEntry?: {
      eligibility: string;
      programmes: string[];
      degreeLabel?: string;
      /** line shown on every lateral-entry card, e.g. how the remaining years are counted */
      durationNote?: string;
      /** per-programme details, keyed by the programme title */
      profiles?: Record<string, { duration?: string; fees?: string; profile?: CourseProfile }>;
    };
    /** one eligibility block per faculty tab (key = faculty); cards in that tab then show no "View eligibility" */
    commonEligibility?: Record<string, { items: { label: string; text: string }[]; note?: string }>;
    items: {
      faculty: string; // grouping in the sidebar, e.g. "ENGINEERING PROGRAMME"
      section: string | null; // sub-heading inside a faculty, e.g. "UNDERGRADUATE COURSES (DURATION 4 YEARS)"
      title: string; // "B.Tech - Civil Engineering"
      eligibility: string | null;
      lateralEntry: boolean;
      partTime: boolean;
      level: "UG" | "PG" | "Diploma" | "PhD" | string;
      /** course profile from a client course guide: overview, placement roles, higher-study options */
      profile?: CourseProfile;
      /** e.g. "4 years", "3 years 6 months" */
      duration?: string;
      /** Optional fourth-year honours information. */
      durationNote?: string;
      /** formatted, e.g. "₹2,50,000" */
      fees?: string;
      /** marked "New Course" in the client's course & fee list */
      isNew?: boolean;
      hideActions?: boolean;
    }[];
  };
  /** heading/intro default to "Steps to follow"; icons = names from STEP_ICON_SET in LiveMotion.tsx */
  steps?: { items: string[]; heading?: string; intro?: string; icons?: string[] };
  madeSimple?: { heading: string; subheading: string; items: string[] }; // "Title – detail"
  /** videoUrl (YouTube) is shown in place of the photo where a site supports it (Easwari). */
  why?: { heading: string; intro?: string; items: { title: string; image: LiveImg | null; videoUrl?: string }[] };
  /** groups = further partner logos by category, shown as tabs under the cards. */
  collaborations?: {
    heading: string;
    intro?: string;
    items: { name: string; logo: LiveImg | null }[];
    groups?: { title: string; items: { name: string; logo: LiveImg }[] }[];
  };
  placements?: {
    heading: string;
    cards?: { title: string; text: string }[];
    /** Faculty-level placement figures (e.g. FLABS), shown as a panel under the cards. */
    facultyStats?: { heading: string; items: { value: string; label: string }[] };
    profiles?: {
      name: string;
      batch?: string;
      department?: string;
      ctc?: string;
      company?: string;
      photo: LiveImg | null;
      companyLogo?: LiveImg | null;
    }[];
  };
  recruiters?: { heading: string; logos: { name: string; logo: LiveImg | null }[] };
  ctaHeading: string;
  /** Optional student cut-out shown on the closing CTA band (ratio = "w / h"). */
  ctaStudent?: { src: string; ratio: string };
  /** videos = extra campus-life video links (YouTube plays inline; others open in a new tab). */
  /** autoScroll = photos only (no titles), in a single auto-scrolling row instead of the accordion. */
  campus?: { heading: string; items: (LiveImg & { title: string; tag?: string })[]; videos?: { url: string; title: string; cover?: string }[]; autoScroll?: boolean };
  testimonials?: {
    heading: string;
    /** Video testimonials (YouTube) and/or written quotes with a photo. line2 = role/company, line3 = batch/college. */
    /** package = salary line for alumni cards (shown when there is no quote). */
    items: { name: string; line2: string; line3: string; videoUrl?: string; quote?: string; package?: string; photo?: LiveImg | null }[];
    /** extra student video links shown as a grid under the stories */
    videos?: { url: string; title: string; cover?: string }[];
    /** true = hide the stacked featured stories; only the video slider shows */
    hideStories?: boolean;
  };
  /** Written alumni testimonials (quote + photo), shown as their own section where the campus design has one. */
  alumniVoices?: { heading: string; intro?: string; items: { name: string; line2: string; line3?: string; quote: string; photo: LiveImg }[] };
  faqs?: { heading: string; items: { q: string; a: string; link?: { label: string; href: string } }[] };
  /** MoU partner logos (TRP highlights band) */
  mou?: { heading: string; intro?: string; logos: { name: string; logo: LiveImg }[] };
  contact: {
    address: string;
    phones: { display: string; href: string }[];
    emails: string[];
    map?: LiveImg | null;
    landmarks?: string[];
    footer: string;
  };
  /** Anything written by us (not on the live site) – listed for review, never rendered. */
  _notes?: string[];
}

/** Info box under the course list: heading, optional sub-heading, verbatim text. */
export interface ProgrammeNotice {
  heading: string;
  subheading?: string;
  text: string;
  /** closing line with a link, e.g. "For more details, please visit: www.srmrmp.edu.in" */
  link?: { intro: string; label: string; href: string };
}

/** Multi-column international fee table (TRP client sheet): one row per programme, values in column order. */
export interface IntlFeeTable {
  /** line above the table, e.g. what every fee column covers */
  intro?: string;
  columns: { label: string; sub?: string }[];
  /** duration (years): its own column; on phones a line under the programme name */
  rows: { group: string; title: string; duration?: string; values: string[]; subs?: (string | null)[] }[];
  notes?: string[];
}

export interface LiveInternational {
  /** Fee tabs to show (and list in the menu dropdown), in this order. Default: all four. */
  tabs?: ("domestic" | "nri" | "international" | "nepal" | "hostel" | "scholarships")[];
  /** Fee panel tabs without the trailing "Fee Structure" (Domestic / International / Hostel & Mess), in the panel and the header menu */
  shortTabLabels?: boolean;
  /** full tab names that differ on this site (fee panel and header menu), e.g. international: "Foreign Nationals Fee Structure" */
  tabLabels?: Partial<Record<"domestic" | "nri" | "international" | "nepal" | "hostel" | "scholarships", string>>;
  /** International tab: full fee table instead of the single USD column */
  feeTable?: IntlFeeTable;
  /** splits feeTable over several fee tabs: the columns (by index) each tab shows */
  feeTableTabs?: Partial<Record<"nri" | "international" | "nepal", { intro?: string; columns: number[] }>>;
  /** Eligibility section by applicant category; replaces the UG / PG eligibility cards there */
  admissionCategories?: { heading: string; intro?: string; items: { title: string; text: string; documents: string[] }[] };
  /** Admission / fee remittance guidelines under the International fee table ("Label: text" lines) */
  guidelines?: { heading: string; items: string[] };
  /** Global Partnerships band above "Why choose …", also listed in the menu dropdown (points verbatim from the client) */
  partnerships?: {
    menuLabel: string;
    heading: string;
    badge?: string;
    map?: LiveImg;
    /** plain world map (white shape, transparent) shown softly behind the band */
    mapBg?: LiveImg;
    programmesHeading: string;
    programmes: { title: string; durations?: { label: string; items: string[] }; points: string[] }[];
  };
  /** "Label: text" line highlighted below the Foreign Nationals fee table */
  foreignFeeNote?: string;
  /** NRI / PIO / OCI application note for the Eligibility section (used when the UG eligibility text has none) */
  applicantNote?: string;
  /** button under that note, opens the registration form */
  applyLabel?: string;
  photo?: LiveImg;
  /** CSS object-position for the photo crop (default "50% 22%") */
  photoPosition?: string;
  /** The international-admissions intro band is shown only when heading is set. */
  eyebrow?: string;
  /** year in the "Fee Structure" heading (default "2027–28") */
  feeYear?: string;
  heading?: string;
  campus?: string;
  rank?: string;
  lead?: string;
  audiences?: string[];
  whyHeading?: string;
  why?: string[];
  /** price fields optional: content-only until a campus confirms its hostel fee; omit when the campus publishes no hostel details */
  hostel?: { heading: string; text: string; price?: string; priceLabel?: string; priceNote?: string; /** second box under the price, for a category without a fixed fee */ domestic?: { label: string; text: string }; amenities: string[] };
  concessions: {
    heading: string;
    subheading?: string;
    columns?: string[];
    rows?: { label: string; values: string[]; highlight?: boolean }[];
    benefits?: { value?: string; title: string; text: string }[];
    payment?: string;
    conditions?: string[];
  };
}

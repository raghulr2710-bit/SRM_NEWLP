/** Fee Structure tabs, shared by the tab-bar dropdown (server) and the fee panel (client). */
export const FEE_TABS = [
  { id: "domestic", label: "Domestic Fee Structure" },
  { id: "nri", label: "NRI / PIO / OCI Fee Structure" },
  { id: "international", label: "International Fee Structure" },
  { id: "nepal", label: "Nepal / Bhutan Fee Structure" },
  { id: "hostel", label: "Hostel & Mess Fee Structure" },
  { id: "scholarships", label: "Scholarships & Concessions" },
] as const;
export type FeeTab = (typeof FEE_TABS)[number]["id"];
/** Tabs of one site: its own list, or the four default tabs ("nri" and "nepal" only where a site lists them). */
export const feeTabsFor = (tabs?: readonly FeeTab[]) => FEE_TABS.filter((t) => (tabs ? tabs.includes(t.id) : t.id !== "nri" && t.id !== "nepal"));
/** anchor of the Global Partnerships band */
export const PARTNERSHIPS_ID = "global-partnerships";
/** window event the dropdown fires to open a tab (detail = tab id) */
export const FEES_TAB_EVENT = "lp:fees-tab";

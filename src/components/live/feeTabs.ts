/** Fee Structure tabs, shared by the tab-bar dropdown (server) and the fee panel (client). */
export const FEE_TABS = [
  { id: "domestic", label: "Domestic Fee Structure" },
  { id: "international", label: "International Fee Structure" },
  { id: "hostel", label: "Hostel & Mess Fee Structure" },
  { id: "scholarships", label: "Scholarships & Concessions" },
] as const;
export type FeeTab = (typeof FEE_TABS)[number]["id"];
/** window event the dropdown fires to open a tab (detail = tab id) */
export const FEES_TAB_EVENT = "lp:fees-tab";

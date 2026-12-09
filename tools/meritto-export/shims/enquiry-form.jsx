import { useLayoutEffect, useRef } from "react";

/**
 * Replaces our own enquiry form: an empty slot where Meritto puts its registration form.
 *
 * In index.html the Meritto code goes inside <div id="meritto-form">…</div>.
 * React never renders anything inside that div (dangerouslySetInnerHTML with a fixed value is not
 * re-applied), and as a safety net the boot script keeps the original form nodes and puts them back
 * if the div ever ends up empty.
 */
export function EnquiryForm() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const saved = typeof window !== "undefined" ? window.__merittoNodes : null;
    if (el && saved && saved.length && !el.hasChildNodes()) saved.forEach((n) => el.appendChild(n));
  }, []);
  return <div id="meritto-form" ref={ref} className="meritto-form" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "" }} />;
}

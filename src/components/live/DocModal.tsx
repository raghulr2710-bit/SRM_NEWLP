"use client";

/**
 * Popup that shows a shared document (Google Drive file) in an embedded viewer.
 * Drive "…/view" links are turned into the embeddable "…/preview" form; the
 * viewer only loads when the popup opens. Esc, the close button or a click on
 * the backdrop closes it, and focus returns to the button that opened it.
 */

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";

export function drivePreviewUrl(url: string) {
  const m = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  return m ? `https://drive.google.com/file/d/${m[1]}/preview` : url;
}

export function DocModal({ open, onClose, url, title }: { open: boolean; onClose: () => void; url: string; title: string }) {
  const reduce = useReducedMotion();
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const back = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      back?.focus();
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;
  // mount inside the themed page wrapper so the campus colours (CSS variables) apply
  const host = document.querySelector<HTMLElement>(".live-page") ?? document.body;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-brand-ink/75 p-3 backdrop-blur-sm sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            className="flex h-[min(88vh,56rem)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 bg-gradient-to-r from-brand to-[var(--brand-deep)] px-4 py-3 text-white shadow-[inset_0_-3px_0_var(--hl)] sm:px-5">
              <p className="min-w-0 flex-1 truncate font-display text-base sm:text-lg">{title}</p>
              <button
                ref={closeBtn}
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-[var(--hl)] px-3 text-sm font-bold text-brand-ink shadow-[0_8px_18px_-10px_rgba(0,0,0,0.6)] transition-[filter,transform] hover:brightness-105 active:translate-y-px focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70 sm:px-4"
              >
                <X aria-hidden="true" className="h-5 w-5" strokeWidth={2.5} />
                <span className="hidden sm:inline">Close</span>
              </button>
            </div>
            <iframe src={drivePreviewUrl(url)} title={title} className="min-h-0 w-full flex-1 bg-surface-alt" allow="autoplay" />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    host,
  );
}

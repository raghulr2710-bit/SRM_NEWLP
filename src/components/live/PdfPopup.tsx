"use client";

import { Download, X } from "lucide-react";
import { KeepYears } from "./parts";
import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Link that opens a public Google Drive PDF in a popup. The viewer loads only when the popup opens.
 * It stays a normal link to the Drive page, so it also works before hydration and with ctrl/middle click.
 */
export function PdfPopupLink({ driveId, title, viewOnly, className, children }: { driveId: string; title: string; /** popup without the Download button */ viewOnly?: boolean; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <a
        href={`https://drive.google.com/file/d/${driveId}/view`}
        target="_blank"
        rel="noopener"
        aria-haspopup="dialog"
        onClick={(e) => {
          if (e.ctrlKey || e.metaKey || e.shiftKey) return;
          e.preventDefault();
          setOpen(true);
        }}
        className={className}
      >
        {children}
      </a>
      {open && <PdfDialog driveId={driveId} title={title} viewOnly={viewOnly} onClose={() => setOpen(false)} />}
    </>
  );
}

function PdfDialog({ driveId, title, viewOnly, onClose }: { driveId: string; title: string; viewOnly?: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  // native modal: top layer, focus kept inside, Esc closes, focus returns to the link
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="m-auto h-[88dvh] max-h-none w-[calc(100vw-1.5rem)] max-w-4xl overflow-hidden rounded-2xl border-0 bg-white p-0 text-left text-ink shadow-[0_40px_90px_-30px_rgba(8,15,40,0.7)] backdrop:bg-black/70"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-2 bg-brand px-3 py-2.5 text-white sm:px-5">
          <p className="min-w-0 flex-1 font-display text-sm font-semibold leading-snug sm:text-lg"><KeepYears text={title} /></p>
          {!viewOnly && (
          <a
            href={`https://drive.google.com/uc?export=download&id=${driveId}`}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-[var(--hl)] px-3 text-sm font-semibold text-brand-ink transition-colors hover:bg-white sm:px-4"
          >
            <Download aria-hidden="true" className="h-4 w-4" /> Download
          </a>
          )}
          <button type="button" onClick={() => ref.current?.close()} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/15">
            <X aria-hidden="true" className="h-5 w-5" />
            <span className="sr-only">Close</span>
          </button>
        </div>
        <div className="relative flex-1 bg-surface-alt">
          <p className="absolute inset-x-0 top-1/3 text-center text-sm text-muted">Loading PDF…</p>
          <iframe src={`https://drive.google.com/file/d/${driveId}/preview`} title={title} allow="fullscreen" className="absolute inset-0 h-full w-full border-0" />
        </div>
      </div>
    </dialog>
  );
}

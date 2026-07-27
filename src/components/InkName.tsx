"use client";

import { useRef } from "react";

/**
 * InkName — a small "ink under a loupe" flourish: a copper-toned, blurred
 * duplicate of the text sits masked to a soft circle that follows the
 * cursor, as if the accent ink is smudging where you touch the page.
 * Desktop-only (pointer: fine) and a no-op under prefers-reduced-motion —
 * on touch devices and reduced-motion it's just the plain heading text.
 */
export function InkName({ children }: { children: React.ReactNode }) {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const overlayRef = useRef<HTMLSpanElement>(null);

  const handleMove = (e: React.MouseEvent<HTMLSpanElement>) => {
    const el = wrapRef.current;
    const overlay = overlayRef.current;
    if (!el || !overlay) return;
    const rect = el.getBoundingClientRect();
    overlay.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    overlay.style.setProperty("--my", `${e.clientY - rect.top}px`);
    overlay.style.opacity = "1";
  };

  const handleLeave = () => {
    if (overlayRef.current) overlayRef.current.style.opacity = "0";
  };

  return (
    <span
      ref={wrapRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="relative inline-block motion-reduce:pointer-events-none"
    >
      {children}
      <span
        ref={overlayRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 hidden text-cobre opacity-0 transition-opacity duration-150 [filter:blur(7px)] [mask-image:radial-gradient(circle_55px_at_var(--mx,-999px)_var(--my,-999px),black_0%,transparent_75%)] [@media(hover:hover)_and_(pointer:fine)]:block"
      >
        {children}
      </span>
    </span>
  );
}

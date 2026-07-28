"use client";

// Adapted from Originkit's "Text Morph" (originkit.dev/components/text-morph).
// The Framer original renders inside a fixed-size canvas (framerIntrinsicWidth
// 800/height 240) because Framer always hands its components an explicit box.
// Dropped inline in a sentence — which is the only place this site uses it,
// the Hero headline's cycling word — that box has to size itself off real
// content instead: the outer wrapper below is inline-flex and only reserves
// width via the hidden longest-word anchor, so it sits at whatever font-size
// the surrounding text already has rather than needing its own font/color
// config. The blur/scale keyframe morph and the SVG threshold-filter "goo"
// look are otherwise unchanged.
import { useId, useMemo, type CSSProperties } from "react";

interface Props {
  words: string[];
  className?: string;
  style?: CSSProperties;
  morphDuration?: number; // seconds a word takes to blur in/out
  holdDuration?: number; // seconds a word stays fully visible
}

export function TextMorph({ words, className, style, morphDuration = 0.6, holdDuration = 1.4 }: Props) {
  const rawId = useId();
  const safeId = rawId.replace(/[:]/g, "");
  const filterId = `tm-thr-${safeId}`;
  const animName = `tm-rot-${safeId}`;

  const count = Math.max(1, words.length);
  const slot = morphDuration + holdDuration;
  const cycle = slot * count;
  const pct = (s: number) => Math.min(100, (s / cycle) * 100).toFixed(4);
  const mIn = pct(morphDuration);
  const mHold = pct(morphDuration + holdDuration);
  const mOut = pct(2 * morphDuration + holdDuration);

  const keyframes = `
@keyframes ${animName} {
  0% { opacity: 0; filter: blur(14px); transform: translate(-50%, -50%) scale(0.85); }
  ${mIn}% { opacity: 1; filter: blur(0px); transform: translate(-50%, -50%) scale(1); }
  ${mHold}% { opacity: 1; filter: blur(0px); transform: translate(-50%, -50%) scale(1); }
  ${mOut}%, 100% { opacity: 0; filter: blur(14px); transform: translate(-50%, -50%) scale(1.15); }
}`;

  const longest = useMemo(
    () => words.reduce((acc, w) => (w.length > acc.length ? w : acc), ""),
    [words]
  );

  return (
    <span
      className={className}
      style={{
        position: "relative",
        display: "inline-flex",
        justifyContent: "center",
        alignItems: "center",
        verticalAlign: "baseline",
        lineHeight: 1,
        userSelect: "none",
        ...style,
      }}
    >
      <style>{keyframes}</style>

      <svg style={{ position: "absolute", width: 0, height: 0, pointerEvents: "none" }} aria-hidden>
        <defs>
          <filter id={filterId}>
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="1 0 0 0 0
                      0 1 0 0 0
                      0 0 1 0 0
                      0 0 0 25 -9"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <span
        style={{
          position: "relative",
          display: "inline-flex",
          justifyContent: "center",
          alignItems: "center",
          filter: `url(#${filterId})`,
        }}
      >
        {/* Width anchor: longest word reserves space so surrounding text never reflows */}
        <span style={{ visibility: "hidden", whiteSpace: "nowrap", display: "inline-block" }}>{longest || " "}</span>

        {words.map((word, i) => (
          <span
            key={`${word}-${i}`}
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              opacity: 0,
              whiteSpace: "nowrap",
              animation: `${animName} ${cycle}s ${(slot * i).toFixed(3)}s infinite ease-in-out`,
              willChange: "opacity, filter, transform",
            }}
          >
            {word}
          </span>
        ))}
      </span>
    </span>
  );
}

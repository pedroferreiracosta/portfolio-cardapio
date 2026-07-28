"use client";

// Adapted from Originkit's "Spotlight Text" (Cred-style flashlight effect):
// a dimmed block of text that reveals a brighter version inside a soft
// circular spotlight following the cursor. Stripped of the Framer-only
// static-renderer stub and COMPONENT_DEFAULTS merge — this always runs live,
// gated only by prefers-reduced-motion. Two-layer trick unchanged: a BRIGHT
// base layer underneath, a DIM overlay on top carrying the cursor-following
// radial mask, so the spotlight reveals the bright base inside the circle.
import * as React from "react";
import { useEffect, useRef } from "react";
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  type Transition,
} from "framer-motion";

type FontValue =
  | string
  | {
      fontFamily?: string;
      fontWeight?: number | string;
      fontSize?: number | string;
      fontStyle?: string;
      letterSpacing?: string | number;
      lineHeight?: string | number;
      textAlign?: "left" | "center" | "right";
    };

type Props = {
  text: string;
  font?: FontValue;
  brightColor?: string;
  dimColor?: string;
  maskSize?: number;
  intensity?: number;
  transition?: Transition;
  className?: string;
  style?: React.CSSProperties;
};

function resolveFont(font: FontValue | undefined): React.CSSProperties {
  if (!font) return {};
  if (typeof font === "string") return { fontFamily: font };
  return font as React.CSSProperties;
}

export function FlashlightText({
  text,
  font = { fontFamily: "inherit", fontWeight: 700 },
  brightColor = "#FFFFFF",
  dimColor = "rgba(255,255,255,0.18)",
  maskSize = 220,
  intensity = 30,
  transition = { type: "tween", duration: 0.3, ease: "easeInOut" },
  className,
  style,
}: Props) {
  const prefersReducedMotion = useReducedMotion();
  const interactive = !prefersReducedMotion;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const maskX = useMotionValue(0);
  const maskY = useMotionValue(0);
  const maskSizeMV = useMotionValue(0);

  const core = Math.max(10, Math.min(100, intensity));
  const maskImage = useMotionTemplate`radial-gradient(circle ${maskSizeMV}px at ${maskX}px ${maskY}px, black, black ${core}%, transparent 100%)`;

  useEffect(() => {
    if (!interactive) return;
    const el = containerRef.current;
    if (!el) return;

    const onMove = (e: PointerEvent) => {
      const rect = (contentRef.current ?? el).getBoundingClientRect();
      maskX.set(e.clientX - rect.left);
      maskY.set(e.clientY - rect.top);
    };
    const onEnter = () => {
      animate(maskSizeMV, maskSize, transition);
    };
    const onLeave = () => {
      animate(maskSizeMV, 0, transition);
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onLeave);

    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [interactive, maskSize, transition, maskX, maskY, maskSizeMV]);

  useEffect(() => {
    if (interactive) return;
    const el = contentRef.current;
    const w = el?.clientWidth ?? 720;
    const h = el?.clientHeight ?? 240;
    maskX.set(w / 2);
    maskY.set(h / 2);
    maskSizeMV.set(maskSize);
  }, [interactive, maskSize, maskX, maskY, maskSizeMV]);

  const fontStyles = resolveFont(font);

  const textTypography: React.CSSProperties = {
    margin: 0,
    boxSizing: "border-box",
    width: "100%",
    ...fontStyles,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    userSelect: "none",
  };

  const rootStyle: React.CSSProperties = {
    ...style,
    position: "relative",
    boxSizing: "border-box",
    width: "100%",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    cursor: interactive ? "none" : undefined,
  };

  return (
    <div ref={containerRef} className={className} style={rootStyle}>
      <div ref={contentRef} style={{ position: "relative", width: "100%" }}>
        <div aria-label={text} style={{ ...textTypography, position: "relative", color: dimColor }}>
          {text}
        </div>

        <motion.div
          aria-hidden
          style={{
            ...textTypography,
            position: "absolute",
            top: 0,
            left: 0,
            color: brightColor,
            pointerEvents: "none",
            WebkitMaskImage: maskImage,
            maskImage: maskImage,
            WebkitMaskSize: "100%",
            maskSize: "100%",
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
          }}
        >
          {text}
        </motion.div>
      </div>
    </div>
  );
}

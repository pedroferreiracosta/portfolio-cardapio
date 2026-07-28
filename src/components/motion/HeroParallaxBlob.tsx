"use client";

// Two soft, blurred color fields drifting slowly behind the Hero copy on
// scroll. Purely decorative (aria-hidden, pointer-events-none, never behind
// interactive controls) — per the parallax guideline, only background layers
// move, body copy never does, and the y-delta stays small (40-80px) so it
// reads as depth rather than a distracting drift.
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

export function HeroParallaxBlob() {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });

  const yBack = useTransform(scrollYProgress, [0, 1], [0, reduceMotion ? 0 : 80]);
  const yFront = useTransform(scrollYProgress, [0, 1], [0, reduceMotion ? 0 : -40]);

  return (
    <div ref={ref} aria-hidden className="absolute inset-0 overflow-hidden pointer-events-none">
      <motion.div
        style={{ y: yBack }}
        className="absolute -top-32 -right-32 h-[32rem] w-[32rem] rounded-full bg-accent-solid/20 blur-[120px]"
      />
      <motion.div
        style={{ y: yFront }}
        className="absolute top-1/3 -left-24 h-72 w-72 rounded-full bg-accent/15 blur-[100px]"
      />
    </div>
  );
}

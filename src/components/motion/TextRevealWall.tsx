"use client";

// Adapted from Originkit's "Text Reveal Wall" (originkit.dev/components/text-reveal-wall).
// The Framer-delivered source imports GSAP from an https://esm.sh CDN URL at
// build time — that doesn't resolve in a bundled Next.js app, and pulling
// unaudited remote JS into a production build is a supply-chain risk we don't
// take. `gsap` is installed as a normal npm dependency instead; the reveal
// logic below is otherwise unchanged.
import {
  useRef,
  useEffect,
  useMemo,
  useState,
  useCallback,
  type CSSProperties,
} from "react";
import { gsap } from "gsap";

const ALL_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function mapValue(value: number, inMin: number, inMax: number, outMin: number, outMax: number): number {
  if (value <= inMin) return outMin;
  if (value >= inMax) return outMax;
  return ((value - inMin) / (inMax - inMin)) * (outMax - outMin) + outMin;
}

function escapeHtml(text: string): string {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

type WordPosition = { word: string; start: number; end: number };
type LineData = { wordPositions: WordPosition[] };

function generateLineDataForWords(words: string[], totalChars: number): LineData {
  const wordPositions: WordPosition[] = [];
  const usedRanges: { start: number; end: number }[] = [];
  for (const word of words) {
    const wordLen = word.length;
    if (wordLen >= totalChars) continue;
    let placed = false;
    let attempts = 0;
    while (!placed && attempts < 50) {
      const maxStart = totalChars - wordLen;
      if (maxStart < 0) break;
      const start = randomInt(0, maxStart);
      const end = start + wordLen;
      const overlaps = usedRanges.some(
        (used) =>
          (start >= used.start && start < used.end) ||
          (end > used.start && end <= used.end) ||
          (start <= used.start && end >= used.end)
      );
      if (!overlaps) {
        wordPositions.push({ word, start, end });
        usedRanges.push({ start, end });
        placed = true;
      }
      attempts++;
    }
  }
  wordPositions.sort((a, b) => a.start - b.start);
  return { wordPositions };
}

interface Props {
  words?: string[];
  textColor?: string;
  wordsColor?: string;
  font?: CSSProperties;
  gap?: number;
  stagger?: number;
  duration?: number;
  holdDuration?: number;
  className?: string;
  style?: CSSProperties;
}

/** A band of scrambling characters that settles into brand keywords, line by
 * line, then dissolves and loops. Static (no scramble) under
 * prefers-reduced-motion — the words just sit there, fully legible. */
export function TextRevealWall({
  words = ["SITES", "SISTEMAS", "CARDÁPIOS", "DEPLOY", "SUPORTE"],
  textColor = "rgba(237, 231, 219, 0.35)",
  wordsColor = "#b5652b",
  font = {
    fontFamily: "var(--font-mono)",
    fontSize: 15,
    fontWeight: 500,
    letterSpacing: "0.08em",
  },
  gap = 6,
  stagger = 0.12,
  duration = 1,
  holdDuration = 1.2,
  className,
  style,
}: Props) {
  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const containerRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tweensRef = useRef<{ list: gsap.core.Tween[]; loopTimeout?: ReturnType<typeof setTimeout> }>({ list: [] });
  const [charsPerLine, setCharsPerLine] = useState(80);
  const [numLines, setNumLines] = useState(3);
  const [containerWidth, setContainerWidth] = useState(600);

  const fontFamily = String(font.fontFamily ?? "monospace");
  const fontWeight = font.fontWeight ?? 500;
  const fontSize = typeof font.fontSize === "number" ? font.fontSize : 15;
  const letterSpacing = String(font.letterSpacing ?? "0.02em");
  const cellWidth = containerWidth / Math.max(1, charsPerLine);

  const measureCharWidth = useCallback(() => {
    const span = document.createElement("span");
    span.textContent = ALL_CHARS;
    Object.assign(span.style, {
      position: "absolute",
      visibility: "hidden",
      whiteSpace: "pre",
      lineHeight: "1",
      fontFamily,
      fontSize: `${fontSize}px`,
      fontWeight: String(fontWeight),
      letterSpacing,
    });
    document.body.appendChild(span);
    const width = span.getBoundingClientRect().width;
    document.body.removeChild(span);
    return width / ALL_CHARS.length || fontSize * 0.6;
  }, [fontFamily, fontSize, fontWeight, letterSpacing]);

  const calculateDimensions = useCallback(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth || 600;
    const height = container.clientHeight || fontSize * 3;
    const charWidth = measureCharWidth();
    if (charWidth > 0) {
      setCharsPerLine(Math.max(20, Math.min(400, Math.floor(width / charWidth))));
    }
    setContainerWidth(width);
    setNumLines(Math.max(1, Math.floor(height / (fontSize + gap))));
  }, [fontSize, gap, measureCharWidth]);

  const linesData = useMemo<LineData[]>(() => {
    if (charsPerLine === 0 || numLines === 0) return [];
    const validWords = words.filter((w) => w.trim().length > 0);
    if (validWords.length === 0) return [];
    const wordsPerLine: string[][] = Array(numLines)
      .fill(null)
      .map(() => []);
    validWords.forEach((word, i) => {
      const target =
        validWords.length === 1
          ? Math.floor(numLines / 2)
          : Math.floor((i * (numLines - 1)) / (validWords.length - 1));
      wordsPerLine[Math.max(0, Math.min(numLines - 1, target))].push(word);
    });
    return wordsPerLine.map((lineWords) =>
      lineWords.length > 0 ? generateLineDataForWords(lineWords, charsPerLine) : { wordPositions: [] }
    );
  }, [words, numLines, charsPerLine]);

  const buildLineContent = useCallback(
    (lineData: LineData, totalChars: number, revealProgress: number, settleProgress: number) => {
      const numChars = Math.floor(mapValue(revealProgress, 0, 1, 0, totalChars));
      const settledChars = Math.floor(mapValue(settleProgress, 0, 1, 0, totalChars));
      const cell = `display:inline-block;width:${cellWidth}px;text-align:center;`;
      const isVisible = (i: number) => i < numChars;
      const isSettled = (i: number) => i < settledChars;
      const wordAt = (i: number) => lineData.wordPositions.find((pos) => i >= pos.start && i < pos.end);
      let html = "";
      let i = 0;
      while (i < totalChars) {
        const word = wordAt(i);
        if (word && isVisible(i)) {
          let end = i;
          let text = "";
          while (end < word.end && isVisible(end)) {
            text += word.word[end - word.start];
            end++;
          }
          const width = (end - i) * cellWidth;
          html += `<span style="display:inline-block;width:${width}px;white-space:pre;text-align:left;color:${wordsColor}">${escapeHtml(text)}</span>`;
          i = end;
          continue;
        }
        if (!isVisible(i)) {
          html += `<span style="${cell}">&nbsp;</span>`;
          i++;
          continue;
        }
        const char = isSettled(i) ? "\xa0" : ALL_CHARS[randomInt(0, ALL_CHARS.length - 1)];
        html += `<span style="${cell}color:${textColor}">${escapeHtml(char)}</span>`;
        i++;
      }
      return html;
    },
    [wordsColor, textColor, cellWidth]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    calculateDimensions();
    const resizeObserver = new ResizeObserver(calculateDimensions);
    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, [calculateDimensions]);

  useEffect(() => {
    tweensRef.current.list.forEach((t) => t.kill());
    tweensRef.current.list = [];
    lineRefs.current.forEach((el) => el && (el.innerHTML = ""));

    if (reduceMotion || linesData.length === 0) {
      lineRefs.current.forEach((el, i) => {
        if (el && linesData[i]) el.innerHTML = buildLineContent(linesData[i], charsPerLine, 1, 1);
      });
      return;
    }

    const lineStates = linesData.map(() => ({ revealProgress: 0, settleProgress: 0 }));
    const phaseOffset = duration * 0.5;
    const lastLineDelay = (linesData.length - 1) * stagger;
    const totalPhaseTime = lastLineDelay + phaseOffset + duration;

    const updateLine = (index: number) => {
      const el = lineRefs.current[index];
      const data = linesData[index];
      if (!el || !data) return;
      el.innerHTML = buildLineContent(data, charsPerLine, lineStates[index].revealProgress, lineStates[index].settleProgress);
    };

    const runCycle = () => {
      linesData.forEach((_, index) => {
        const lineDelay = index * stagger;
        tweensRef.current.list.push(
          gsap.to(lineStates[index], { revealProgress: 1, duration, delay: lineDelay, ease: "power2.inOut", onUpdate: () => updateLine(index) }),
          gsap.to(lineStates[index], { settleProgress: 1, duration, delay: lineDelay + phaseOffset, ease: "power2.inOut", onUpdate: () => updateLine(index) })
        );
      });
      const reverseStartDelay = totalPhaseTime + holdDuration;
      linesData.forEach((_, index) => {
        const lineDelay = index * stagger;
        tweensRef.current.list.push(
          gsap.to(lineStates[index], { settleProgress: 0, duration, delay: reverseStartDelay + lineDelay, ease: "power2.inOut", onUpdate: () => updateLine(index) }),
          gsap.to(lineStates[index], { revealProgress: 0, duration, delay: reverseStartDelay + lineDelay + phaseOffset, ease: "power2.inOut", onUpdate: () => updateLine(index) })
        );
      });
      const totalCycleTime = (totalPhaseTime + holdDuration) * 2;
      tweensRef.current.loopTimeout = setTimeout(() => {
        lineStates.forEach((s) => {
          s.revealProgress = 0;
          s.settleProgress = 0;
        });
        tweensRef.current.list.forEach((t) => t.kill());
        tweensRef.current.list = [];
        runCycle();
      }, totalCycleTime * 1000);
    };

    runCycle();

    return () => {
      if (tweensRef.current.loopTimeout) clearTimeout(tweensRef.current.loopTimeout);
      tweensRef.current.list.forEach((t) => t.kill());
      tweensRef.current.list = [];
    };
  }, [linesData, charsPerLine, duration, stagger, holdDuration, reduceMotion, buildLineContent]);

  return (
    <div ref={containerRef} className={className} style={{ position: "relative", width: "100%", overflow: "hidden", ...style }}>
      {Array.from({ length: numLines }).map((_, i) => (
        <div
          key={i}
          ref={(el) => {
            lineRefs.current[i] = el;
          }}
          style={{
            whiteSpace: "pre",
            fontFamily,
            fontSize,
            fontWeight,
            letterSpacing,
            lineHeight: 1,
            minHeight: fontSize,
            width: "100%",
            marginBottom: gap,
          }}
        />
      ))}
    </div>
  );
}

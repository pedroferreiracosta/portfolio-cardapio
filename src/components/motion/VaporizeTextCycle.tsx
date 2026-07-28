"use client";

// Adapted from Originkit's "Vaporize Text Cycle" (originkit.dev/components/vaporize-text-cycle).
// Pure Canvas2D, no CDN import to route around. Typed and ready to use, but
// NOT wired into any page yet: the phase machine loops disappear -> appear ->
// hold forever, which only fits a slot that wants text to keep cycling (the
// Hero headline already got TextMorph for that, and TextRevealWall already
// covers a scrambling word-band lower on the page). Running this alongside
// BlackHole's canvas loop in the same viewport would stack two particle
// systems at once, so it's parked here until there's a second cycling-text
// spot that specifically wants this heavier dissolve look.
import {
  useRef,
  useEffect,
  useState,
  createElement,
  useMemo,
  useCallback,
  memo,
  type CSSProperties,
} from "react";

type PhaseMode = "particle" | "opacity";
type PhaseOrder = "together" | "left-to-right" | "right-to-left";

interface PhaseTransition {
  duration?: number;
  ease?: string | number[];
  delay?: number;
}

interface PhaseConfig {
  mode?: PhaseMode;
  order?: PhaseOrder;
  transition?: PhaseTransition;
}

interface VaporizeFont {
  fontFamily: string;
  fontWeight?: number;
  fontSize?: number | string;
}

type VaporizeTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "div" | "span";

interface Props {
  texts?: string[];
  font?: VaporizeFont;
  color?: string;
  spread?: number;
  density?: number;
  appear?: PhaseConfig;
  disappear?: PhaseConfig;
  alignment?: "left" | "center" | "right";
  tag?: VaporizeTag;
  className?: string;
  style?: CSSProperties;
}

interface Particle {
  x: number;
  y: number;
  originalX: number;
  originalY: number;
  r: number;
  g: number;
  b: number;
  opacity: number;
  originalAlpha: number;
  angle: number;
  speed: number;
  start: number;
  driftX: number;
  driftY: number;
  wobble: number;
  scatterX: number;
  scatterY: number;
  shouldFadeQuickly: boolean;
}

interface TextBoundaries {
  left: number;
  right: number;
  width: number;
}

interface VaporizeCanvas extends HTMLCanvasElement {
  textBoundaries?: TextBoundaries;
  particleSize?: number;
}

/** In-view flag from a plain IntersectionObserver */
function useInView(ref: React.RefObject<HTMLElement | null>, margin = "50px") {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return inView;
}

const TAGS = ["h1", "h2", "h3", "h4", "h5", "h6", "p", "div", "span"] as const;

// ------------------------------------------------------------ //
// EASING
// ------------------------------------------------------------ //
const NAMED_EASES: Record<string, [number, number, number, number]> = {
  linear: [0, 0, 1, 1],
  easeIn: [0.42, 0, 1, 1],
  easeOut: [0, 0, 0.58, 1],
  easeInOut: [0.42, 0, 0.58, 1],
};

function cubicBezierEase(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const dX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (p: number) => {
    let t = p;
    for (let i = 0; i < 8; i++) {
      const x = sampleX(t) - p;
      const d = dX(t);
      if (Math.abs(x) < 1e-4 || Math.abs(d) < 1e-6) break;
      t -= x / d;
    }
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return sampleY(t);
  };
}

function makeEase(ease: string | number[] | undefined) {
  if (Array.isArray(ease) && ease.length === 4) return cubicBezierEase(ease[0], ease[1], ease[2], ease[3]);
  const b = (typeof ease === "string" && NAMED_EASES[ease]) || NAMED_EASES.easeOut;
  return cubicBezierEase(b[0], b[1], b[2], b[3]);
}

const durationOf = (transition: PhaseTransition | undefined, fallback: number) =>
  typeof transition?.duration === "number" ? transition.duration : fallback;
const delayOf = (transition: PhaseTransition | undefined, fallback: number) =>
  typeof transition?.delay === "number" ? transition.delay : fallback;

// How far a particle travels over a phase, per unit of Spread.
const DRIFT_REACH = 45;
// Fraction of a phase's duration spent sweeping across the text.
const SWEEP_SPAN = 0.6;

const DEFAULT_PROPS: Required<
  Pick<Props, "texts" | "font" | "color" | "spread" | "density" | "appear" | "disappear" | "alignment" | "tag">
> = {
  texts: ["TEXT", "VAPORIZE"],
  font: { fontFamily: "var(--font-body)", fontWeight: 400, fontSize: 120 },
  color: "rgb(255, 255, 255)",
  spread: 20,
  density: 10,
  appear: { mode: "particle", order: "left-to-right", transition: { duration: 1, ease: "easeOut" } },
  disappear: { mode: "particle", order: "together", transition: { duration: 2, ease: "easeOut", delay: 0.5 } },
  alignment: "center",
  tag: "h1",
};

// ------------------------------------------------------------ //
// MAIN COMPONENT
// ------------------------------------------------------------ //
export function VaporizeTextCycle(props: Props = {}) {
  const texts = props.texts ?? DEFAULT_PROPS.texts;
  const font = props.font ?? DEFAULT_PROPS.font;
  const color = props.color ?? DEFAULT_PROPS.color;
  const spread = props.spread ?? DEFAULT_PROPS.spread;
  const density = props.density ?? DEFAULT_PROPS.density;
  const appear = props.appear ?? DEFAULT_PROPS.appear;
  const disappear = props.disappear ?? DEFAULT_PROPS.disappear;
  const alignment = props.alignment ?? DEFAULT_PROPS.alignment;
  const tag = props.tag ?? DEFAULT_PROPS.tag;

  const canvasRef = useRef<VaporizeCanvas | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(wrapperRef, "50px");
  const lastFontRef = useRef<string | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const [currentTextIndex, setCurrentTextIndex] = useState(0);
  // Phase machine, kept in refs so the rAF loop never restarts mid-animation:
  // "in" (appear) → "hold" → "out" (disappear) → back to "in" with the next text.
  const phaseRef = useRef<"out" | "in" | "hold">("in");
  const phaseTimeRef = useRef(0);
  const scatterArrRef = useRef<Particle[] | null>(null);
  const startsArrRef = useRef<Particle[] | null>(null);
  const startsKeyRef = useRef("");
  const holdDrawnRef = useRef(false);
  const [wrapperSize, setWrapperSize] = useState<{ width: number | null; height: number | null }>({
    width: null,
    height: null,
  });
  const transformedDensity = transformValue(density, [0, 10], [0.3, 1], true);
  // Canvas cost is quadratic in this: at 1.5x a retina display the canvas held
  // 9x the pixels of a 1x one, and every frame walks that buffer. Cap it at 2.
  const globalDpr = useMemo(() => {
    if (typeof window === "undefined") return 1;
    return Math.min(2, window.devicePixelRatio || 1);
  }, []);
  const wrapperStyle = useMemo<CSSProperties>(
    () => ({ width: "100%", height: "100%", pointerEvents: "none", position: "relative", overflow: "visible" }),
    []
  );
  const canvasStyle = useMemo<CSSProperties>(() => ({ position: "absolute", pointerEvents: "none" }), []);
  const disappearKey = JSON.stringify(disappear);
  const appearKey = JSON.stringify(appear);
  const timing = useMemo(
    () => ({
      outMode: disappear.mode ?? "particle",
      outOrder: disappear.order ?? "left-to-right",
      outDuration: Math.max(0.01, durationOf(disappear.transition, 2)),
      outEase: makeEase(disappear.transition?.ease),
      inMode: appear.mode ?? "opacity",
      inOrder: appear.order ?? "together",
      inDuration: Math.max(0.01, durationOf(appear.transition, 1)),
      inEase: makeEase(appear.transition?.ease),
      hold: Math.max(0, delayOf(disappear.transition, 0.5)),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [disappearKey, appearKey]
  );
  const fontConfig = useMemo(() => {
    const fontSize = parseInt(String(font.fontSize ?? "50").replace("px", ""));
    const VAPORIZE_SPREAD = calculateVaporizeSpread(fontSize);
    const MULTIPLIED_VAPORIZE_SPREAD = VAPORIZE_SPREAD * spread;
    return {
      fontSize,
      MULTIPLIED_VAPORIZE_SPREAD,
      font: `${font.fontWeight ?? 400} ${fontSize * globalDpr}px ${font.fontFamily}`,
    };
  }, [font.fontSize, font.fontWeight, font.fontFamily, spread, globalDpr]);
  const bufferRef = useRef<ImageData | null>(null);
  const memoizedRenderParticles = useCallback(
    (ctx: CanvasRenderingContext2D, particles: Particle[], canvas: VaporizeCanvas) => {
      renderParticles(ctx, particles, bufferRef, canvas);
    },
    []
  );

  const liveRef = useRef({
    timing,
    textCount: texts?.length ?? 1,
    spread: fontConfig.MULTIPLIED_VAPORIZE_SPREAD,
    density: transformedDensity,
  });
  useEffect(() => {
    liveRef.current = {
      timing,
      textCount: texts?.length ?? 1,
      spread: fontConfig.MULTIPLIED_VAPORIZE_SPREAD,
      density: transformedDensity,
    };
  });

  // One rAF loop drives the whole cycle: disappear → appear → hold → repeat.
  useEffect(() => {
    if (!isInView) return;
    let lastTime = performance.now();
    let frameId: number;
    const animate = (currentTime: number) => {
      const dt = Math.min((currentTime - lastTime) / 1e3, 0.1);
      lastTime = currentTime;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      const particles = particlesRef.current;
      if (!canvas || !ctx || !particles.length) {
        frameId = requestAnimationFrame(animate);
        return;
      }
      const live = liveRef.current;
      const t = live.timing;
      phaseTimeRef.current += dt;

      if (phaseRef.current === "out") {
        const p = Math.min(1, phaseTimeRef.current / t.outDuration);
        const e = t.outEase(p);
        if (startsArrRef.current !== particles || startsKeyRef.current !== `out|${t.outOrder}`) {
          assignStarts(particles, canvas.textBoundaries, t.outOrder);
          startsArrRef.current = particles;
          startsKeyRef.current = `out|${t.outOrder}`;
        }
        const done = p >= 1;
        if (t.outMode === "particle") {
          updateParticles(particles, e, live.spread, live.density);
        } else {
          for (const particle of particles) {
            particle.x = particle.originalX;
            particle.y = particle.originalY;
            const local = localProgress(e, particle.start);
            particle.opacity = particle.originalAlpha * (1 - local);
          }
        }
        memoizedRenderParticles(ctx, particles, canvas);
        if (done) {
          setCurrentTextIndex((prev) => (prev + 1) % Math.max(1, live.textCount));
          phaseRef.current = "in";
          phaseTimeRef.current = 0;
          scatterArrRef.current = null;
          startsArrRef.current = null;
          startsKeyRef.current = "";
        }
      } else if (phaseRef.current === "in") {
        const p = Math.min(1, phaseTimeRef.current / t.inDuration);
        const e = t.inEase(p);
        if (startsArrRef.current !== particles || startsKeyRef.current !== `in|${t.inOrder}`) {
          assignStarts(particles, canvas.textBoundaries, t.inOrder);
          startsArrRef.current = particles;
          startsKeyRef.current = `in|${t.inOrder}`;
        }
        if (t.inMode === "particle") {
          if (scatterArrRef.current !== particles) {
            assignScatter(particles, live.spread);
            scatterArrRef.current = particles;
          }
          for (const particle of particles) {
            const local = localProgress(e, particle.start);
            particle.x = particle.scatterX + (particle.originalX - particle.scatterX) * local;
            particle.y = particle.scatterY + (particle.originalY - particle.scatterY) * local;
            particle.opacity = particle.originalAlpha * local;
          }
        } else {
          for (const particle of particles) {
            particle.x = particle.originalX;
            particle.y = particle.originalY;
            const local = localProgress(e, particle.start);
            particle.opacity = particle.originalAlpha * local;
          }
        }
        memoizedRenderParticles(ctx, particles, canvas);
        if (p >= 1) {
          resetParticles(particles);
          phaseRef.current = "hold";
          phaseTimeRef.current = 0;
          startsKeyRef.current = "";
        }
      } else {
        if (!holdDrawnRef.current) {
          memoizedRenderParticles(ctx, particles, canvas);
          holdDrawnRef.current = true;
        }
        if (phaseTimeRef.current >= t.hold) {
          resetParticles(particles);
          phaseRef.current = "out";
          phaseTimeRef.current = 0;
          startsKeyRef.current = "";
          holdDrawnRef.current = false;
        }
      }
      frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);
    return () => {
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [isInView, memoizedRenderParticles]);

  const sampleKey = [
    JSON.stringify(texts),
    font?.fontFamily,
    font?.fontSize,
    font?.fontWeight,
    color,
    alignment,
    spread,
    wrapperSize.width,
    wrapperSize.height,
    globalDpr,
    currentTextIndex,
  ].join("|");
  const liveProps: Required<Props> = {
    texts,
    font,
    color,
    spread,
    density,
    appear,
    disappear,
    alignment,
    tag,
    className: props.className ?? "",
    style: props.style ?? {},
  };
  const propsRef = useRef(liveProps);
  useEffect(() => {
    propsRef.current = liveProps;
  });
  useEffect(() => {
    renderCanvas({ framerProps: propsRef.current, canvasRef, wrapperSize, particlesRef, globalDpr, currentTextIndex });
    const currentFont = propsRef.current.font?.fontFamily || "sans-serif";
    return handleFontChange({
      currentFont,
      lastFontRef,
      props: propsRef.current,
      canvasRef,
      wrapperSize,
      particlesRef,
      globalDpr,
      currentTextIndex,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sampleKey]);
  useResizeObserver({ wrapperRef, setWrapperSize });
  return (
    <div ref={wrapperRef} className={props.className} style={{ ...wrapperStyle, ...props.style }}>
      <canvas ref={canvasRef} style={canvasStyle} />
      <SeoElement tag={tag} texts={texts} />
    </div>
  );
}

// ------------------------------------------------------------ //
// SEO ELEMENT
// ------------------------------------------------------------ //
const SeoElement = memo(({ tag = "p", texts }: { tag?: VaporizeTag; texts: string[] }) => {
  const style = useMemo<CSSProperties>(
    () => ({ position: "absolute", width: "0", height: "0", overflow: "hidden", userSelect: "none", pointerEvents: "none" }),
    []
  );
  const safeTag = (TAGS as readonly string[]).includes(tag) ? tag : "p";
  return createElement(safeTag, { style }, texts?.join(" ") ?? "");
});
SeoElement.displayName = "SeoElement";

// ------------------------------------------------------------ //
// FONT HANDLING
// ------------------------------------------------------------ //
function handleFontChange({
  currentFont,
  lastFontRef,
  props,
  canvasRef,
  wrapperSize,
  particlesRef,
  globalDpr,
  currentTextIndex,
}: {
  currentFont: string;
  lastFontRef: React.RefObject<string | null>;
  props: Required<Props>;
  canvasRef: React.RefObject<VaporizeCanvas | null>;
  wrapperSize: { width: number | null; height: number | null };
  particlesRef: React.RefObject<Particle[]>;
  globalDpr: number;
  currentTextIndex: number;
}) {
  if (currentFont !== lastFontRef.current) {
    lastFontRef.current = currentFont;
    const timeoutId = setTimeout(() => {
      cleanup({ canvasRef, particlesRef });
      renderCanvas({ framerProps: props, canvasRef, wrapperSize, particlesRef, globalDpr, currentTextIndex });
    }, 1e3);
    return () => {
      clearTimeout(timeoutId);
      cleanup({ canvasRef, particlesRef });
    };
  }
  return undefined;
}

// ------------------------------------------------------------ //
// CLEANUP
// ------------------------------------------------------------ //
function cleanup({
  canvasRef,
  particlesRef,
}: {
  canvasRef: React.RefObject<VaporizeCanvas | null>;
  particlesRef: React.RefObject<Particle[]>;
}) {
  const canvas = canvasRef.current;
  const ctx = canvas?.getContext("2d");
  if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (particlesRef.current) particlesRef.current = [];
}

// ------------------------------------------------------------ //
// RESIZE OBSERVER
// ------------------------------------------------------------ //
function useResizeObserver({
  wrapperRef,
  setWrapperSize,
}: {
  wrapperRef: React.RefObject<HTMLDivElement | null>;
  setWrapperSize: React.Dispatch<React.SetStateAction<{ width: number | null; height: number | null }>>;
}) {
  useEffect(() => {
    const container = wrapperRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      const width = Math.round(rect.width);
      const height = Math.round(rect.height);
      setWrapperSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [wrapperRef, setWrapperSize]);
}

// ------------------------------------------------------------ //
// RENDER CANVAS
// ------------------------------------------------------------ //
function renderCanvas({
  framerProps,
  canvasRef,
  wrapperSize,
  particlesRef,
  globalDpr,
  currentTextIndex,
}: {
  framerProps: Required<Props>;
  canvasRef: React.RefObject<VaporizeCanvas | null>;
  wrapperSize: { width: number | null; height: number | null };
  particlesRef: React.RefObject<Particle[]>;
  globalDpr: number;
  currentTextIndex: number;
}) {
  const canvas = canvasRef.current;
  if (!canvas || !wrapperSize.width || !wrapperSize.height) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = wrapperSize;
  const fontSize = parseInt(String(framerProps.font.fontSize ?? "50").replace("px", ""));
  const font = `${framerProps.font.fontWeight ?? 400} ${fontSize * globalDpr}px ${framerProps.font.fontFamily}`;
  const color = parseColor(framerProps.color);
  const currentText = framerProps.texts[currentTextIndex] || "Framer";

  ctx.font = font;
  const widest = (framerProps.texts ?? [currentText]).reduce(
    (w: number, t: string) => Math.max(w, ctx.measureText(t || "").width),
    0
  );
  const overflowX = Math.max(0, (widest / globalDpr - width) / 2);
  const driftRoom = calculateVaporizeSpread(fontSize) * (framerProps.spread ?? 5) * DRIFT_REACH * 0.6;
  const bleed = Math.ceil(Math.min(400, overflowX + fontSize + driftRoom));

  const cssW = width + bleed * 2;
  const cssH = height + bleed * 2;
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.style.left = `${-bleed}px`;
  canvas.style.top = `${-bleed}px`;
  canvas.width = Math.floor(cssW * globalDpr);
  canvas.height = Math.floor(cssH * globalDpr);

  const inset = bleed * globalDpr;
  const boxW = width * globalDpr;
  const textY = canvas.height / 2;
  let textX: number;
  if (framerProps.alignment === "center") textX = inset + boxW / 2;
  else if (framerProps.alignment === "left") textX = inset;
  else textX = inset + boxW;

  const { particles, textBoundaries } = createParticles(
    ctx,
    canvas,
    currentText,
    textX,
    textY,
    font,
    color,
    framerProps.alignment
  );
  particlesRef.current = particles;
  canvas.textBoundaries = textBoundaries;
}

// ------------------------------------------------------------ //
// PARTICLE SYSTEM
// ------------------------------------------------------------ //
function createParticles(
  ctx: CanvasRenderingContext2D,
  canvas: VaporizeCanvas,
  text: string,
  textX: number,
  textY: number,
  font: string,
  color: string,
  alignment: "left" | "center" | "right"
) {
  const particles: Particle[] = [];
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = color;
  ctx.font = font;
  ctx.textAlign = alignment;
  ctx.textBaseline = "middle";
  ctx.imageSmoothingQuality = "high";
  ctx.imageSmoothingEnabled = true;
  const metrics = ctx.measureText(text);
  let textLeft: number;
  const textWidth = metrics.width;
  if (alignment === "center") textLeft = textX - textWidth / 2;
  else if (alignment === "left") textLeft = textX;
  else textLeft = textX - textWidth;

  const textBoundaries: TextBoundaries = { left: textLeft, right: textLeft + textWidth, width: textWidth };
  ctx.fillText(text, textX, textY);
  const ascent = metrics.actualBoundingBoxAscent || 60;
  const descent = metrics.actualBoundingBoxDescent || 20;
  const pad = 4;
  const x0 = Math.max(0, Math.floor(textLeft - pad));
  const y0 = Math.max(0, Math.floor(textY - ascent - pad));
  const x1 = Math.min(canvas.width, Math.ceil(textLeft + textWidth + pad));
  const y1 = Math.min(canvas.height, Math.ceil(textY + descent + pad));
  const boxW = Math.max(1, x1 - x0);
  const boxH = Math.max(1, y1 - y0);
  const data = ctx.getImageData(x0, y0, boxW, boxH).data;
  const currentDPR = canvas.width / parseInt(canvas.style.width);
  const sampleRate = Math.max(1, Math.round(currentDPR));
  canvas.particleSize = sampleRate;
  for (let y = 0; y < boxH; y += sampleRate) {
    for (let x = 0; x < boxW; x += sampleRate) {
      const index = (y * boxW + x) * 4;
      const alpha = data[index + 3];
      if (alpha > 0) {
        const originalAlpha = alpha / 255;
        particles.push({
          x: x0 + x,
          y: y0 + y,
          originalX: x0 + x,
          originalY: y0 + y,
          r: data[index],
          g: data[index + 1],
          b: data[index + 2],
          opacity: originalAlpha,
          originalAlpha,
          angle: 0,
          speed: 0,
          start: 0,
          driftX: 0,
          driftY: 0,
          wobble: 0,
          scatterX: 0,
          scatterY: 0,
          shouldFadeQuickly: false,
        });
      }
    }
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  return { particles, textBoundaries };
}

function updateParticles(particles: Particle[], progress: number, multipliedSpread: number, density: number) {
  for (const particle of particles) {
    const shouldVaporize = progress >= (particle.start ?? 0);
    if (!shouldVaporize) continue;
    if (particle.speed === 0) {
      particle.angle = Math.random() * Math.PI * 2;
      particle.speed = 0.5 + Math.random();
      const reach = particle.speed * multipliedSpread * DRIFT_REACH;
      particle.driftX = Math.cos(particle.angle) * reach;
      particle.driftY = Math.sin(particle.angle) * reach * 0.6;
      particle.wobble = (Math.random() - 0.5) * 2;
      particle.shouldFadeQuickly = Math.random() > density;
    }
    const local = localProgress(progress, particle.start ?? 0);
    const fade = particle.shouldFadeQuickly ? Math.min(1, local * 2) : local;
    particle.opacity = particle.originalAlpha * (1 - fade);
    const travel = local * (2 - local);
    const wobble = Math.sin(local * Math.PI * 3 + particle.angle) * particle.wobble * multipliedSpread * 4 * local;
    particle.x = particle.originalX + particle.driftX * travel + wobble;
    particle.y = particle.originalY + particle.driftY * travel;
  }
}

function renderParticles(ctx: CanvasRenderingContext2D, particles: Particle[], bufferRef: React.RefObject<ImageData | null>, canvas: VaporizeCanvas) {
  const w = canvas.width;
  const h = canvas.height;
  if (w <= 0 || h <= 0) return;
  let buf = bufferRef.current;
  if (!buf || buf.width !== w || buf.height !== h) {
    buf = ctx.createImageData(w, h);
    bufferRef.current = buf;
  }
  const data = buf.data;
  data.fill(0);
  const size = Math.max(1, canvas.particleSize || 1);
  for (const p of particles) {
    const a = p.opacity;
    if (a <= 0.01) continue;
    const alpha = a > 1 ? 255 : (a * 255) | 0;
    const px = p.x | 0;
    const py = p.y | 0;
    for (let dy = 0; dy < size; dy++) {
      const y = py + dy;
      if (y < 0 || y >= h) continue;
      let idx = (y * w + px) * 4;
      for (let dx = 0; dx < size; dx++) {
        const x = px + dx;
        if (x >= 0 && x < w) {
          data[idx] = p.r;
          data[idx + 1] = p.g;
          data[idx + 2] = p.b;
          data[idx + 3] = alpha;
        }
        idx += 4;
      }
    }
  }
  ctx.putImageData(buf, 0, 0);
}

function assignStarts(particles: Particle[], boundaries: TextBoundaries | undefined, order: PhaseOrder) {
  const width = boundaries?.width || 1;
  const left = boundaries?.left ?? 0;
  for (const particle of particles) {
    if (order === "together") {
      particle.start = 0;
      continue;
    }
    const frac = Math.max(0, Math.min(1, (particle.originalX - left) / width));
    particle.start = (order === "right-to-left" ? 1 - frac : frac) * SWEEP_SPAN;
  }
}

function localProgress(e: number, start = 0) {
  const span = 1 - start;
  if (span <= 0) return e >= start ? 1 : 0;
  return Math.max(0, Math.min(1, (e - start) / span));
}

function assignScatter(particles: Particle[], spread: number) {
  const reach = Math.max(20, spread * 60);
  for (const particle of particles) {
    const angle = Math.random() * Math.PI * 2;
    const dist = (0.4 + Math.random() * 0.6) * reach;
    particle.scatterX = particle.originalX + Math.cos(angle) * dist;
    particle.scatterY = particle.originalY + Math.sin(angle) * dist * 0.5;
  }
}

function resetParticles(particles: Particle[]) {
  for (const p of particles) {
    p.x = p.originalX;
    p.y = p.originalY;
    p.opacity = p.originalAlpha;
    p.speed = 0;
    p.driftX = 0;
    p.driftY = 0;
  }
}

// ------------------------------------------------------------ //
// CALCULATE VAPORIZE SPREAD
// ------------------------------------------------------------ //
function calculateVaporizeSpread(fontSize: number) {
  const points = [
    { size: 20, spread: 0.2 },
    { size: 50, spread: 0.5 },
    { size: 100, spread: 1.5 },
  ];
  if (fontSize <= points[0].size) return points[0].spread;
  if (fontSize >= points[points.length - 1].size) return points[points.length - 1].spread;
  let i = 0;
  while (i < points.length - 1 && points[i + 1].size < fontSize) i++;
  const p1 = points[i];
  const p2 = points[i + 1];
  return p1.spread + ((fontSize - p1.size) * (p2.spread - p1.spread)) / (p2.size - p1.size);
}

function parseColor(color: string | undefined): string {
  if (typeof color === "string" && color.trim()) return color.trim();
  return "rgb(153, 153, 153)";
}

/** Maps a value from one range to another, optionally clamping the result. */
function transformValue(input: number, inputRange: number[], outputRange: number[], clamp = false): number {
  const [inputMin, inputMax] = inputRange;
  const [outputMin, outputMax] = outputRange;
  const progress = (input - inputMin) / (inputMax - inputMin);
  let result = outputMin + progress * (outputMax - outputMin);
  if (clamp) {
    result = outputMax > outputMin
      ? Math.min(Math.max(result, outputMin), outputMax)
      : Math.min(Math.max(result, outputMax), outputMin);
  }
  return result;
}

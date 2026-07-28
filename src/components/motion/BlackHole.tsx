"use client";

// Adapted from Originkit's "Black Hole" (originkit.dev/components/black-hole).
// Pure Canvas2D, so there's no CDN/bundling issue to route around like the
// other motion/ components — the changes here are purely tonal: brand colors
// (papel/cobre/musgo) instead of the stock white palette, a transparent void
// that blends into --tinta instead of a hardcoded pure-black disc, a lower
// particle count (this runs continuously behind Hero copy, not alone on a
// canvas demo page), and a prefers-reduced-motion bailout to match the rest
// of the site's motion components.
import { useRef, useEffect, useCallback, useState, type CSSProperties } from "react";

type Particle = {
  angle: number;
  radius: number;
  height: number;
  speedOffset: number;
  colorIdx: number;
};

const PERSPECTIVE = 1300;

interface Props {
  voidRadius?: number;
  voidX?: number; // % across canvas
  voidY?: number; // % down canvas
  voidColor?: string;
  particleCount?: number;
  particleSize?: number;
  colors?: string[];
  outerRadius?: number; // % of half-width
  tilt?: number;
  tiltSideway?: number;
  trail?: number; // 0-1, higher = longer trails
  orbitSpeed?: number;
  className?: string;
  style?: CSSProperties;
}

export function BlackHole({
  voidRadius = 34,
  voidX = 78,
  voidY = 24,
  voidColor = "#14171c", // --tinta, so the event horizon blends into the page background
  particleCount = 380,
  particleSize: particleSizeRaw = 3,
  colors = ["#ede7db", "#b5652b", "#46543f"], // papel, cobre, musgo
  outerRadius = 55,
  tilt = 24,
  tiltSideway = 155,
  trail = 0.92,
  orbitSpeed = 3,
  className,
  style,
}: Props) {
  const particleSize = Math.max(0.5, particleSizeRaw);
  const trailAlpha = Math.max(0.02, 1 - Math.min(0.98, trail));

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const sizeRef = useRef({ w: 600, h: 600 });
  const [sizeVersion, setSizeVersion] = useState(0);

  const outerRadFromSize = useCallback(
    (w: number) => {
      const maxR = w / 2;
      const pct = Math.max(0, Math.min(100, outerRadius)) / 100;
      return voidRadius + pct * (maxR - voidRadius);
    },
    [voidRadius, outerRadius]
  );

  const initParticles = useCallback(
    (count: number, horizonRad: number, outerRad: number, colorsLength: number) => {
      const pts: Particle[] = [];
      for (let i = 0; i < count; i++) {
        const radius = horizonRad + Math.pow(Math.random(), 2) * (outerRad - horizonRad);
        pts.push({
          angle: Math.random() * Math.PI * 2,
          radius,
          height: (Math.random() - 0.5) * 16,
          speedOffset: 0.75 + Math.random() * 0.5,
          colorIdx: Math.floor(Math.random() * colorsLength),
        });
      }
      particlesRef.current = pts;
    },
    []
  );

  useEffect(() => {
    const { w } = sizeRef.current;
    initParticles(particleCount, voidRadius, outerRadFromSize(w), colors.length);
  }, [particleCount, voidRadius, colors.length, initParticles, outerRadFromSize, sizeVersion]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const fgCanvas = fgCanvasRef.current;
    if (!container || !canvas || !fgCanvas) return;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        fgCanvas.width = width * dpr;
        fgCanvas.height = height * dpr;
        fgCanvas.style.width = `${width}px`;
        fgCanvas.style.height = `${height}px`;
        const prev = sizeRef.current;
        sizeRef.current = { w: width, h: height };
        if (prev.w !== width || prev.h !== height) setSizeVersion((v) => v + 1);
      }
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    const fgCanvas = fgCanvasRef.current;
    if (!canvas || !fgCanvas) return;
    const ctx = canvas.getContext("2d");
    const fgCtx = fgCanvas.getContext("2d");
    if (!ctx || !fgCtx) return;

    let lastTime = performance.now();
    let rafId = 0;

    const draw = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.667, 3);
      lastTime = now;

      const { w, h } = sizeRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      fgCtx.globalAlpha = 1;

      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = `rgba(0, 0, 0, ${trailAlpha})`;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";

      fgCtx.globalCompositeOperation = "destination-out";
      fgCtx.fillStyle = `rgba(0, 0, 0, ${trailAlpha})`;
      fgCtx.fillRect(0, 0, w, h);
      fgCtx.globalCompositeOperation = "source-over";

      const outerRad = outerRadFromSize(w);
      const voidCx = (voidX / 100) * w;
      const voidCy = (voidY / 100) * h;

      const pts = particlesRef.current;
      const tiltRad = (tilt * Math.PI) / 180;
      const tiltSidewayRad = (tiltSideway * Math.PI) / 180;

      type ProjectedPt = { x: number; y: number; size: number; alpha: number; z: number; color: string };
      const backgroundParticles: ProjectedPt[] = [];
      const foregroundParticles: ProjectedPt[] = [];

      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const speedFactor = Math.sqrt(voidRadius / Math.max(pt.radius, 10));
        const localOrbitSpeed = orbitSpeed * speedFactor * pt.speedOffset;
        pt.angle += localOrbitSpeed * 0.012 * dt;

        if (pt.radius < voidRadius) {
          pt.radius = voidRadius + 0.7 * (outerRad - voidRadius) + Math.random() * 0.3 * (outerRad - voidRadius);
          pt.angle = Math.random() * Math.PI * 2;
          pt.height = (Math.random() - 0.5) * 16;
          continue;
        }

        const cosA = Math.cos(pt.angle);
        const sinA = Math.sin(pt.angle);
        const x_base = pt.radius * cosA;
        const y_base = pt.height;
        const z_base = pt.radius * sinA;

        const x1 = x_base;
        const y1 = y_base * Math.cos(tiltRad) + z_base * Math.sin(tiltRad);
        const z1 = -y_base * Math.sin(tiltRad) + z_base * Math.cos(tiltRad);

        const x3d = x1 * Math.cos(tiltSidewayRad) - y1 * Math.sin(tiltSidewayRad);
        const y3d = x1 * Math.sin(tiltSidewayRad) + y1 * Math.cos(tiltSidewayRad);
        const z3d = z1;

        const scale = PERSPECTIVE / (PERSPECTIVE + z3d);
        const px = voidCx + x3d * scale;
        const py = voidCy + y3d * scale;

        if (px < -30 || px > w + 30 || py < -30 || py > h + 30) continue;

        const size = Math.max(0.3, particleSize * scale);
        const alpha = Math.max(0.35, 1 - ((z3d + outerRad) / (2 * outerRad)) * 0.45);
        const color = colors[pt.colorIdx % colors.length];
        const projectedPt: ProjectedPt = { x: px, y: py, size, alpha, z: z3d, color };

        if (z3d >= 0) backgroundParticles.push(projectedPt);
        else foregroundParticles.push(projectedPt);
      }

      backgroundParticles.sort((a, b) => b.z - a.z);
      foregroundParticles.sort((a, b) => b.z - a.z);

      for (const pt of backgroundParticles) {
        ctx.globalAlpha = pt.alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Event horizon — a soft void that fades into the page background
      // rather than punching a hard black circle into it.
      const sphereGrad = ctx.createRadialGradient(
        voidCx - voidRadius * 0.25,
        voidCy - voidRadius * 0.3,
        voidRadius * 0.05,
        voidCx,
        voidCy,
        voidRadius
      );
      sphereGrad.addColorStop(0, voidColor);
      sphereGrad.addColorStop(0.7, voidColor);
      sphereGrad.addColorStop(1, `${voidColor}00`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(voidCx, voidCy, voidRadius, 0, Math.PI * 2);
      ctx.fill();

      for (const pt of foregroundParticles) {
        fgCtx.globalAlpha = pt.alpha;
        fgCtx.fillStyle = pt.color;
        fgCtx.beginPath();
        fgCtx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        fgCtx.fill();
      }
      fgCtx.globalAlpha = 1;

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [voidX, voidY, voidRadius, voidColor, particleSize, colors, outerRadFromSize, tilt, tiltSideway, trailAlpha, orbitSpeed]);

  return (
    <div
      ref={containerRef}
      aria-hidden
      className={className}
      style={{ position: "absolute", inset: 0, overflow: "hidden", ...style }}
    >
      <canvas ref={canvasRef} style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }} />
      <canvas
        ref={fgCanvasRef}
        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none" }}
      />
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { PROCESS_STAGES } from "@/data/portfolio";
import { usePortfolioData } from "./PortfolioDataProvider";

/**
 * Exact Neutomni Process Section (Desktop + Mobile video parity):
 * - Desktop (`>= 1024px`):
 *   - True mathematical catenary arches + continuous-vertex polygon wheel (4 -> 12 -> circle)
 *   - 4 crimson cards start low at the bottom edge and rise sequentially (01 -> 02 -> 03 -> 04)
 *     to uniform 100% height as the rolling wheel glides across!
 * - Mobile (`< 1024px`, matching mobile/sheet_01 Row 3-4):
 *   - Sticky 100svh stage inside 320vh outer track
 *   - Live catenary arches + rolling polygon-to-circle wheel runs full-width ON MOBILE TOO
 *   - 4 full-height crimson cards slide horizontally (`translateX(0 -> -300%)`) synced to scroll
 *     right behind the rolling wheel!
 */
export function ProcessSection() {
  const { profile: PROFILE } = usePortfolioData();
  const outerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const mobileTrackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const outer = outerRef.current;
    const sticky = stickyRef.current;
    const canvas = canvasRef.current;
    if (!outer || !sticky || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const N_MIN = 4;
    const N_MAX = 12;
    const C_LINE = "white";
    const C_AXLE = "rgba(255, 255, 255, 0.72)";
    const MOBILE_BP = 1023;
    const MARGIN_X = 0;
    const BOTTOM_MARGIN_DESKTOP = 340;
    const BOTTOM_MARGIN_MOBILE = 260;
    const VERTICAL_POS = 0.5;
    const SMOOTHING = 0.2;
    const STOP_EPSILON = 0.0005;
    const SCROLL_OFFSET_DESKTOP = 0.1;
    const SCROLL_OFFSET_MOBILE = 0;
    const PHASE2 = 0.3;

    // Desktop stepped start heights matching desktop/sheet_02 Row 2-3 (dramatic rise!)
    const INITIAL_HEIGHTS = [58, 46, 36, 28];

    let W = 0;
    let H = 0;
    let R = 0;
    let dpr = 1;
    let isMobile = false;
    let targetProgress = 0;
    let progress = 0;
    let rafId: number | null = null;
    let scrollDirty = false;
    let scrollable = 0;
    let offsetFrac = 0;
    let xLeft = 0;
    let xRight = 0;
    let tEntry = 0;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const easeInOut = (t: number) => t * t * (3 - 2 * t);
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

    const idealCache: Record<number, Float64Array> = {};
    function idealVerts(n: number, r: number): Float64Array {
      let base = idealCache[n];
      if (!base) {
        base = new Float64Array(n * 2);
        for (let i = 0; i < n; i++) {
          const angle = Math.PI / 2 + (2 * Math.PI * i) / n;
          base[i * 2] = Math.cos(angle);
          base[i * 2 + 1] = Math.sin(angle);
        }
        idealCache[n] = base;
      }
      const v = new Float64Array(n * 2);
      for (let i = 0; i < n * 2; i++) v[i] = base[i] * r;
      return v;
    }

    function alignedIdealVerts(
      n: number,
      r: number,
      refx: number,
      refy: number
    ): Float64Array {
      const raw = idealVerts(n, r);
      const refAngle = Math.atan2(refy, refx);
      let best = 0;
      let bestDiff = Infinity;
      for (let o = 0; o < n; o++) {
        const a = Math.atan2(raw[o * 2 + 1], raw[o * 2]);
        let d = Math.abs(a - refAngle);
        if (d > Math.PI) d = 2 * Math.PI - d;
        if (d < bestDiff) {
          bestDiff = d;
          best = o;
        }
      }
      const out = new Float64Array(n * 2);
      for (let i = 0; i < n; i++) {
        const s = ((i + best) % n) * 2;
        out[i * 2] = raw[s];
        out[i * 2 + 1] = raw[s + 1];
      }
      return out;
    }

    function continuousVerts(nf: number, r: number): Float64Array {
      const nLo = Math.floor(nf);
      const frac = nf - nLo;
      if (frac < 1e-9) return idealVerts(nLo, r);

      const nHi = nLo + 1;
      const base = idealVerts(nLo, r);
      const start = new Float64Array(nHi * 2);
      start[0] = base[0];
      start[1] = base[1];
      start[2] = (base[0] + base[2]) / 2;
      start[3] = (base[1] + base[3]) / 2;
      for (let i = 2; i < nHi; i++) {
        start[i * 2] = base[(i - 1) * 2];
        start[i * 2 + 1] = base[(i - 1) * 2 + 1];
      }
      const target = alignedIdealVerts(nHi, r, base[0], base[1]);
      const out = new Float64Array(nHi * 2);
      for (let i = 0; i < nHi * 2; i++) out[i] = lerp(start[i], target[i], frac);
      return out;
    }

    function updateCards(p: number) {
      if (isMobile) {
        // Mobile: horizontal slide across the 4 full-width crimson cards synced to scroll!
        if (mobileTrackRef.current) {
          const maxShiftPct = (PROCESS_STAGES.length - 1) * 100;
          const shift = p * maxShiftPct;
          mobileTrackRef.current.style.transform = `translate3d(-${shift.toFixed(2)}%, 0, 0)`;
        }
        return;
      }

      cardRefs.current.forEach((el, idx) => {
        if (!el) return;
        const startH = INITIAL_HEIGHTS[idx] ?? 100;
        const localStart = idx * 0.17;
        const localEnd = Math.min(1, localStart + 0.42);
        const localP = Math.max(
          0,
          Math.min(1, (p - localStart) / Math.max(0.01, localEnd - localStart))
        );
        const eased = easeInOut(localP);
        const hPct = lerp(startH, 100, eased);
        el.style.height = `${hPct.toFixed(2)}%`;
      });
    }

    function render(p: number) {
      if (!ctx || W === 0 || H === 0) return;
      const t = p < 0 ? 0 : p > 1 ? 1 : p;

      updateCards(t);

      const span = xRight - xLeft;
      const wheelX = lerp(xLeft, xRight, t);

      const tMorphRaw = Math.max(0, (t - tEntry) / Math.max(0.001, 1 - tEntry));
      const tMorph = easeInOut(Math.min(1, tMorphRaw));

      const tPoly = Math.min(tMorph / PHASE2, 1);
      const tCirc = Math.max(0, (tMorph - PHASE2) / (1 - PHASE2));
      const circT = easeInOut(tCirc);

      const nf = N_MIN + tPoly * (N_MAX - N_MIN);
      const nLo = Math.floor(nf);
      const nHi = Math.min(N_MAX, nLo + 1);
      const frac = nf - nLo;

      const sLo = 2 * R * Math.sin(Math.PI / nLo);
      const sHi = 2 * R * Math.sin(Math.PI / nHi);
      const s = lerp(sLo, sHi, frac);

      const aLo = R * Math.cos(Math.PI / nLo);
      const aHi = R * Math.cos(Math.PI / nHi);
      const a = lerp(aLo, aHi, frac);

      const bottomMargin = isMobile ? BOTTOM_MARGIN_MOBILE : BOTTOM_MARGIN_DESKTOP;
      const roadPeakY = (H - bottomMargin) * VERTICAL_POS + a + (isMobile ? 20 : 40);
      const axleY = roadPeakY - (a + (R - a) * circT);

      ctx.clearRect(0, 0, W, H);

      /* ── Catenary arches road ── */
      const firstPeakX = xLeft + Math.ceil((-xLeft - s) / s) * s;
      const numArches = Math.ceil((W + s * 2) / s) + 2;
      const steps = Math.max(48, Math.round(s));
      const invA = 1 / a;
      const oneMinusCirc = 1 - circT;

      ctx.beginPath();
      for (let ai = 0; ai < numArches; ai++) {
        const peakX = firstPeakX + ai * s;
        const archLeft = peakX - s / 2;
        for (let si = 0; si <= steps; si++) {
          const frac2 = si / steps;
          const lx = archLeft + frac2 * s;
          const localX = lx - peakX;
          const catenaryY = roadPeakY + a * Math.cosh(localX * invA) - a;
          const worldY = catenaryY * oneMinusCirc + roadPeakY * circT;
          if (si === 0) ctx.moveTo(lx, worldY);
          else ctx.lineTo(lx, worldY);
        }
      }
      ctx.strokeStyle = C_LINE;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      /* ── Rolling continuous-vertex polygon wheel ── */
      const d = t * span;
      const rotation = (d / s) * ((2 * Math.PI) / nf) - Math.PI / nf;
      const verts = continuousVerts(nf, R);
      const vCount = verts.length / 2;

      ctx.save();
      ctx.translate(wheelX, axleY);
      ctx.rotate(rotation);
      ctx.beginPath();

      if (circT < 0.999) {
        const STEPS = isMobile ? 120 : 320;
        const per = vCount / STEPS;
        for (let i = 0; i <= STEPS; i++) {
          const vi = i * per;
          const vi0 = Math.floor(vi) % vCount;
          const vi1 = (vi0 + 1) % vCount;
          const vf = vi - Math.floor(vi);
          const px = lerp(verts[vi0 * 2], verts[vi1 * 2], vf);
          const py = lerp(verts[vi0 * 2 + 1], verts[vi1 * 2 + 1], vf);
          const pr = Math.sqrt(px * px + py * py);
          const scale = lerp(pr, R, circT) / Math.max(0.001, pr);
          const bx = px * scale;
          const by = py * scale;
          if (i === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }
        ctx.closePath();
      } else {
        ctx.arc(0, 0, R, 0, Math.PI * 2);
      }

      ctx.strokeStyle = C_LINE;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Axle hub dot
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = C_LINE;
      ctx.fill();
      ctx.restore();

      /* ── Dashed horizontal axle guide ── */
      ctx.save();
      ctx.strokeStyle = C_AXLE;
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 10]);
      ctx.beginPath();
      ctx.moveTo(0, axleY);
      ctx.lineTo(W, axleY);
      ctx.stroke();
      ctx.restore();
    }

    function animate() {
      progress = lerp(progress, targetProgress, SMOOTHING);
      if (Math.abs(targetProgress - progress) < STOP_EPSILON) {
        progress = targetProgress;
      }
      render(progress);
      rafId =
        Math.abs(targetProgress - progress) >= STOP_EPSILON
          ? window.requestAnimationFrame(animate)
          : null;
    }

    function updateTargetProgress() {
      if (!outer) return;
      const rect = outer.getBoundingClientRect();
      const scrolled = Math.max(0, -rect.top);
      const rawProgress =
        scrollable > 0 ? Math.min(1, scrolled / scrollable) : 0;
      targetProgress = Math.max(
        0,
        (rawProgress - offsetFrac) / Math.max(0.001, 1 - offsetFrac)
      );

      if (prefersReduced) {
        progress = 1;
        render(1);
        return;
      }
      if (!rafId) rafId = window.requestAnimationFrame(animate);
    }

    function onScroll() {
      if (scrollDirty) return;
      scrollDirty = true;
      window.requestAnimationFrame(() => {
        scrollDirty = false;
        updateTargetProgress();
      });
    }

    function resize() {
      if (!outer || !sticky || !canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = sticky.clientWidth || window.innerWidth;
      const cssH = sticky.clientHeight || window.innerHeight;

      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineJoin = "round";
      ctx.lineCap = "round";

      W = cssW;
      H = cssH;
      isMobile = window.innerWidth <= MOBILE_BP;

      const RADIUS_SCALE = isMobile ? 0.145 : 0.125;
      R = Math.min(W, H) * RADIUS_SCALE;

      scrollable = Math.max(0, outer.offsetHeight - window.innerHeight);
      offsetFrac = isMobile ? SCROLL_OFFSET_MOBILE : SCROLL_OFFSET_DESKTOP;
      xLeft = isMobile ? R + 16 : -R;
      xRight = W - MARGIN_X - R - (isMobile ? 16 : 0);
      tEntry = isMobile ? 0.05 : (2 * R + MARGIN_X) / Math.max(1, xRight - xLeft);

      updateTargetProgress();
      render(prefersReduced ? 1 : progress);
    }

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    resize();

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      id="process"
      className="relative bg-canvas text-crimson pt-8 md:pt-20"
    >
      {/* Editorial Philosophy Intro */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 pb-16 md:pb-28">
        {/* Monospace Equation Strip */}
        <div
          data-reveal="blur"
          className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-8 gap-y-2 font-mono text-[10px] sm:text-[12px] tracking-[0.14em] uppercase text-crimson pb-12 md:pb-24"
        >
          <span>{PROFILE.heroEquation[0]}</span>
          <span className="opacity-50">+</span>
          <span>{PROFILE.heroEquation[1]}</span>
          <span className="opacity-50">+</span>
          <span>{PROFILE.heroEquation[2]}</span>
          <span className="opacity-50">=</span>
          <span className="font-semibold">{PROFILE.heroEquation[3]}</span>
        </div>

        {/* Asymmetric Manifesto + Portrait Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
          {/* Left Manifesto */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-8 lg:gap-20">
            <h2
              data-reveal="blur"
              className="text-[clamp(1.85rem,3.6vw,3.35rem)] leading-[1.08] tracking-[-0.025em] font-normal"
            >
              <span className="reveal-line block">
                Great software isn&apos;t
              </span>
              <span className="reveal-line block">hidden plumbing.</span>
              <span className="reveal-line font-serif italic block mt-1">
                It&apos;s the sharpest point of what you ship.
              </span>
            </h2>

            <p
              data-reveal="blur"
              className="max-w-sm text-[13.5px] sm:text-[15px] leading-relaxed text-crimson/80"
            >
              Full-stack architecture, agentic AI workflows, data pipelines, and
              custom embedded hardware. I cover the whole stack so products
              never stall at the handoff.{" "}
              <span className="font-serif italic text-crimson">
                One engineer → End-to-end.
              </span>
            </p>
          </div>

          {/* Right Portrait + Path Statement */}
          <div className="lg:col-start-7 lg:col-span-6 flex flex-col gap-8">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-5">
              <div className="relative w-full max-w-[340px] sm:w-64 lg:w-72 aspect-square overflow-hidden bg-surface border border-crimson/15 shrink-0">
                <img
                  src={PROFILE.portraitUrl}
                  alt="Aakash — Full-Stack, AI and Embedded Systems Engineer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-crimson/70 leading-relaxed pb-1">
                <div>AAKASH // {PROFILE.handle}</div>
                <div>{PROFILE.location}</div>
              </div>
            </div>

            <h3
              data-reveal="blur"
              className="text-[clamp(1.75rem,3.4vw,3.15rem)] leading-[1.1] tracking-[-0.025em] font-normal"
            >
              <span className="reveal-line block">
                First, I map where the system breaks →
              </span>
              <span className="reveal-line font-serif italic block">
                then I build the clearest path from silicon to browser.
              </span>
            </h3>
          </div>
        </div>
      </div>

      {/* Exact Neutomni #pw_long (300vh mobile / 420vh desktop) + sticky 100svh */}
      <div
        id="pw_long"
        ref={outerRef}
        className="relative w-full h-[300vh] lg:h-[420vh]"
      >
        <div
          id="pw-sticky"
          ref={stickyRef}
          className="sticky top-0 w-full h-[100svh] lg:h-screen bg-canvas flex flex-col justify-between px-4 sm:px-6 md:px-8 pt-16 pb-5 md:pb-7 overflow-hidden"
        >
          {/* Top Stage Header (Mobile: phrase + pill on row 1, A -> B on row 2; Desktop: single row) */}
          <div className="max-w-[1440px] w-full mx-auto flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 lg:gap-4 pb-4 lg:pb-5 shrink-0">
            {/* Desktop A -> B left */}
            <div className="hidden lg:flex items-center gap-14 font-mono text-[12px] tracking-[0.12em] uppercase">
              <span>A</span>
              <span aria-hidden="true">→</span>
              <span>B</span>
            </div>

            {/* Phrase + Mobile Oval Pill Row */}
            <div className="flex items-center justify-between gap-4 lg:contents">
              <p className="text-[13px] sm:text-[15px] leading-snug max-w-[230px] sm:max-w-xs">
                The stack can get <span className="font-serif italic">bumpy</span>.
                I keep things <span className="font-serif italic">shipping</span>{" "}
                regardless.
              </p>

              <div className="oval-pill text-crimson border-crimson text-sm sm:text-base px-4 sm:px-7 py-1.5 shrink-0">
                How I Build
              </div>
            </div>

            {/* Mobile A -> B second line (matches mobile/sheet_01 row 3!) */}
            <div className="flex lg:hidden items-center justify-between max-w-[220px] font-mono text-[11px] tracking-[0.12em] uppercase pt-1">
              <span>A</span>
              <span aria-hidden="true">→</span>
              <span>B</span>
            </div>
          </div>

          {/* Stage Container with Synced Catenary/Polygon Canvas (active on BOTH Desktop & Mobile!) */}
          <div className="relative max-w-[1440px] w-full mx-auto flex-1 min-h-0 flex items-end overflow-hidden">
            <canvas
              id="pw-canvas"
              ref={canvasRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20"
            />

            {/* DESKTOP: 4 Stepped Vertical Crimson Cards */}
            <div className="hidden lg:grid grid-cols-4 gap-4 w-full h-full items-end">
              {PROCESS_STAGES.map((stage, idx) => (
                <article
                  key={stage.index}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  className="process-card relative bg-crimson text-white p-5 xl:p-6 flex flex-col justify-between overflow-hidden"
                >
                  <div className="font-mono text-[12px] tracking-[0.14em] opacity-90 shrink-0">
                    {stage.index}
                  </div>

                  <div className="mt-auto pt-4">
                    <h3 className="text-xl xl:text-[26px] leading-[1.1] tracking-[-0.02em] font-normal">
                      <span className="block">{stage.titleSans}</span>
                      <span className="font-serif italic block">
                        {stage.titleItalic}
                      </span>
                    </h3>
                    <p className="mt-2.5 text-[12.5px] xl:text-[13px] leading-[1.48] text-white/90">
                      {stage.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            {/* MOBILE: Horizontal Sliding 4 Crimson Cards Behind Rolling Catenary Wheel! */}
            <div className="lg:hidden w-full h-full overflow-hidden">
              <div
                ref={mobileTrackRef}
                className="flex w-full h-full will-change-transform"
              >
                {PROCESS_STAGES.map((stage) => (
                  <article
                    key={stage.index}
                    className="w-full shrink-0 h-full pr-2"
                  >
                    <div className="bg-crimson text-white w-full h-full p-6 flex flex-col justify-between">
                      <div className="font-mono text-[12px] tracking-[0.14em] opacity-90">
                        {stage.index}
                      </div>

                      <div className="mt-auto pb-2">
                        <h3 className="text-3xl leading-[1.08] tracking-[-0.02em] font-normal">
                          <span className="block">{stage.titleSans}</span>
                          <span className="font-serif italic block">
                            {stage.titleItalic}
                          </span>
                        </h3>
                        <p className="mt-3 text-[13.5px] leading-[1.55] text-white/90 max-w-sm">
                          {stage.description}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

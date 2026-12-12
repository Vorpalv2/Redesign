"use client";

import { useEffect, useRef, useState } from "react";
import {
  BatteryFull,
  Compass,
  FileCode2,
  FileText,
  FolderOpen,
  Search,
  Wifi,
} from "lucide-react";
import {
  CAPABILITY_TICKETS,
  CapabilityTicket,
  REPO_ARCHIVE,
  STACK_JSON,
} from "@/data/portfolio";
import { usePortfolioData } from "./PortfolioDataProvider";

type DeviceKind = "macbook" | "iphone";

/**
 * Exact inverse screen-aperture layout metrics measured pixel-by-pixel from the
 * official Apple Design Resources transparent PNGs (with 2px overlap guard to prevent hairlines).
 * - MacBook Air Midnight (3540×2300, aperture 2880×1864 @ 329,218)
 * - iPhone 14 Pro Max Space Black (1421×2909, aperture 1290×2796 @ 67,55)
 */
const HARDWARE_FRAME_SPECS: Record<
  DeviceKind,
  {
    src: string;
    widthPct: string;
    heightPct: string;
    leftPct: string;
    topPct: string;
  }
> = {
  macbook: {
    src: "/images/macbook-air-midnight.png",
    widthPct: "123.0876%",
    heightPct: "123.6559%",
    leftPct: "-11.509%",
    topPct: "-11.828%",
  },
  iphone: {
    src: "/images/iphone-14-pro-max.png",
    widthPct: "110.4977%",
    heightPct: "104.1905%",
    leftPct: "-5.3655%",
    topPct: "-2.0415%",
  },
};

type DesktopWindowId = "faq" | "repos" | "portrait" | "stack";

interface WindowPos {
  x: number;
  y: number;
  z: number;
}

const EASE = "cubic-bezier(0.25, 0.46, 0.45, 0.94)";

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function easeInOutQuad(t: number) {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function TicketBarcode({ seed }: { seed: number[] }) {
  return (
    <div
      className="flex items-stretch justify-between h-10 w-full gap-[2px]"
      aria-hidden="true"
    >
      {seed.map((weight, idx) => (
        <div
          key={idx}
          className="bg-crimson barcode-bar"
          style={{
            flexGrow: weight,
            animationDelay: `${(idx % 6) * 0.25}s`,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Perforated Boarding-Pass Spec Ticket with:
 * - True scroll-driven 3D Y-rotation (`180deg -> 0deg`) from crimson spec back -> white front
 * - Playful torn-off stub tilt (`rotate(-2.2deg) translateY(3px)`) below the dashed line
 * - Barcode <-> solid crimson `[ Let's Talk ]` button swap on hover/tap (matching mobile/sheet_02-03!)
 */
function ScrubbedTicketCard({
  ticket,
  rotateY,
  translateY,
  opacity,
  stubTorn,
  manualFlip,
  onToggleFlip,
}: {
  ticket: CapabilityTicket;
  rotateY: number;
  translateY: number;
  opacity: number;
  stubTorn: boolean;
  manualFlip: boolean;
  onToggleFlip: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const effectiveRotateY = manualFlip ? (rotateY < 90 ? 180 : 0) : rotateY;
  const showCta = hovered || stubTorn;

  return (
    <div
      className="perspective-1200 w-full"
      style={{
        transform: `translate3d(0, ${translateY.toFixed(1)}px, 0)`,
        opacity,
        willChange: "transform, opacity",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={(e) => {
          e.stopPropagation();
          onToggleFlip();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggleFlip();
          }
        }}
        aria-label={`${ticket.title} spec ticket — click to flip`}
        className="preserve-3d relative w-full min-h-[395px] sm:min-h-[415px] cursor-pointer"
        style={{
          transform: `rotateY(${effectiveRotateY.toFixed(1)}deg)`,
          transition: manualFlip
            ? "transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)"
            : "transform 0.12s linear",
        }}
      >
        {/* FRONT FACE — Split Upper Body + Independently Tilting Tear-Off Stub */}
        <div className="backface-hidden absolute inset-0 flex flex-col">
          {/* Upper Ticket Body */}
          <div className="bg-white text-crimson rounded-t-[18px] rounded-b-[10px] shadow-[0_20px_50px_rgba(8,50,68,0.14)] p-5 sm:p-6 flex-1 flex flex-col justify-between">
            <div>
              <h3 className="font-serif italic text-[28px] sm:text-[32px] leading-tight tracking-[-0.02em] text-crimson">
                {ticket.title}
              </h3>
              <p className="mt-2 text-[12.5px] sm:text-[13px] leading-[1.52] text-crimson/85">
                {ticket.description.split(ticket.italicPhrase)[0]}
                <span className="font-serif italic text-[13.5px]">
                  {ticket.italicPhrase}
                </span>
                {ticket.description.split(ticket.italicPhrase)[1]}
              </p>
            </div>

            <ul className="mt-4 space-y-1.5 text-[12px] sm:text-[12.5px] font-medium text-crimson">
              {ticket.bullets.map((bullet, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span
                    className="mt-1.5 w-1.5 h-1.5 bg-crimson rotate-45 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Perforated Tear Line Gap */}
          <div className="mx-3 border-t-2 border-dashed border-white/80" />

          {/* Detachable / Tilting Lower Barcode -> CTA Stub (matches mobile/sheet_02-03!) */}
          <div
            className="bg-white text-crimson rounded-t-[10px] rounded-b-[18px] shadow-[0_20px_50px_rgba(8,50,68,0.14)] px-5 sm:px-6 py-4 flex flex-col gap-2.5 origin-top-left transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform: showCta
                ? "translateY(4px) rotate(2.6deg)"
                : "translateY(0px) rotate(0deg)",
            }}
          >
            <div className="flex items-baseline justify-between font-mono text-[10.5px] uppercase tracking-[0.08em]">
              <span className="opacity-75">{ticket.stackLabel}</span>
              <span className="text-[13px] font-semibold tracking-[0.05em]">
                {ticket.stackHeadline}
              </span>
            </div>

            {/* Crossfade Barcode <-> Crimson CTA Button */}
            <div className="relative h-10 w-full overflow-hidden">
              <div
                className="absolute inset-0 transition-opacity duration-300"
                style={{ opacity: showCta ? 0 : 1 }}
              >
                <TicketBarcode seed={ticket.barcodeSeed} />
              </div>
              <a
                href="#contact"
                onClick={(e) => e.stopPropagation()}
                className="absolute inset-0 flex items-center justify-center bg-crimson hover:bg-crimson-deep text-white font-sans text-[12.5px] font-medium tracking-wide rounded-sm transition-opacity duration-300"
                style={{
                  opacity: showCta ? 1 : 0,
                  pointerEvents: showCta ? "auto" : "none",
                }}
              >
                Start a Conversation
              </a>
            </div>

            <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.1em] text-crimson/80">
              <span>{ticket.stamp}</span>
              <span className="opacity-60">FLIP ↻</span>
            </div>
          </div>
        </div>

        {/* BACK FACE (Crimson Industrial Spec Tag — enters back-first like desktop/sheet_04!) */}
        <div className="backface-hidden rotate-y-180 absolute inset-0 bg-crimson text-white rounded-[18px] shadow-[0_24px_60px_rgba(8,50,68,0.18)] p-6 flex flex-col justify-between overflow-hidden">
          <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] border-b border-dashed border-white/35 pb-4">
            <span>{ticket.code}</span>
            <span className="px-2 py-0.5 border border-white/50 rounded-full">
              {ticket.shortTag}
            </span>
          </div>

          <div className="my-auto flex flex-col items-start gap-3">
            <div className="font-sans font-semibold text-6xl tracking-tight leading-none opacity-95">
              {ticket.shortTag}
            </div>
            <div className="font-serif italic text-xl opacity-90">
              {ticket.title}
            </div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.15em] opacity-75">
              » » » TEAR ALONG LINE « « «
            </p>
          </div>

          <div className="border-t border-dashed border-white/35 pt-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] opacity-85">
            <span>{ticket.stamp}</span>
            <span>CLICK TO FLIP ↻</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function WindowChrome({
  title,
  onClose,
  onDragStart,
}: {
  title: string;
  onClose: () => void;
  onDragStart?: (e: React.PointerEvent<HTMLDivElement>) => void;
}) {
  return (
    <div
      onPointerDown={onDragStart}
      className="flex items-center justify-between px-4 py-2 bg-white border-b border-crimson/15 select-none cursor-grab active:cursor-grabbing"
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          aria-label={`Close ${title}`}
          className="w-3.5 h-3.5 rounded-full bg-crimson hover:bg-crimson-deep transition-colors cursor-pointer"
        />
        <span
          className="w-3.5 h-3.5 bg-neutral-300 inline-block"
          style={{
            clipPath:
              "polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%)",
          }}
          aria-hidden="true"
        />
        <span
          className="w-3 h-3 bg-neutral-300 rotate-45 inline-block"
          aria-hidden="true"
        />
      </div>
      <span className="font-sans text-[13px] font-medium text-crimson">
        {title}
      </span>
      <div className="w-12" aria-hidden="true" />
    </div>
  );
}

/**
 * 4-Phase Unified Scroll Stage matching desktop/sheet_04–05 AND mobile/sheet_02–03:
 * - Phase 1 (0.00..0.16): Pure white -> radial sky-blue bloom expansion revealing "I keep my focus on / what actually ships"
 * - Phase 2 (0.16..0.56): Sequential scroll-scrubbed 3D card flips (back crimson -> front white)
 *   with torn-stub tilt & barcode-to-CTA swap (desktop: 3-col side-by-side; mobile: stacked in-place flip deck!)
 * - Phase 3 (0.56..0.78): Fullscreen Capabilities scales down to 0.46x bottom-left `Capabilities.html` window
 *   over the sunlit hillside Retro Desktop OS with draggable windows & right-edge icons!
 * - Phase 4 (0.78..1.00): The ENTIRE Retro Desktop OS zooms out inside a vintage pastel-blue CRT monitor
 *   (desktop) or vintage light-blue smartphone (mobile) floating on pure `#FFFFFF` white!
 */
export function CapabilitiesDesktopSection() {
  const { profile: PROFILE, faqLines: FAQ_LINES } = usePortfolioData();
  const outerRef = useRef<HTMLElement>(null);
  const desktopStageRef = useRef<HTMLDivElement>(null);
  const topZRef = useRef<number>(45);

  const [scrollP, setScrollP] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [vpSize, setVpSize] = useState({ w: 1440, h: 900 });
  const [prefersReduced, setPrefersReduced] = useState(false);

  const [manualFlipMap, setManualFlipMap] = useState<Record<string, boolean>>({});
  const [pricingMinimized, setPricingMinimized] = useState(false);
  const [pricingPos, setPricingPos] = useState({ x: 24, y: -76, z: 36 });

  const [openWindows, setOpenWindows] = useState<DesktopWindowId[]>(["faq"]);
  const [winPos, setWinPos] = useState<Record<DesktopWindowId, WindowPos>>({
    faq: { x: 640, y: 78, z: 37 },
    portrait: { x: 420, y: 112, z: 32 },
    repos: { x: 340, y: 138, z: 33 },
    stack: { x: 400, y: 100, z: 34 },
  });

  const [dateTimeLabel, setDateTimeLabel] = useState("Sat Dec 12  5:30 PM");
  const [iosTimeLabel, setIosTimeLabel] = useState("5:30");

  // Live IST clock for macOS Menu Bar & iOS Status Bar
  useEffect(() => {
    const updateClock = () => {
      try {
        const now = new Date();
        const datePart = new Intl.DateTimeFormat("en-US", {
          timeZone: PROFILE.timezone,
          weekday: "short",
          month: "short",
          day: "numeric",
        })
          .format(now)
          .replace(",", "");
        const timePart = new Intl.DateTimeFormat("en-US", {
          timeZone: PROFILE.timezone,
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }).format(now);
        setDateTimeLabel(`${datePart}  ${timePart}`);
        setIosTimeLabel(timePart.replace(/\s?(AM|PM)$/i, ""));
      } catch {
        setDateTimeLabel("New Delhi · IST");
        setIosTimeLabel("9:41");
      }
    };
    updateClock();
    const id = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(id);
  }, [PROFILE.timezone]);

  // Measure viewport & drive 60fps scroll progress across the 4 phases
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPrefersReduced(reduced);

    const syncViewport = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setVpSize({ w, h });
      setIsMobile(w < 1024);
      if (w >= 1024) {
        setWinPos((prev) => ({
          ...prev,
          faq: { ...prev.faq, x: Math.max(420, Math.round(w * 0.52)), y: 78 },
          portrait: { ...prev.portrait, x: Math.max(120, Math.round(w * 0.28)), y: 110 },
          repos: { ...prev.repos, x: Math.max(120, Math.round(w * 0.24)), y: 135 },
          stack: { ...prev.stack, x: Math.max(160, Math.round(w * 0.3)), y: 100 },
        }));
      }
    };
    syncViewport();

    let rafId: number | null = null;
    const updateProgress = () => {
      rafId = null;
      const outer = outerRef.current;
      if (!outer) return;
      const rect = outer.getBoundingClientRect();
      const scrollable = Math.max(1, outer.offsetHeight - window.innerHeight);
      const raw = clamp01(-rect.top / scrollable);
      setScrollP(raw);
      if (raw < 0.55) {
        setPricingMinimized(false);
      }
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", syncViewport, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", syncViewport);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const bringToFront = (id: DesktopWindowId | "pricing") => {
    const nextZ = ++topZRef.current;
    if (id === "pricing") {
      setPricingPos((prev) => ({ ...prev, z: nextZ }));
    } else {
      setWinPos((prev) => ({ ...prev, [id]: { ...prev[id], z: nextZ } }));
    }
  };

  const startDrag = (
    e: React.PointerEvent<HTMLDivElement>,
    id: DesktopWindowId | "pricing"
  ) => {
    if (isMobile) return;
    if (id === "pricing" && scrollP < 0.56) return;
    e.preventDefault();
    bringToFront(id);
    document.body.style.userSelect = "none";

    const startX = e.clientX;
    const startY = e.clientY;
    const initial =
      id === "pricing"
        ? { x: pricingPos.x, y: pricingPos.y }
        : { x: winPos[id].x, y: winPos[id].y };

    const stageRect = desktopStageRef.current?.getBoundingClientRect();
    const minY = 64;
    const maxX = stageRect ? stageRect.width - 280 : 900;
    const maxY = stageRect ? stageRect.height - 160 : 600;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (id === "pricing") {
        setPricingPos((prev) => ({
          ...prev,
          x: Math.max(0, Math.min(maxX, initial.x + dx)),
          y: Math.max(-maxY, Math.min(0, initial.y + dy)),
        }));
      } else {
        setWinPos((prev) => ({
          ...prev,
          [id]: {
            ...prev[id],
            x: Math.max(12, Math.min(maxX, initial.x + dx)),
            y: Math.max(minY, Math.min(maxY, initial.y + dy)),
          },
        }));
      }
    };

    const onUp = () => {
      document.body.style.userSelect = "";
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const openOrFocusWindow = (id: DesktopWindowId | "pricing") => {
    if (id === "pricing") {
      setPricingMinimized(false);
      bringToFront("pricing");
      return;
    }
    setOpenWindows((prev) => (prev.includes(id) ? prev : [...prev, id]));
    bringToFront(id);
  };

  const closeWindow = (id: DesktopWindowId | "pricing") => {
    if (id === "pricing") {
      setPricingMinimized(true);
      return;
    }
    setOpenWindows((prev) => prev.filter((item) => item !== id));
  };

  // =========================================================================
  // COMPUTE EXACT 4-PHASE INTERPOLATIONS
  // =========================================================================
  // Phase 1 (0.00 -> 0.16): White -> Radial sky-blue bloom expanding from bottom center
  const bloomT = prefersReduced ? 1 : easeOutCubic(clamp01(scrollP / 0.16));

  // Phase 2 (0.16 -> 0.54): Tickets rise & flip 180deg -> 0deg sequentially
  const cardsPhaseT = prefersReduced
    ? 1
    : clamp01((scrollP - 0.15) / (0.52 - 0.15));

  // Focus text softens softly as cards rise
  const focusBlurT = prefersReduced ? 0 : clamp01((scrollP - 0.18) / 0.18);

  // Phase 3 (0.56 -> 0.78): Fullscreen Capabilities scales down into bottom-left `Capabilities.html` window
  const isScaledDown = !prefersReduced && scrollP >= 0.56;
  const pricingScaleTarget = isMobile ? 0.44 : 0.46;

  // Phase 4 (0.78 -> 0.98): ENTIRE Retro Desktop OS zooms out into pre-rendered 3D MacBook Pro (desktop) / iPhone 14 Pro Max (mobile)
  const deviceZoomT = prefersReduced
    ? 0
    : easeInOutQuad(clamp01((scrollP - 0.78) / 0.18));

  const activeDevice: DeviceKind = isMobile ? "iphone" : "macbook";
  const isCompactScreen = isMobile;

  const targetScale =
    activeDevice === "iphone"
      ? 1 - deviceZoomT * 0.28
      : 1 - deviceZoomT * 0.36;
  const targetTranslateY =
    activeDevice === "macbook"
      ? vpSize.h * 0.025 * deviceZoomT
      : vpSize.h * 0.02 * deviceZoomT;

  const frameSpec = HARDWARE_FRAME_SPECS[activeDevice];

  // Compute each ticket's scroll-scrubbed 3D flip & rise
  const getDesktopTicketAnim = (idx: number) => {
    if (prefersReduced) {
      return { rotateY: 0, translateY: 0, opacity: 1, stubTorn: false };
    }
    const start = idx * 0.22;
    const localT = clamp01((cardsPhaseT - start) / 0.48);
    const rise = (1 - easeOutCubic(clamp01(localT * 1.4))) * 260;
    const flipT = easeInOutQuad(clamp01((localT - 0.18) / 0.75));
    const rotateY = 180 * (1 - flipT);
    const opacity = clamp01(localT * 4);
    return { rotateY, translateY: rise, opacity, stubTorn: false };
  };

  // Mobile stacked in-place flip deck (matching mobile/sheet_02 Row 3 -> mobile/sheet_03 Row 1!)
  const getMobileTicketAnim = (idx: number) => {
    if (prefersReduced) {
      return {
        rotateY: 0,
        translateY: 0,
        opacity: idx === 0 ? 1 : 0,
        stubTorn: false,
      };
    }
    const slice = 1 / CAPABILITY_TICKETS.length; // 0.333 each
    const start = idx * slice;
    const localT = clamp01((cardsPhaseT - start) / slice);

    if (idx > 0 && cardsPhaseT < start) {
      return { rotateY: 180, translateY: 220, opacity: 0, stubTorn: false };
    }
    const rise = (1 - easeOutCubic(clamp01(localT * 2.1))) * 190;
    const flipT = easeInOutQuad(clamp01((localT - 0.08) / 0.42));
    const rotateY = 180 * (1 - flipT);
    // Late in each card's scroll window, playfully tilt stub & swap barcode -> CTA just like mobile video!
    const stubTorn = localT > 0.62;
    return {
      rotateY,
      translateY: rise,
      opacity: clamp01(localT * 5),
      stubTorn,
    };
  };

  const DESKTOP_ICONS: Array<{
    id: DesktopWindowId | "pricing";
    label: string;
    kind: "photo" | "html" | "folder" | "md" | "json";
  }> = [
    { id: "portrait", label: "Aakash.jpg", kind: "photo" },
    { id: "pricing", label: "Capabilities.html", kind: "html" },
    { id: "repos", label: "Repos.dir", kind: "folder" },
    { id: "faq", label: "FAQ.md", kind: "md" },
    { id: "stack", label: "Stack.json", kind: "json" },
  ];

  return (
    <section
      id="capabilities"
      ref={outerRef}
      className="relative w-full h-[480vh] lg:h-[520vh] bg-canvas"
    >
      {/* Anchor marker for #desktop jump link (lands right in Phase 3 Retro Desktop view!) */}
      <div
        id="desktop"
        className="pointer-events-none absolute top-[64%] left-0 w-full h-1"
        aria-hidden="true"
      />

      {/* Sticky 100svh/100vh Studio Backdrop (pure #FFFFFF white revealed during Phase 1 & Phase 4 hardware zoom-out!) */}
      <div className="sticky top-0 w-full h-[100svh] lg:h-screen overflow-hidden bg-canvas flex items-center justify-center">
        {/* =================================================================
            PHASE 4 HARDWARE ZOOM-OUT SHELL (Pre-rendered 3D PNG + Pure 2D CSS scale)
            Zero WebGL runtime overhead, zero rAF loops, locked 60fps compositing!
            ================================================================= */}
        <div
          className="relative z-20 w-full h-full flex flex-col items-center justify-center will-change-transform shrink-0 overflow-visible"
          style={{
            transformOrigin: "50% 50%",
            transform:
              deviceZoomT <= 0.004
                ? "none"
                : `translate3d(0px, ${targetTranslateY.toFixed(
                    1
                  )}px, 0px) scale(${targetScale.toFixed(4)})`,
          }}
        >
          {/* Soft Grounded Studio Shadow underneath the MacBook Air / iPhone chassis (never bleeds onto screen!) */}
          {deviceZoomT > 0.12 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-0 rounded-[50%] blur-2xl"
              style={{
                left: activeDevice === "macbook" ? "-6%" : "8%",
                right: activeDevice === "macbook" ? "-6%" : "8%",
                bottom: activeDevice === "macbook" ? "-13%" : "-6%",
                height: activeDevice === "macbook" ? "7%" : "4.5%",
                background:
                  "radial-gradient(ellipse at center, rgba(10, 16, 28, 0.34) 0%, rgba(10, 16, 28, 0.12) 55%, rgba(10, 16, 28, 0) 80%)",
                opacity: clamp01((deviceZoomT - 0.12) / 0.25),
              }}
            />
          )}

          {/* Official Apple Transparent Hardware Bezel Overlay (MacBook Air Midnight / iPhone 14 Pro Max Space Black)
              Sits cleanly ABOVE the live screen with pointer-events-none so the real Apple notch, Dynamic Island,
              and anti-aliased rounded screen corners frame the interactive OS natively! */}
          {deviceZoomT > 0.02 && (
            <img
              src={frameSpec.src}
              alt=""
              aria-hidden="true"
              decoding="async"
              className="pointer-events-none select-none absolute z-[60]"
              style={{
                width: frameSpec.widthPct,
                height: frameSpec.heightPct,
                left: frameSpec.leftPct,
                top: frameSpec.topPct,
                maxWidth: "none",
                opacity: clamp01((deviceZoomT - 0.02) / 0.14),
              }}
            />
          )}

          {/* Inner Live Screen Container (holds BOTH Retro Desktop OS + Fullscreen->Window Capabilities!) */}
          <div
            ref={desktopStageRef}
            className="relative z-10 w-full h-full overflow-hidden"
            style={{
              borderRadius:
                deviceZoomT > 0.04
                  ? activeDevice === "iphone"
                    ? `${Math.round(52 * deviceZoomT)}px`
                    : `${Math.round(14 * deviceZoomT)}px`
                  : "0px",
            }}
          >
            {/* iPhone 14 Pro Max Bottom Home Indicator Bar */}
            {activeDevice === "iphone" && deviceZoomT > 0.12 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[8px] left-1/2 -translate-x-1/2 z-[55] w-[132px] h-[5px] bg-white/85 rounded-full shadow-sm"
                style={{ opacity: clamp01((deviceZoomT - 0.12) / 0.25) }}
              />
            )}
              {/* ============================================================
                  LAYER 1: RETRO DESKTOP OS ENVIRONMENT
                  ============================================================ */}
              <div className="absolute inset-0 flex flex-col justify-between overflow-hidden bg-[#559BE6]">
                <img
                  src="/images/desktop-wallpaper.jpg"
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/25 pointer-events-none"
                />

                {/* Top Apple System Bar: iOS Status Bar (iPhone) vs macOS Menu Bar (MacBook) */}
                {isCompactScreen ? (
                  <div className="relative z-40 w-full px-6 pt-3.5 pb-1 flex items-center justify-between text-white select-none pointer-events-none">
                    <span className="font-sans text-[13px] font-semibold tracking-tight tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                      {iosTimeLabel}
                    </span>
                    <div className="flex items-center gap-1.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                      {/* Cellular Signal Bars */}
                      <span className="inline-flex items-end gap-[1.5px] h-[10px]">
                        <span className="w-[2.5px] h-[4px] bg-white rounded-[0.5px]" />
                        <span className="w-[2.5px] h-[6px] bg-white rounded-[0.5px]" />
                        <span className="w-[2.5px] h-[8px] bg-white rounded-[0.5px]" />
                        <span className="w-[2.5px] h-[10px] bg-white rounded-[0.5px]" />
                      </span>
                      <Wifi className="w-3.5 h-3.5" strokeWidth={2.2} />
                      {/* iOS Battery Pill */}
                      <span className="inline-flex items-center gap-[1px]">
                        <span className="w-[20px] h-[10px] rounded-[3px] border border-white/90 p-[1.5px] flex items-center">
                          <span className="w-full h-full bg-white rounded-[1px]" />
                        </span>
                        <span className="w-[1.5px] h-[4px] bg-white/80 rounded-r-[1px]" />
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="relative z-40 w-full h-7 px-4 bg-black/28 backdrop-blur-2xl border-b border-white/10 text-white flex items-center justify-between text-[12px] font-sans select-none">
                    <div className="flex items-center gap-4">
                      <span className="inline-flex items-center gap-2 font-semibold tracking-[-0.01em]">
                        <span className="w-2.5 h-2.5 rounded-full bg-crimson shadow-[0_0_8px_rgba(207,24,48,0.8)] inline-block" />
                        <span>Aakash OS</span>
                      </span>
                      <span className="opacity-85 hidden lg:inline">Finder</span>
                      <span className="opacity-75 hidden lg:inline">File</span>
                      <span className="opacity-75 hidden lg:inline">Edit</span>
                      <span className="opacity-75 hidden xl:inline">View</span>
                      <span className="opacity-75 hidden xl:inline">Window</span>
                    </div>
                    <div className="flex items-center gap-3.5 opacity-95 shrink-0">
                      <Wifi className="w-3.5 h-3.5" strokeWidth={2} />
                      <Search className="w-3.5 h-3.5" strokeWidth={2} />
                      <BatteryFull className="w-4 h-4" strokeWidth={1.9} />
                      <span className="font-medium tracking-[-0.01em] tabular-nums">
                        {dateTimeLabel}
                      </span>
                    </div>
                  </div>
                )}

                {/* Right-Edge Desktop Icons Column */}
                <div className="absolute top-16 lg:top-20 right-3 lg:right-6 z-20 flex flex-col items-end gap-3 lg:gap-3.5">
                  {DESKTOP_ICONS.map((icon) => {
                    const active =
                      icon.id === "pricing"
                        ? !pricingMinimized
                        : openWindows.includes(icon.id);
                    return (
                      <button
                        key={icon.id}
                        type="button"
                        onClick={() => openOrFocusWindow(icon.id)}
                        className={`flex flex-col items-center gap-1 w-20 lg:w-24 p-1.5 lg:p-2 rounded-md transition-all cursor-pointer ${
                          active
                            ? "bg-white/25 backdrop-blur-sm ring-1 ring-white/55"
                            : "hover:bg-white/15"
                        }`}
                      >
                        {icon.kind === "photo" ? (
                          <img
                            src={PROFILE.portraitUrl}
                            alt="Aakash thumbnail"
                            className="w-10 h-10 lg:w-12 lg:h-12 object-cover object-top rounded-sm border-2 border-white shadow-md"
                          />
                        ) : (
                          <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-sm bg-white/95 shadow-md flex items-center justify-center text-crimson border border-white">
                            {icon.kind === "folder" ? (
                              <FolderOpen className="w-6 h-6 lg:w-7 lg:h-7" strokeWidth={1.75} />
                            ) : icon.kind === "md" ? (
                              <FileText className="w-6 h-6 lg:w-7 lg:h-7" strokeWidth={1.75} />
                            ) : icon.kind === "json" ? (
                              <FileCode2 className="w-6 h-6 lg:w-7 lg:h-7" strokeWidth={1.75} />
                            ) : (
                              <Compass className="w-6 h-6 lg:w-7 lg:h-7" strokeWidth={1.75} />
                            )}
                          </div>
                        )}
                        <span className="text-[10px] lg:text-[11px] font-medium text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] text-center leading-tight">
                          {icon.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Draggable Desktop Windows Layer (Desktop & Mobile tap-open) */}
                <div className="relative z-20 flex-1 pointer-events-none">
                  {/* FAQ.md Window */}
                  {openWindows.includes("faq") && (
                    <div
                      onPointerDown={() => bringToFront("faq")}
                      className="pointer-events-auto absolute w-[82vw] max-w-[460px] bg-[#F6F6F6] shadow-[0_24px_70px_rgba(0,0,0,0.3)] overflow-hidden"
                      style={{
                        left: isCompactScreen ? "14px" : `${winPos.faq.x}px`,
                        top: isCompactScreen ? "72px" : `${winPos.faq.y}px`,
                        zIndex: winPos.faq.z,
                        display: isCompactScreen && isScaledDown && !pricingMinimized ? "none" : "block",
                      }}
                    >
                      <WindowChrome
                        title="FAQ.md"
                        onClose={() => closeWindow("faq")}
                        onDragStart={(e) => startDrag(e, "faq")}
                      />
                      <div className="max-h-[380px] lg:max-h-[460px] overflow-y-auto px-4 sm:px-5 py-4 font-mono text-[12px] lg:text-[12.5px] leading-[1.65] text-[#D31531]">
                        {FAQ_LINES.map((line, i) => (
                          <div key={i} className="flex gap-3.5">
                            <span className="w-6 text-right select-none text-[#D31531]/45 shrink-0 tabular-nums">
                              {i + 1}
                            </span>
                            <span
                              className={
                                line.startsWith("#")
                                  ? "font-semibold"
                                  : "font-normal"
                              }
                            >
                              {line || "\u00A0"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Aakash.jpg Profile Window */}
                  {openWindows.includes("portrait") && (
                    <div
                      onPointerDown={() => bringToFront("portrait")}
                      className="pointer-events-auto absolute w-[82vw] max-w-[440px] bg-white shadow-[0_24px_70px_rgba(0,0,0,0.3)] overflow-hidden"
                      style={{
                        left: isCompactScreen ? "14px" : `${winPos.portrait.x}px`,
                        top: isCompactScreen ? "88px" : `${winPos.portrait.y}px`,
                        zIndex: winPos.portrait.z,
                      }}
                    >
                      <WindowChrome
                        title="Aakash.jpg — Profile"
                        onClose={() => closeWindow("portrait")}
                        onDragStart={(e) => startDrag(e, "portrait")}
                      />
                      <div className="p-5 flex flex-col sm:flex-row gap-4 items-start">
                        <img
                          src={PROFILE.portraitUrl}
                          alt="Aakash portrait"
                          className="w-24 h-24 sm:w-28 sm:h-28 object-cover object-top border border-crimson/15 shrink-0"
                        />
                        <div className="text-crimson">
                          <div className="font-serif italic text-2xl leading-none">
                            {PROFILE.name}
                          </div>
                          <div className="mt-1 font-mono text-[10.5px] uppercase tracking-wider opacity-70">
                            {PROFILE.handle} · {PROFILE.location}
                          </div>
                          <ul className="mt-3 space-y-1.5 text-[12px] leading-snug text-crimson/85">
                            {PROFILE.aboutHighlights.map((item, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="mt-1.5 w-1 h-1 bg-crimson rotate-45 shrink-0" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Repos.dir Window */}
                  {openWindows.includes("repos") && (
                    <div
                      onPointerDown={() => bringToFront("repos")}
                      className="pointer-events-auto absolute w-[86vw] max-w-[540px] bg-[#F6F6F6] shadow-[0_24px_70px_rgba(0,0,0,0.3)] overflow-hidden"
                      style={{
                        left: isCompactScreen ? "14px" : `${winPos.repos.x}px`,
                        top: isCompactScreen ? "88px" : `${winPos.repos.y}px`,
                        zIndex: winPos.repos.z,
                      }}
                    >
                      <WindowChrome
                        title="Repos.dir — GitHub Archive"
                        onClose={() => closeWindow("repos")}
                        onDragStart={(e) => startDrag(e, "repos")}
                      />
                      <div className="max-h-[360px] overflow-y-auto divide-y divide-crimson/12 p-4">
                        {REPO_ARCHIVE.map((repo) => (
                          <div
                            key={repo.name}
                            className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-[12px] font-semibold text-crimson">
                                  {repo.name}
                                </span>
                                <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 bg-crimson/10 text-crimson">
                                  {repo.category}
                                </span>
                              </div>
                              <p className="mt-1 text-[12px] text-crimson/80">
                                {repo.description}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {repo.liveUrl && (
                                <a
                                  href={repo.liveUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-2.5 py-1 bg-crimson text-white font-mono text-[10px] uppercase tracking-wider hover:bg-crimson-deep transition-colors"
                                >
                                  Live ↗
                                </a>
                              )}
                              <a
                                href={repo.githubUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2.5 py-1 border border-crimson/35 text-crimson font-mono text-[10px] uppercase tracking-wider hover:bg-crimson hover:text-white transition-colors"
                              >
                                Code
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Stack.json Window */}
                  {openWindows.includes("stack") && (
                    <div
                      onPointerDown={() => bringToFront("stack")}
                      className="pointer-events-auto absolute w-[84vw] max-w-[460px] bg-[#141414] text-white shadow-[0_24px_70px_rgba(0,0,0,0.34)] overflow-hidden"
                      style={{
                        left: isCompactScreen ? "14px" : `${winPos.stack.x}px`,
                        top: isCompactScreen ? "88px" : `${winPos.stack.y}px`,
                        zIndex: winPos.stack.z,
                      }}
                    >
                      <WindowChrome
                        title="Stack.json"
                        onClose={() => closeWindow("stack")}
                        onDragStart={(e) => startDrag(e, "stack")}
                      />
                      <pre className="max-h-[360px] overflow-auto p-4 font-mono text-[11.5px] leading-relaxed text-[#F5D7DB]">
                        {JSON.stringify(STACK_JSON, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>

                {/* Bottom Apple Floating Glass Dock: iOS Dock (iPhone) vs macOS Dock (MacBook) */}
                {isCompactScreen ? (
                  <div className="relative z-40 w-full flex justify-center px-4 pb-6 pt-1 pointer-events-none">
                    <div className="pointer-events-auto flex items-center justify-between gap-3.5 px-4 py-2.5 rounded-[26px] bg-white/22 backdrop-blur-2xl border border-white/30 shadow-[0_12px_36px_rgba(0,0,0,0.28)]">
                      {[
                        {
                          id: "pricing" as const,
                          label: "Capabilities",
                          bg: "from-[#38BDF8] to-[#0284C7]",
                          icon: <Compass className="w-6 h-6 text-white" strokeWidth={1.9} />,
                        },
                        {
                          id: "repos" as const,
                          label: "Repos",
                          bg: "from-[#60A5FA] to-[#2563EB]",
                          icon: <FolderOpen className="w-6 h-6 text-white" strokeWidth={1.9} />,
                        },
                        {
                          id: "faq" as const,
                          label: "FAQ",
                          bg: "from-[#FBBF24] to-[#EA580C]",
                          icon: <FileText className="w-6 h-6 text-white" strokeWidth={1.9} />,
                        },
                        {
                          id: "stack" as const,
                          label: "Stack",
                          bg: "from-[#334155] to-[#0F172A]",
                          icon: <FileCode2 className="w-6 h-6 text-white" strokeWidth={1.9} />,
                        },
                      ].map((app) => (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => openOrFocusWindow(app.id)}
                          aria-label={`Open ${app.label}`}
                          className={`w-12 h-12 rounded-[13px] bg-gradient-to-b ${app.bg} shadow-[0_4px_12px_rgba(0,0,0,0.28)] border border-white/25 flex items-center justify-center active:scale-90 transition-transform cursor-pointer`}
                        >
                          {app.icon}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="relative z-40 w-full flex justify-center pb-2.5 pt-1 pointer-events-none">
                    <div className="pointer-events-auto flex items-end gap-2 px-3 py-1.5 rounded-[18px] bg-white/20 backdrop-blur-2xl border border-white/30 shadow-[0_14px_40px_rgba(0,0,0,0.34)]">
                      {[
                        {
                          id: "pricing" as const,
                          label: "Capabilities",
                          bg: "from-[#38BDF8] to-[#0284C7]",
                          active: !pricingMinimized,
                          icon: <Compass className="w-5 h-5 text-white" strokeWidth={1.9} />,
                        },
                        {
                          id: "repos" as const,
                          label: "Repos.dir",
                          bg: "from-[#60A5FA] to-[#2563EB]",
                          active: openWindows.includes("repos"),
                          icon: <FolderOpen className="w-5 h-5 text-white" strokeWidth={1.9} />,
                        },
                        {
                          id: "faq" as const,
                          label: "FAQ.md",
                          bg: "from-[#FBBF24] to-[#EA580C]",
                          active: openWindows.includes("faq"),
                          icon: <FileText className="w-5 h-5 text-white" strokeWidth={1.9} />,
                        },
                        {
                          id: "stack" as const,
                          label: "Stack.json",
                          bg: "from-[#334155] to-[#0F172A]",
                          active: openWindows.includes("stack"),
                          icon: <FileCode2 className="w-5 h-5 text-white" strokeWidth={1.9} />,
                        },
                      ].map((app) => (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => openOrFocusWindow(app.id)}
                          aria-label={`Open ${app.label}`}
                          title={app.label}
                          className="group relative flex flex-col items-center cursor-pointer"
                        >
                          <span className="pointer-events-none absolute -top-8 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-md text-white text-[10.5px] font-sans whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                            {app.label}
                          </span>
                          <span
                            className={`w-10 h-10 rounded-[10px] bg-gradient-to-b ${app.bg} border border-white/25 shadow-[0_4px_12px_rgba(0,0,0,0.3)] flex items-center justify-center transition-transform duration-200 group-hover:-translate-y-1.5 group-hover:scale-110`}
                          >
                            {app.icon}
                          </span>
                          <span
                            className={`mt-1 w-1 h-1 rounded-full bg-white transition-opacity ${
                              app.active ? "opacity-95" : "opacity-0"
                            }`}
                          />
                        </button>
                      ))}

                      <div className="w-px h-8 bg-white/25 mx-1 mb-1.5" aria-hidden="true" />

                      <button
                        type="button"
                        onClick={() => openOrFocusWindow("portrait")}
                        aria-label="Open Aakash.jpg"
                        title="Aakash.jpg"
                        className="group relative flex flex-col items-center cursor-pointer"
                      >
                        <span className="pointer-events-none absolute -top-8 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-md text-white text-[10.5px] font-sans whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                          Aakash.jpg
                        </span>
                        <img
                          src={PROFILE.portraitUrl}
                          alt="Aakash"
                          className="w-10 h-10 rounded-[10px] object-cover object-top border border-white/40 shadow-[0_4px_12px_rgba(0,0,0,0.3)] transition-transform duration-200 group-hover:-translate-y-1.5 group-hover:scale-110"
                        />
                        <span
                          className={`mt-1 w-1 h-1 rounded-full bg-white transition-opacity ${
                            openWindows.includes("portrait") ? "opacity-95" : "opacity-0"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* ============================================================
                  LAYER 2: CAPABILITIES STAGE (White -> Sky Bloom -> 3D Tickets -> 0.46x `Capabilities.html` Window!)
                  ============================================================ */}
              <div
                onPointerDown={() => isScaledDown && bringToFront("pricing")}
                className="absolute inset-0 w-full h-full flex flex-col overflow-hidden bg-white"
                style={{
                  zIndex: isScaledDown ? pricingPos.z : 50,
                  transformOrigin: "bottom left",
                  transform: isScaledDown
                    ? pricingMinimized
                      ? "translate(65vw, -35vh) scale(0)"
                      : `translate(${isCompactScreen ? 12 : pricingPos.x}px, ${
                          isCompactScreen ? -96 : pricingPos.y
                        }px) scale(${isCompactScreen ? 0.44 : pricingScaleTarget})`
                    : "translate(0px, 0px) scale(1)",
                  opacity: isScaledDown && pricingMinimized ? 0 : 1,
                  pointerEvents:
                    isScaledDown && pricingMinimized ? "none" : "auto",
                  transition: `transform 0.55s ${EASE}, opacity 0.25s ease, box-shadow 0.5s ${EASE}`,
                  boxShadow: isScaledDown
                    ? "0 30px 90px rgba(0, 0, 0, 0.38)"
                    : "none",
                }}
              >
                {/* Retro Window Chrome (fades in smoothly when scaled down into Capabilities.html!) */}
                <div
                  className="transition-opacity duration-400 shrink-0"
                  style={{
                    opacity: isScaledDown ? 1 : 0,
                    height: isScaledDown ? "auto" : 0,
                    overflow: "hidden",
                  }}
                >
                  <WindowChrome
                    title="Capabilities.html"
                    onClose={() => closeWindow("pricing")}
                    onDragStart={(e) => startDrag(e, "pricing")}
                  />
                </div>

                {/* Phase 1 White -> Radial Sky-Blue Bloom Expansion Layer */}
                <div className="relative flex-1 w-full flex flex-col items-center justify-center px-4 sm:px-6 md:px-8 pt-16 pb-6 overflow-hidden bg-white">
                  {/* Expanding Sky-Blue Radial Bloom Orb (matches desktop/sheet_04 Row 2-3 & mobile/sheet_02 Row 2!) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "radial-gradient(circle at 50% 62%, #85C1FA 0%, #6BB0F7 48%, rgba(107,176,247,0) 76%)",
                      transform: `scale(${(0.32 + bloomT * 2.15).toFixed(3)})`,
                      opacity: Math.min(1, 0.2 + bloomT * 1.15),
                      transformOrigin: "50% 70%",
                    }}
                  />
                  {/* Solid Sky Fill once bloom settles */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "radial-gradient(ellipse 90% 75% at 50% 45%, #B9DCFE 0%, #86C1FA 52%, #68AEF6 100%)",
                      opacity: clamp01((bloomT - 0.55) / 0.45),
                    }}
                  />

                  <div className="relative z-10 max-w-[1300px] w-full mx-auto flex flex-col items-center justify-center flex-1">
                    {/* Centered Atmospheric Focus Headline (softly blurs behind cards as they flip in!) */}
                    <div
                      className="text-center max-w-2xl mb-4 lg:mb-6 transition-opacity duration-300"
                      style={{
                        opacity: clamp01((bloomT - 0.15) / 0.5),
                      }}
                    >
                      <h2 className="text-[clamp(1.85rem,4vw,3.45rem)] leading-[1.06] tracking-[-0.025em] text-white font-normal">
                        <span
                          className="block"
                          style={{
                            opacity: 1 - focusBlurT * 0.62,
                            filter: `blur(${(focusBlurT * 3.5).toFixed(1)}px)`,
                          }}
                        >
                          I keep my focus on
                        </span>
                        <span className="font-serif italic block mt-0.5">
                          what actually ships
                        </span>
                      </h2>

                      <div
                        className="mt-3.5 lg:mt-4"
                        style={{
                          opacity: clamp01((cardsPhaseT - 0.05) * 4),
                        }}
                      >
                        <span className="oval-pill text-white border-white/85 text-sm sm:text-base">
                          Capabilities &amp; Stack
                        </span>
                      </div>
                    </div>

                    {/* DESKTOP: 3 Side-by-Side Scroll-Scrubbed 3D Flip Tickets vs COMPACT/iPHONE: Stacked Deck */}
                    {!isCompactScreen ? (
                      <div className="grid grid-cols-3 gap-5 xl:gap-6 w-full">
                        {CAPABILITY_TICKETS.map((ticket, idx) => {
                          const anim = getDesktopTicketAnim(idx);
                          return (
                            <ScrubbedTicketCard
                              key={ticket.id}
                              ticket={ticket}
                              rotateY={anim.rotateY}
                              translateY={anim.translateY}
                              opacity={anim.opacity}
                              stubTorn={anim.stubTorn}
                              manualFlip={Boolean(manualFlipMap[ticket.id])}
                              onToggleFlip={() =>
                                setManualFlipMap((prev) => ({
                                  ...prev,
                                  [ticket.id]: !prev[ticket.id],
                                }))
                              }
                            />
                          );
                        })}
                      </div>
                    ) : (
                      <div className="relative w-full max-w-[350px] h-[425px] mx-auto">
                        {CAPABILITY_TICKETS.map((ticket, idx) => {
                          const anim = getMobileTicketAnim(idx);
                          return (
                            <div
                              key={ticket.id}
                              className="absolute inset-0"
                              style={{ zIndex: idx + 1 }}
                            >
                              <ScrubbedTicketCard
                                ticket={ticket}
                                rotateY={anim.rotateY}
                                translateY={anim.translateY}
                                opacity={anim.opacity}
                                stubTorn={anim.stubTorn}
                                manualFlip={Boolean(manualFlipMap[ticket.id])}
                                onToggleFlip={() =>
                                  setManualFlipMap((prev) => ({
                                    ...prev,
                                    [ticket.id]: !prev[ticket.id],
                                  }))
                                }
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Bottom Quality Pledge */}
                    <div
                      className="mt-5 lg:mt-6 max-w-xl text-center text-white"
                      style={{
                        opacity: clamp01((cardsPhaseT - 0.55) / 0.35),
                      }}
                    >
                      <p className="font-serif italic text-sm sm:text-base">
                        Quality is non-negotiable.
                      </p>
                      <p className="mt-1 text-[11.5px] sm:text-[12.5px] leading-relaxed text-white/90">
                        Every system — Next.js web app, autonomous AI agent, or
                        embedded hardware — is engineered for speed, reliability,
                        and clean architecture.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
      </div>
    </section>
  );
}

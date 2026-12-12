"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { Mail } from "lucide-react";
import { usePortfolioData } from "./PortfolioDataProvider";

const DESKTOP_CHECKPOINTS = [
  { progress: 0.0, sides: 4, rotation: 0 },
  { progress: 0.2, sides: 5, rotation: 90 },
  { progress: 0.4, sides: 6, rotation: 180 },
  { progress: 0.6, sides: 8, rotation: 270 },
  { progress: 0.8, sides: 12, rotation: 360 },
  { progress: 1.0, sides: 36, rotation: 450 },
];

const MOBILE_CHECKPOINTS = [
  { progress: 0.0, sides: 4, rotation: 0 },
  { progress: 1 / 3, sides: 6, rotation: 90 },
  { progress: 2 / 3, sides: 10, rotation: 180 },
  { progress: 1.0, sides: 36, rotation: 270 },
];

/**
 * Generates an SVG polygon path in a 220x220 coordinate system (radius 98)
 * smoothly morphing across regular polygons into a pure circle.
 */
function buildMorphPath(sides: number): string {
  const cx = 110;
  const cy = 110;
  const radius = 98;
  const samples = 72;
  const sector = (Math.PI * 2) / sides;
  const blendCircle = Math.max(0, Math.min(1, (sides - 14) / 14));
  const pts: string[] = [];

  for (let i = 0; i < samples; i++) {
    const theta = (i / samples) * Math.PI * 2 - Math.PI / 2;
    const local = ((theta + Math.PI / 2) % sector) - sector / 2;
    const polyR =
      (radius * Math.cos(sector / 2)) / Math.max(0.45, Math.cos(local));
    const r = polyR * (1 - blendCircle) + radius * blendCircle;
    const x = cx + Math.cos(theta) * r;
    const y = cy + Math.sin(theta) * r;
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `${pts.join(" ")} Z`;
}

function interpolateShape(
  progress: number,
  checkpoints: typeof DESKTOP_CHECKPOINTS
) {
  const p = Math.max(0, Math.min(1, progress));
  for (let i = 1; i < checkpoints.length; i++) {
    const prev = checkpoints[i - 1];
    const next = checkpoints[i];
    if (p <= next.progress || i === checkpoints.length - 1) {
      const span = Math.max(0.0001, next.progress - prev.progress);
      const t = Math.max(0, Math.min(1, (p - prev.progress) / span));
      return {
        sides: prev.sides + (next.sides - prev.sides) * t,
        rotation: prev.rotation + (next.rotation - prev.rotation) * t,
      };
    }
  }
  return { sides: 4, rotation: 0 };
}

/**
 * Exact Neutomni 54535.js Interactive Morph Track:
 * - Hover tracking across entire contact section on desktop (`gsap.to(x, { duration: 0.1, ease: "none" })`)
 * - 6 rotating checkpoints (0deg -> 450deg) with continuous polygon-to-circle morph
 * - Exact checkpoint-crossed `.trail-clone` SVG outline stamping (`duration: 0.3 + trails.size * 0.4, ease: "power2.out"`)
 * - Touch/pointer drag mode on tablet/mobile (`<= 991px`)
 */
export function ContactMorphSection() {
  const { profile: PROFILE } = usePortfolioData();
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const svgWrapRef = useRef<HTMLDivElement>(null);
  const svgPathRef = useRef<SVGPathElement>(null);
  const labelBtnRef = useRef<HTMLButtonElement>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [inquirySubject, setInquirySubject] = useState("");
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [messageText, setMessageText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Allow any section (e.g. Driving Training Simulator "Contact" CTA) to open the contact modal
  useEffect(() => {
    const onOpenContact = (event: Event) => {
      const detail = (event as CustomEvent<{ subject?: string }>).detail;
      setInquirySubject(detail?.subject ?? "");
      setSubmitted(false);
      setModalOpen(true);
    };
    window.addEventListener("aakash:open-contact", onOpenContact);
    return () => window.removeEventListener("aakash:open-contact", onOpenContact);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    const svgWrap = svgWrapRef.current;
    const svgPath = svgPathRef.current;
    const labelBtn = labelBtnRef.current;
    if (!section || !track || !svgWrap || !svgPath || !labelBtn) return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const TRAIL_FADE_BASE = 0.3;
    const TRAIL_FADE_INCREMENT = 0.4;

    const trails = new Map<number, SVGSVGElement>();
    let currentProgress = 0;
    let isDragging = false;
    let dragOffsetX = 0;
    let shapeSize = window.innerWidth <= 767 ? 132 : 210;

    const getCheckpoints = () =>
      window.innerWidth <= 767 ? MOBILE_CHECKPOINTS : DESKTOP_CHECKPOINTS;

    const getLeftXForProgress = (p: number) => {
      const rect = track.getBoundingClientRect();
      return Math.max(0, p * (rect.width - shapeSize));
    };

    const computeFromClientX = (clientX: number) => {
      const rect = track.getBoundingClientRect();
      const half = shapeSize / 2;
      let centerX = clientX - rect.left;
      centerX = Math.max(half, Math.min(rect.width - half, centerX));
      const usable = rect.width - shapeSize;
      const p = usable > 0 ? (centerX - half) / usable : 0;
      return {
        progress: Math.max(0, Math.min(1, p)),
        leftX: centerX - half,
      };
    };

    const removeTrail = (el: SVGSVGElement | undefined) => {
      if (el && el.parentNode) {
        gsap.killTweensOf(el);
        el.parentNode.removeChild(el);
      }
    };

    const spawnCheckpointTrail = (cpIndex: number) => {
      if (prefersReduced) return;
      const checkpoints = getCheckpoints();
      const cp = checkpoints[cpIndex];
      if (!cp) return;

      if (trails.has(cpIndex)) {
        removeTrail(trails.get(cpIndex));
      }

      const leftX = getLeftXForProgress(cp.progress);
      const ns = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(ns, "svg");
      svg.setAttribute("width", String(shapeSize));
      svg.setAttribute("height", String(shapeSize));
      svg.setAttribute("viewBox", "0 0 220 220");
      svg.setAttribute("class", "trail-clone");
      svg.setAttribute("aria-hidden", "true");

      const path = document.createElementNS(ns, "path");
      path.setAttribute("d", buildMorphPath(cp.sides));
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "#CF1830");
      path.setAttribute("stroke-width", "1.15");
      svg.appendChild(path);

      svg.style.position = "absolute";
      svg.style.left = `${leftX}px`;
      svg.style.top = "50%";
      svg.style.marginTop = `${-shapeSize / 2}px`;
      svg.style.pointerEvents = "none";
      svg.style.transformOrigin = "50% 50%";
      svg.style.transform = `rotate(${cp.rotation}deg)`;
      svg.style.zIndex = "0";
      svg.style.willChange = "opacity";

      track.appendChild(svg);
      trails.set(cpIndex, svg);

      gsap.to(svg, {
        opacity: 0,
        duration: TRAIL_FADE_BASE + trails.size * TRAIL_FADE_INCREMENT,
        ease: "power2.out",
        onComplete: () => {
          removeTrail(svg);
          if (trails.get(cpIndex) === svg) {
            trails.delete(cpIndex);
          }
        },
      });
    };

    const checkCrossedCheckpoints = (prevP: number, nextP: number) => {
      const eps = 0.001;
      const movingRight = nextP > prevP;
      const checkpoints = getCheckpoints();
      checkpoints.forEach((cp, idx) => {
        const s = cp.progress;
        if (
          (movingRight && prevP < s + eps && nextP >= s + eps) ||
          (!movingRight && prevP > s - eps && nextP <= s - eps)
        ) {
          spawnCheckpointTrail(idx);
        }
      });
    };

    const applyPosition = (leftX: number, p: number, smooth: boolean) => {
      const checkpoints = getCheckpoints();
      const { sides, rotation } = interpolateShape(p, checkpoints);
      svgPath.setAttribute("d", buildMorphPath(sides));

      if (smooth && !prefersReduced) {
        gsap.to(svgWrap, {
          x: leftX,
          rotation,
          duration: 0.1,
          ease: "none",
          overwrite: "auto",
        });
        gsap.to(labelBtn, {
          x: leftX,
          duration: 0.1,
          ease: "none",
          overwrite: "auto",
        });
      } else {
        gsap.set(svgWrap, { x: leftX, rotation });
        gsap.set(labelBtn, { x: leftX });
      }
    };

    const updateProgress = (
      next: { progress: number; leftX: number },
      smooth: boolean
    ) => {
      const prev = currentProgress;
      currentProgress = next.progress;
      applyPosition(next.leftX, currentProgress, smooth);
      checkCrossedCheckpoints(prev, currentProgress);
    };

    const syncLayout = () => {
      shapeSize = window.innerWidth <= 767 ? 132 : 210;
      svgWrap.style.width = `${shapeSize}px`;
      svgWrap.style.height = `${shapeSize}px`;
      labelBtn.style.width = `${shapeSize}px`;
      labelBtn.style.height = `${shapeSize}px`;
      const leftX = getLeftXForProgress(currentProgress);
      applyPosition(leftX, currentProgress, false);
    };

    // Desktop hover tracking across the entire contact section
    const onSectionMouseMove = (e: MouseEvent) => {
      if (window.innerWidth <= 991) return;
      updateProgress(computeFromClientX(e.clientX), true);
    };

    // Touch drag on tablet/mobile
    const onTouchStart = (e: TouchEvent) => {
      if (window.innerWidth > 991) return;
      const t = e.touches[0];
      if (!t) return;
      const rect = svgWrap.getBoundingClientRect();
      if (
        t.clientX >= rect.left &&
        t.clientX <= rect.right &&
        t.clientY >= rect.top &&
        t.clientY <= rect.bottom
      ) {
        isDragging = true;
        dragOffsetX = t.clientX - rect.left;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isDragging) return;
      const t = e.touches[0];
      if (!t) return;
      const rect = track.getBoundingClientRect();
      const leftX = t.clientX - rect.left - dragOffsetX;
      updateProgress(computeFromClientX(rect.left + leftX + shapeSize / 2), false);
    };

    const onTouchEnd = () => {
      isDragging = false;
    };

    syncLayout();
    section.addEventListener("mousemove", onSectionMouseMove, { passive: true });
    track.addEventListener("touchstart", onTouchStart, { passive: true });
    track.addEventListener("touchmove", onTouchMove, { passive: true });
    track.addEventListener("touchend", onTouchEnd, { passive: true });
    track.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("resize", syncLayout, { passive: true });

    return () => {
      section.removeEventListener("mousemove", onSectionMouseMove);
      track.removeEventListener("touchstart", onTouchStart);
      track.removeEventListener("touchmove", onTouchMove);
      track.removeEventListener("touchend", onTouchEnd);
      track.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("resize", syncLayout);
      trails.forEach(removeTrail);
      trails.clear();
      gsap.killTweensOf([svgWrap, labelBtn]);
    };
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = PROFILE.links.email;
    }
  };

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    const subjectLine = inquirySubject
      ? `Inquiry: ${inquirySubject}`
      : `Portfolio Inquiry from ${senderName || "Visitor"}`;

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: senderName,
          email: senderEmail,
          subject: subjectLine,
          message: messageText,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setSubmitError(json.error || "Could not send message.");
      } else {
        setSubmitted(true);
        setSenderName("");
        setSenderEmail("");
        setMessageText("");
      }
    } catch {
      setSubmitError("Network error — please try again or email directly.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      ref={sectionRef}
      className="relative bg-canvas text-crimson pt-24 md:pt-32 pb-16 md:pb-24 overflow-x-clip"
    >
      <div className="max-w-[1440px] mx-auto px-5 md:px-8 flex flex-col items-center text-center">
        <span className="oval-pill text-crimson border-crimson">Contact</span>

        <h2
          data-reveal="blur"
          className="mt-8 text-[clamp(2.5rem,5.4vw,4.8rem)] leading-[1.03] tracking-[-0.03em] font-normal max-w-3xl"
        >
          <span className="reveal-line block">Ready to build something</span>
          <span className="reveal-line font-serif italic block mt-1">
            worth shipping?
          </span>
        </h2>

        <p
          data-reveal="blur"
          className="mt-6 max-w-md text-[14.5px] leading-relaxed text-crimson/80"
        >
          Treat it like a <span className="font-serif italic">first sync</span>.
          Whether you&apos;re hiring an engineer, building an AI product, or
          need a full-stack &amp; hardware collaborator —{" "}
          <span className="font-serif italic">no obligations</span>, just good
          engineering.
        </p>
      </div>

      {/* Exact Neutomni 54535.js Horizontal Morph Track */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 mt-10 md:mt-14">
        <div
          ref={trackRef}
          className="track relative w-full h-[150px] md:h-[220px] flex items-center select-none overflow-visible"
        >
          {/* Full-bleed Horizontal Dashed Track Line */}
          <div
            aria-hidden="true"
            className="absolute left-[-10vw] right-[-10vw] top-1/2 -translate-y-1/2 border-t border-dashed border-crimson/35 pointer-events-none"
          />

          {/* Subtle Track Direction Hints */}
          <div
            aria-hidden="true"
            className="flex justify-between w-full absolute left-0 right-0 -bottom-4 font-mono text-[10px] uppercase tracking-[0.14em] text-crimson/45 pointer-events-none"
          >
            <span className="hidden sm:inline">◆ ROUGH IDEA</span>
            <span className="mx-auto sm:mx-0">
              <span className="hidden lg:inline">&lt; MOVE CURSOR ACROSS &gt;</span>
              <span className="lg:hidden">&lt; DRAG ME &gt;</span>
            </span>
            <span className="hidden sm:inline">● SHIPPED SYSTEM</span>
          </div>

          {/* Rotating & Morphing Solid Crimson SVG Polygon */}
          <div
            ref={svgWrapRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 z-[1] will-change-transform"
            style={{ width: 210, height: 210 }}
          >
            <svg viewBox="0 0 220 220" className="w-full h-full block">
              <path
                ref={svgPathRef}
                d={buildMorphPath(4)}
                fill="#CF1830"
              />
            </svg>
          </div>

          {/* Centered Interactive Label Layer (stays upright while polygon rotates!) */}
          <button
            ref={labelBtnRef}
            type="button"
            onClick={() => {
              setInquirySubject("");
              setSubmitted(false);
              setModalOpen(true);
            }}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-[3] flex items-center justify-center cursor-pointer will-change-transform focus-visible:outline-none group"
            style={{ width: 210, height: 210 }}
            aria-label="Open contact options"
          >
            <span className="hidden lg:inline font-mono text-[12px] uppercase tracking-[0.12em] text-white font-medium whitespace-nowrap transition-transform duration-200 group-hover:scale-105">
              [ LET&apos;S TALK ]
            </span>
            <span className="lg:hidden font-mono text-[10.5px] uppercase tracking-[0.12em] text-white font-medium whitespace-nowrap">
              &lt; DRAG ME &gt;
            </span>
          </button>
        </div>

        {/* Mobile Dedicated Bottom CTA Link (matches mobile/sheet_04 `[ RESERVE YOUR SPOT ]`!) */}
        <div className="lg:hidden mt-12 flex justify-center">
          <button
            type="button"
            onClick={() => {
              setInquirySubject("");
              setSubmitted(false);
              setModalOpen(true);
            }}
            className="font-mono text-[12px] uppercase tracking-[0.14em] text-crimson nav-wipe cursor-pointer py-2"
          >
            [ START A CONVERSATION ]
          </button>
        </div>
      </div>

      {/* Contact Quick-Action Modal (Portaled to document.body at z-[95] so it always floats cleanly above <header>!) */}
      {modalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-modal-title"
            className="fixed inset-0 z-[95] bg-obsidian/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setModalOpen(false)}
          >
            <div
              className="bg-white text-crimson max-w-md w-full shadow-2xl border border-crimson/20 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-3 border-b border-crimson/15">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    aria-label="Close contact dialog"
                    className="w-3.5 h-3.5 rounded-full bg-crimson cursor-pointer"
                  />
                  <span className="w-3 h-3 bg-neutral-300 rotate-45 inline-block" />
                </div>
                <span className="font-mono text-[11px] uppercase tracking-[0.12em]">
                  CONTACT // AAKASH
                </span>
                <div className="w-8" />
              </div>

              <div className="p-6 sm:p-7">
                <h3
                  id="contact-modal-title"
                  className="text-2xl sm:text-3xl font-normal tracking-tight"
                >
                  Start a <span className="font-serif italic">conversation</span>
                </h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-crimson/80">
                  {inquirySubject ? (
                    <>
                      Inquiring about{" "}
                      <span className="font-serif italic text-crimson font-medium">
                        {inquirySubject}
                      </span>
                      . Send a message below or reach out directly.
                    </>
                  ) : (
                    <>
                      Send a quick message below, or connect directly on LinkedIn
                      &amp; GitHub. Based in {PROFILE.location} (
                      {PROFILE.timezoneLabel}).
                    </>
                  )}
                </p>

                <form onSubmit={handleFormSubmit} className="mt-5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Your name"
                      aria-label="Your name"
                      className="w-full px-3.5 py-2.5 bg-surface border border-crimson/20 text-[13px] text-crimson placeholder:text-crimson/45 focus:outline-none focus:border-crimson"
                    />
                    <input
                      type="email"
                      required
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      placeholder="Your email"
                      aria-label="Your email"
                      className="w-full px-3.5 py-2.5 bg-surface border border-crimson/20 text-[13px] text-crimson placeholder:text-crimson/45 focus:outline-none focus:border-crimson"
                    />
                  </div>
                  <textarea
                    rows={3}
                    required
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder={
                      inquirySubject
                        ? `Tell me about your requirements for ${inquirySubject}...`
                        : "Tell me about your project, role, or idea..."
                    }
                    aria-label="Your message"
                    className="w-full px-3.5 py-2.5 bg-surface border border-crimson/20 text-[13px] text-crimson placeholder:text-crimson/45 focus:outline-none focus:border-crimson resize-none"
                  />
                  {submitError && (
                    <p className="text-[12px] text-crimson font-medium">
                      {submitError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full flex items-center justify-center gap-2 py-2.5 bg-crimson text-white font-mono text-[11px] uppercase tracking-[0.12em] hover:bg-crimson-deep disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <Mail className="w-4 h-4" strokeWidth={1.8} />
                    <span>
                      {submitting
                        ? "Sending..."
                        : submitted
                          ? "Message Sent ✓"
                          : "Send Message"}
                    </span>
                  </button>
                </form>

                <div className="mt-4 pt-4 border-t border-crimson/15 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-serif italic text-[15px] truncate">
                      {PROFILE.email}
                    </span>
                    <button
                      type="button"
                      onClick={copyEmail}
                      className="px-2 py-1 border border-crimson/25 text-crimson font-mono text-[9.5px] uppercase tracking-wider hover:bg-crimson hover:text-white transition-colors shrink-0 cursor-pointer"
                    >
                      {copied ? "Copied ✓" : "Copy"}
                    </button>
                  </div>

                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider shrink-0">
                    <a
                      href={PROFILE.links.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1.5 border border-crimson/30 text-crimson hover:bg-crimson hover:text-white transition-colors"
                    >
                      LinkedIn
                    </a>
                    <a
                      href={PROFILE.links.github}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1.5 border border-crimson/30 text-crimson hover:bg-crimson hover:text-white transition-colors"
                    >
                      GitHub
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}

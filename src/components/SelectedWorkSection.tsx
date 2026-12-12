"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight, Code2, Mail } from "lucide-react";
import { usePortfolioData } from "./PortfolioDataProvider";
import { ProjectMedia } from "./ProjectMedia";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const HIDDEN = "polygon(100% 100%, 100% 100%, 100% 100%, 100% 100%)";
const FULL = "polygon(0% 0%, 100% 0%, 100% 101%, 0% 101%)";

/**
 * Rotating circular "••• EXPLORE MORE •••" custom cursor follower
 * that smoothly tracks the pointer anywhere over the Selected Work showcase stage.
 */
function CircularExploreCursor({
  visible,
  pressed,
}: {
  visible: boolean;
  pressed: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative w-[96px] h-[96px] flex items-center justify-center rounded-full select-none transition-[opacity,transform] duration-200 ease-out"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible
          ? pressed
            ? "scale(0.88)"
            : "scale(1)"
          : "scale(0.35)",
      }}
    >
      <svg
        viewBox="0 0 120 120"
        className="absolute inset-0 w-full h-full animate-[spin_10s_linear_infinite]"
      >
        <defs>
          <path
            id="exploreCirclePath"
            d="M 60, 60 m -45, 0 a 45,45 0 1,1 90,0 a 45,45 0 1,1 -90,0"
          />
        </defs>
        <text
          fill="#CF1830"
          fontSize="9.5"
          fontWeight="600"
          letterSpacing="2.4"
          className="font-mono uppercase"
        >
          <textPath href="#exploreCirclePath">
            ••• EXPLORE MORE ••• EXPLORE MORE
          </textPath>
        </text>
      </svg>

      <span className="relative z-10 w-11 h-11 rounded-full bg-crimson text-white flex items-center justify-center shadow-[0_10px_28px_rgba(207,24,48,0.45)]">
        <ArrowUpRight className="w-5 h-5" strokeWidth={2} />
      </span>
    </div>
  );
}

/**
 * Selected Work Section:
 * - Desktop: Smooth CSS-sticky `340vh` scroll track (zero GSAP pin-jump or scroll-snap hijack!)
 *   so entering from Process and exiting into Capabilities glides naturally with zero clipping!
 *   Slide 01 enters already composed, and scrolling smoothly scrubs bottom-right diagonal
 *   clip-path wipes + dual-scale (1.1 -> 1.0 -> 1.2) zoom across Slides 01 -> 04!
 * - Mobile: Touch-swipeable diagonal clip-path carousel with crimson oval `← 01 →` pill.
 */
export function SelectedWorkSection() {
  const { projects: SELECTED_PROJECTS } = usePortfolioData();
  const sectionRef = useRef<HTMLElement>(null);
  const desktopTrackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const quickXRef = useRef<gsap.QuickToFunc | null>(null);
  const quickYRef = useRef<gsap.QuickToFunc | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const stRef = useRef<ScrollTrigger | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [cursorVisible, setCursorVisible] = useState(false);
  const [cursorPressed, setCursorPressed] = useState(false);
  const [overActionBtn, setOverActionBtn] = useState(false);

  // Mobile interactive bottom-right corner wipe refs
  const mobileMaskRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mobileImgRefs = useRef<(HTMLElement | null)[]>([]);
  const mobileAnimatingRef = useRef(false);
  const touchStartRef = useRef({ x: 0, y: 0 });

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Desktop smooth sticky-track scrubbing (NO GSAP pin mutation & NO aggressive snap hijack!)
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const track = desktopTrackRef.current;
        if (!track) return;

        const items = gsap.utils.toArray<HTMLElement>(".work-item", track);
        const masks = gsap.utils.toArray<HTMLElement>(".slide-mask", track);
        const images = masks
          .map((m) => m.querySelector<HTMLElement>("img, video"))
          .filter((el): el is HTMLElement => Boolean(el));

        if (!items.length || !masks.length || images.length !== masks.length) {
          return;
        }

        const DIM = 0.28;
        const ZOOM_IN = 1.1;
        const ZOOM_OUT = 1.18;
        const REVEAL_EASE = "power2.inOut";

        // Slide 01 starts cleanly visible so entering the section never flashes blank or clips!
        gsap.set(items, { opacity: DIM, willChange: "opacity" });
        gsap.set(items[0], { opacity: 1 });

        gsap.set(masks, { clipPath: HIDDEN, willChange: "clip-path" });
        gsap.set(masks[0], { clipPath: FULL });

        gsap.set(images, {
          scale: ZOOM_IN,
          transformOrigin: "50% 50%",
          force3D: true,
          willChange: "transform",
        });
        gsap.set(images[0], { scale: 1 });

        // Timeline with gentle lead-in and lead-out dwell so entry & exit feel grounded and smooth
        const tl = gsap.timeline({
          defaults: { ease: REVEAL_EASE },
        });

        tl.addLabel("s0", 0);
        // Lead-in dwell on Slide 01
        tl.to({}, { duration: 0.28 });

        for (let i = 1; i < masks.length; i++) {
          const at = tl.duration();
          tl.to(masks[i], { clipPath: FULL, duration: 0.9 }, at)
            .to(images[i], { scale: 1, duration: 0.9, ease: "none" }, at)
            .to(images[i - 1], { scale: ZOOM_OUT, duration: 0.9, ease: "none" }, at)
            .to(items[i - 1], { opacity: DIM, duration: 0.35, ease: "none" }, at)
            .to(items[i], { opacity: 1, duration: 0.35, ease: "none" }, at)
            .addLabel(`s${i}`, at + 0.95)
            // Short natural settle pause on each project before next wipe begins
            .to({}, { duration: 0.22 });
        }

        // Gentle lead-out dwell on final slide before unsticking naturally into Capabilities
        tl.to({}, { duration: 0.28 });

        const dur = tl.duration();
        const labelProgress = SELECTED_PROJECTS.map((_, idx) => {
          const t = tl.labels[`s${idx}`] ?? 0;
          return dur > 0 ? t / dur : 0;
        });

        // Native CSS `position: sticky` handles sticking/unsticking with ZERO pin-spacer jump!
        const st = ScrollTrigger.create({
          id: "portfolio-scroll",
          animation: tl,
          trigger: track,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.45,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            let bestIdx = 0;
            for (let i = 0; i < labelProgress.length; i++) {
              const midpoint =
                i === 0 ? 0 : (labelProgress[i - 1] + labelProgress[i]) * 0.5;
              if (p >= midpoint) bestIdx = i;
            }
            setActiveIndex(bestIdx);
          },
        });

        tlRef.current = tl;
        stRef.current = st;

        // Initialize silky GSAP quickTo cursor follower for the Selected Work showcase
        if (cursorRef.current) {
          quickXRef.current = gsap.quickTo(cursorRef.current, "x", {
            duration: 0.2,
            ease: "power3.out",
          });
          quickYRef.current = gsap.quickTo(cursorRef.current, "y", {
            duration: 0.2,
            ease: "power3.out",
          });
        }

        return () => {
          tlRef.current = null;
          stRef.current = null;
          quickXRef.current = null;
          quickYRef.current = null;
        };
      });
    },
    { scope: sectionRef, dependencies: [SELECTED_PROJECTS.length] }
  );

  const jumpToDesktopSlide = (idx: number) => {
    setActiveIndex(idx);
    const st = stRef.current;
    const tl = tlRef.current;
    if (st && tl && window.innerWidth >= 1024) {
      const dur = tl.duration();
      const labelTime = tl.labels[`s${idx}`] ?? 0;
      const fraction = dur > 0 ? labelTime / dur : 0;
      const dest = Math.round(st.start + (st.end - st.start) * fraction);
      if (window.__lenis) {
        window.__lenis.scrollTo(dest, { lerp: 0.1 });
      } else {
        window.scrollTo({ top: dest, behavior: "smooth" });
      }
    }
  };

  // Mobile interactive diagonal clip-path carousel
  const goMobileSlide = (direction: 1 | -1) => {
    if (mobileAnimatingRef.current) return;
    const nextIdx = activeIndex + direction;
    if (nextIdx < 0 || nextIdx >= SELECTED_PROJECTS.length) return;

    mobileAnimatingRef.current = true;
    const curMask = mobileMaskRefs.current[activeIndex];
    const nextMask = mobileMaskRefs.current[nextIdx];
    const curImg = mobileImgRefs.current[activeIndex];
    const nextImg = mobileImgRefs.current[nextIdx];

    if (direction === 1 && nextMask && nextImg && curImg) {
      gsap.set(nextMask, { zIndex: 15, clipPath: HIDDEN });
      gsap.set(nextImg, { scale: 1 });
      const tl = gsap.timeline({
        onComplete: () => {
          setActiveIndex(nextIdx);
          mobileAnimatingRef.current = false;
        },
      });
      tl.to(nextMask, { clipPath: FULL, duration: 0.85, ease: "power2.inOut" }, 0)
        .to(nextImg, { scale: 1.12, duration: 0.85, ease: "power2.inOut" }, 0)
        .to(curImg, { scale: 1.28, duration: 0.85, ease: "power2.inOut" }, 0);
    } else if (direction === -1 && curMask && nextMask && curImg && nextImg) {
      gsap.set(nextMask, { zIndex: 10, clipPath: FULL });
      gsap.set(curMask, { zIndex: 15 });
      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(curImg, { scale: 1 });
          setActiveIndex(nextIdx);
          mobileAnimatingRef.current = false;
        },
      });
      tl.to(curMask, { clipPath: HIDDEN, duration: 0.85, ease: "power2.inOut" }, 0)
        .to(curImg, { scale: 1, duration: 0.85, ease: "power2.inOut" }, 0)
        .to(nextImg, { scale: 1.12, duration: 0.85, ease: "power2.inOut" }, 0);
    } else {
      setActiveIndex(nextIdx);
      mobileAnimatingRef.current = false;
    }
  };

  const activeProject =
    SELECTED_PROJECTS[Math.min(activeIndex, Math.max(0, SELECTED_PROJECTS.length - 1))] ??
    SELECTED_PROJECTS[0];

  const openContactForm = (subject?: string) => {
    window.dispatchEvent(
      new CustomEvent("aakash:open-contact", { detail: { subject } })
    );
  };

  return (
    <section
      id="work"
      ref={sectionRef}
      className="relative bg-canvas text-crimson"
    >
      {/* ============================================================
          DESKTOP SMOOTH CSS-STICKY SPLIT-SCREEN SHOWCASE
          Zero GSAP pin jumps, zero scroll-snap clipping on entry or exit!
          ============================================================ */}
      <div
        ref={desktopTrackRef}
        className="hidden lg:block relative w-full h-[430vh]"
      >
        <div className="sticky top-0 w-full h-screen pt-14 grid grid-cols-12 border-t border-crimson/12 bg-canvas overflow-hidden">
          {/* Left Editorial Column */}
          <div className="col-span-5 px-8 xl:px-10 py-14 flex flex-col justify-between bg-canvas relative z-20">
            <div>
              <h2
                data-reveal="blur"
                className="text-[clamp(3.2rem,5.8vw,5.4rem)] leading-[0.94] tracking-[-0.035em] font-normal"
              >
                <span className="reveal-line block">Selected</span>
                <span className="reveal-line font-serif italic block">Work</span>
              </h2>
              <p
                data-reveal="blur"
                className="mt-6 max-w-xs text-[14px] leading-relaxed text-crimson/75"
              >
                Production web systems, autonomous agents, mobile apps, and real
                hardware — engineered with intent and shipped end-to-end.
              </p>
            </div>

            {/* Indexed Project List */}
            <div className="divide-y divide-crimson/15 border-t border-b border-crimson/15">
              {SELECTED_PROJECTS.map((project, idx) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => jumpToDesktopSlide(idx)}
                  className="work-item w-full py-5 flex items-baseline justify-between gap-4 text-left cursor-pointer hover:opacity-85"
                  aria-current={idx === activeIndex ? "true" : undefined}
                >
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-[12px] tabular-nums">
                      {project.index}
                    </span>
                    <span className="font-serif italic text-[26px] xl:text-[28px] leading-[1.08] tracking-[-0.015em]">
                      {project.name}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.09em] text-right shrink-0">
                    {project.tags.join(", ")}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Right Bottom-Right Corner Clip-Path Wipe Stage (with Custom Explore More Cursor Override) */}
          <div
            ref={stageRef}
            onPointerEnter={(e) => {
              if (e.pointerType !== "mouse" || !stageRef.current || !cursorRef.current) return;
              const rect = stageRef.current.getBoundingClientRect();
              const x = e.clientX - rect.left;
              const y = e.clientY - rect.top;
              gsap.set(cursorRef.current, { x, y });
              setCursorVisible(true);
            }}
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse" || !stageRef.current) return;
              const rect = stageRef.current.getBoundingClientRect();
              const x = e.clientX - rect.left;
              const y = e.clientY - rect.top;
              if (quickXRef.current && quickYRef.current) {
                quickXRef.current(x);
                quickYRef.current(y);
              } else if (cursorRef.current) {
                gsap.set(cursorRef.current, { x, y });
              }
              if (!cursorVisible) setCursorVisible(true);
            }}
            onPointerLeave={() => {
              setCursorVisible(false);
              setCursorPressed(false);
              setOverActionBtn(false);
            }}
            onPointerDown={() => setCursorPressed(true)}
            onPointerUp={() => setCursorPressed(false)}
            onClick={() => {
              if (overActionBtn) return;
              if (activeProject.contactAction && !activeProject.liveUrl) {
                openContactForm(activeProject.name);
                return;
              }
              window.open(
                activeProject.liveUrl || activeProject.githubUrl,
                "_blank",
                "noopener,noreferrer"
              );
            }}
            className={`col-span-7 relative bg-[#E6E6E6] overflow-hidden ${
              cursorVisible && !overActionBtn ? "cursor-none" : "cursor-pointer"
            }`}
          >
            {SELECTED_PROJECTS.map((project, idx) => (
              <div
                key={project.id}
                className={`slide-mask absolute inset-0 overflow-hidden ${
                  project.imageFit === "contain-dark"
                    ? "bg-[#0D0D0D] flex items-center justify-center px-6 xl:px-10 pt-8 pb-44"
                    : ""
                }`}
                style={{ zIndex: idx + 1 }}
              >
                <ProjectMedia
                  src={project.image}
                  alt={`${project.name} project showcase`}
                  className={
                    project.imageFit === "contain-dark"
                      ? "w-full h-auto max-h-full object-contain rounded-md border border-white/10 shadow-[0_24px_70px_rgba(0,0,0,0.65)]"
                      : "w-full h-full object-cover object-center"
                  }
                  loading={idx === 0 ? "eager" : "lazy"}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian/88 via-obsidian/15 to-transparent pointer-events-none" />
              </div>
            ))}

            {/* Custom Pointer-Following "••• EXPLORE MORE •••" Cursor Override */}
            <div
              ref={cursorRef}
              className="pointer-events-none absolute top-0 left-0 z-40 -translate-x-1/2 -translate-y-1/2 will-change-transform"
            >
              <CircularExploreCursor
                visible={cursorVisible && !overActionBtn}
                pressed={cursorPressed}
              />
            </div>

            {/* Bottom Project Summary & Direct Links */}
            <div className="absolute bottom-0 left-0 right-0 z-30 p-7 xl:p-9 text-white">
              <div className="flex items-end justify-between gap-5">
                <div className="max-w-lg pointer-events-none">
                  <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/75 mb-1.5">
                    {activeProject.index} // {activeProject.tags.join(" · ")}
                  </div>
                  <h3 className="text-2xl xl:text-3xl font-medium tracking-tight">
                    {activeProject.name}
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-white/88">
                    {activeProject.summary}
                  </p>
                </div>

                <div
                  className="flex items-center gap-2.5 shrink-0 cursor-auto"
                  onPointerEnter={() => setOverActionBtn(true)}
                  onPointerLeave={() => setOverActionBtn(false)}
                  onClick={(e) => e.stopPropagation()}
                >
                  {activeProject.liveUrl && (
                    <a
                      href={activeProject.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-crimson text-white hover:bg-white hover:text-crimson transition-colors font-mono text-[11px] uppercase tracking-wider rounded-sm"
                    >
                      <span>Live</span>
                      <ArrowUpRight className="w-4 h-4" strokeWidth={2} />
                    </a>
                  )}
                  {activeProject.contactAction ? (
                    <button
                      type="button"
                      onClick={() => openContactForm(activeProject.name)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/15 backdrop-blur-md border border-white/30 text-white hover:bg-white hover:text-obsidian transition-colors font-mono text-[11px] uppercase tracking-wider rounded-sm cursor-pointer"
                    >
                      <Mail className="w-4 h-4" strokeWidth={1.8} />
                      <span>Contact</span>
                    </button>
                  ) : (
                    <a
                      href={activeProject.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/15 backdrop-blur-md border border-white/30 text-white hover:bg-white hover:text-obsidian transition-colors font-mono text-[11px] uppercase tracking-wider rounded-sm"
                    >
                      <Code2 className="w-4 h-4" strokeWidth={1.8} />
                      <span>Code</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================
          MOBILE TOUCH-SWIPE CAROUSEL WITH OVAL `← 01 →` PILL
          ============================================================ */}
      <div className="lg:hidden px-4 sm:px-6 py-14 border-t border-crimson/12">
        <div className="flex flex-col gap-5">
          <h2 className="text-[clamp(2.6rem,11vw,3.6rem)] leading-[0.95] tracking-[-0.03em] font-normal">
            <span className="block">Selected</span>
            <span className="font-serif italic block">Works</span>
          </h2>

          <p className="ml-auto max-w-[260px] text-[13px] leading-relaxed text-crimson/80">
            Production web systems, autonomous agents, mobile apps, and real
            hardware — engineered with intent and shipped end-to-end.
          </p>
        </div>

        {/* Diagonal Clip-Path Swipeable Frame */}
        <div
          className="relative mt-7 aspect-[4/3] w-full bg-[#ECECEC] overflow-hidden"
          onTouchStart={(e) => {
            const t = e.touches[0];
            if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={(e) => {
            const t = e.changedTouches[0];
            if (!t) return;
            const dx = t.clientX - touchStartRef.current.x;
            const dy = t.clientY - touchStartRef.current.y;
            if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 45) {
              if (dx < 0) goMobileSlide(1);
              else goMobileSlide(-1);
            }
          }}
        >
          {SELECTED_PROJECTS.map((project, idx) => (
            <div
              key={project.id}
              ref={(el) => {
                mobileMaskRefs.current[idx] = el;
              }}
              className={`absolute inset-0 overflow-hidden ${
                project.imageFit === "contain-dark"
                  ? "bg-[#0D0D0D] flex items-center justify-center p-3"
                  : ""
              }`}
              style={{
                zIndex: idx === activeIndex ? 12 : idx < activeIndex ? 6 : 1,
                clipPath: idx <= activeIndex ? FULL : HIDDEN,
              }}
            >
              <ProjectMedia
                ref={(el) => {
                  mobileImgRefs.current[idx] = el;
                }}
                src={project.image}
                alt={project.name}
                className={
                  project.imageFit === "contain-dark"
                    ? "w-full h-auto max-h-full object-contain rounded-sm"
                    : "w-full h-full object-cover object-center"
                }
              />
            </div>
          ))}
        </div>

        {/* Mobile Bottom Row */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-crimson/75">
              {activeProject.tags.join(", ")}
            </div>
            {activeProject.contactAction ? (
              <button
                type="button"
                onClick={() => openContactForm(activeProject.name)}
                className="mt-1 inline-flex items-center gap-1.5 font-serif italic text-2xl text-crimson text-left cursor-pointer"
              >
                <span>{activeProject.name}</span>
                <span aria-hidden="true">↗</span>
              </button>
            ) : (
              <a
                href={activeProject.liveUrl || activeProject.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1.5 font-serif italic text-2xl text-crimson"
              >
                <span>{activeProject.name}</span>
                <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>

          <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full border border-crimson/60 font-mono text-[12px] text-crimson shrink-0">
            <button
              type="button"
              onClick={() => goMobileSlide(-1)}
              disabled={activeIndex === 0}
              aria-label="Previous project"
              className="disabled:opacity-25 cursor-pointer"
            >
              ←
            </button>
            <span className="tabular-nums font-medium">
              {String(activeIndex + 1).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => goMobileSlide(1)}
              disabled={activeIndex === SELECTED_PROJECTS.length - 1}
              aria-label="Next project"
              className="disabled:opacity-25 cursor-pointer"
            >
              →
            </button>
          </div>
        </div>

        <p className="mt-3 text-[13px] leading-relaxed text-crimson/80">
          {activeProject.summary}
        </p>

        {activeProject.contactAction && (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => openContactForm(activeProject.name)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-crimson text-white font-mono text-[11px] uppercase tracking-wider rounded-sm cursor-pointer hover:bg-crimson-deep transition-colors"
            >
              <Mail className="w-4 h-4" strokeWidth={1.8} />
              <span>Contact</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

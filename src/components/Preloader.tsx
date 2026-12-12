"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Scissors } from "lucide-react";
import { Wordmark } from "./Wordmark";

const DIGIT_H = 20;
const ONES_STEP = 5;

const ONES_DIGITS = Array.from({ length: 12 }, () => [0, 5]).flat();
const TENS_DIGITS = Array.from({ length: 12 }, () => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).flat();
const HUNDREDS_DIGITS = [0, 1];

/**
 * Exact Neutomni Initial Page-Load Animation (matched frame-by-frame from uploaded load video):
 * 1. Full crimson screen split into Top 60vh Curtain + Bottom 40vh Curtain along a dashed cut line.
 * 2. Giant white AAKASH letters drop in from top (`y: -300 -> 0`, center-out stagger) into EXACT pixel
 *    registration over the crimson hero wordmark underneath.
 * 3. Along the 60vh seam: compact odometer rolls `000 -> 100` (`ONES_STEP=5`) on the left while
 *    a white scissors icon cuts left-to-right (`0% -> 100%`), turning the dashed perforation into a
 *    solid cut line behind it, and 5 geometric polygon dots glide in from left to cluster at center.
 * 4. At 100%, the top 60% curtain peels UPWARD (`height: 60% -> 0%`, wiping the wordmark in-place
 *    from white-on-crimson into crimson-on-white!) while the bottom 40% curtain peels DOWNWARD
 *    (`height: 40% -> 0%`) to expose the hero from the cut seam outward!
 */
export function Preloader() {
  const [visible, setVisible] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const topCurtainRef = useRef<HTMLDivElement>(null);
  const bottomCurtainRef = useRef<HTMLDivElement>(null);
  const seamRef = useRef<HTMLDivElement>(null);
  const scissorsRef = useRef<HTMLDivElement>(null);
  const cutFillRef = useRef<HTMLDivElement>(null);
  const stripHRef = useRef<HTMLDivElement>(null);
  const stripTRef = useRef<HTMLDivElement>(null);
  const stripORef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setVisible(false);
      return;
    }

    const isMobile = window.innerWidth <= 768;
    const cutDuration = isMobile ? 1.7 : 2.9;

    const ctx = gsap.context(() => {
      const letters = rootRef.current?.querySelectorAll(".preloader-letter");
      const dots = rootRef.current?.querySelectorAll(".preloader-dot");
      const proxy = { val: 0 };

      if (letters && letters.length) {
        gsap.set(letters, { y: -300 });
      }
      if (dots && dots.length) {
        gsap.set(dots, { x: "-75vw", opacity: 0.9 });
      }
      gsap.set([stripHRef.current, stripTRef.current, stripORef.current], { y: 0 });
      gsap.set(scissorsRef.current, { left: "3%" });
      gsap.set(cutFillRef.current, { width: "3%" });

      const tl = gsap.timeline({
        onComplete: () => setVisible(false),
      });

      // 1. Center-out monumental white AAKASH letter drop (y: -300 -> 0)
      if (letters && letters.length) {
        tl.to(
          letters,
          {
            y: 0,
            duration: isMobile ? 1.15 : 1.9,
            ease: "power1.out",
            stagger: { each: 0.05, from: "center" },
          },
          0
        );
      }

      // 2. Odometer rolls 000 -> 100 while scissors physically cut across the dashed seam line!
      tl.to(
        proxy,
        {
          val: 100,
          duration: cutDuration,
          ease: "power2.inOut",
          onUpdate: () => {
            const v = proxy.val;
            gsap.set(stripHRef.current, { y: -(v / 100) * DIGIT_H });
            gsap.set(stripTRef.current, { y: -(v / 10) * DIGIT_H });
            gsap.set(stripORef.current, { y: -(v / ONES_STEP) * DIGIT_H });
          },
        },
        0
      )
        .to(
          scissorsRef.current,
          {
            left: "101%",
            duration: cutDuration,
            ease: "power2.inOut",
          },
          0
        )
        .to(
          cutFillRef.current,
          {
            width: "100%",
            duration: cutDuration,
            ease: "power2.inOut",
          },
          0
        );

      // 3. Five tiny white geometric shapes glide in from far left (-75vw -> tight cluster at center)
      if (dots && dots.length) {
        tl.to(
          dots,
          {
            x: 0,
            duration: isMobile ? 1.0 : 1.55,
            ease: "power2.out",
            stagger: { each: 0.09, from: "end" },
          },
          cutDuration * 0.32
        );
      }

      // 4. Seam HUD fades instantly as cut completes, then 60/40 SPLIT CURTAIN PEELS APART!
      const splitAt = cutDuration + 0.08;

      tl.to(
        seamRef.current,
        {
          opacity: 0,
          duration: 0.16,
          ease: "power1.out",
        },
        splitAt - 0.05
      )
        // Top 60vh curtain wipes UPWARD -> creates the exact in-place white->crimson AAKASH wipe!
        .to(
          topCurtainRef.current,
          {
            height: "0%",
            duration: isMobile ? 0.72 : 0.95,
            ease: "power3.inOut",
          },
          splitAt
        )
        // Bottom 40vh curtain wipes DOWNWARD -> exposes hero canvas from the cut seam outward!
        .to(
          bottomCurtainRef.current,
          {
            height: "0%",
            duration: isMobile ? 0.72 : 0.95,
            ease: "power3.inOut",
          },
          splitAt
        );
    }, rootRef);

    return () => ctx.revert();
  }, []);

  if (!visible) return null;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="fixed inset-0 z-[100] pointer-events-none select-none overflow-hidden"
    >
      {/* =================================================================
          TOP 60vh CRIMSON CURTAIN (peels UPWARD: height 60% -> 0%)
          White AAKASH sits at the EXACT pixel position of the crimson hero wordmark!
          ================================================================= */}
      <div
        ref={topCurtainRef}
        className="fixed top-0 left-0 right-0 h-[60vh] bg-crimson overflow-hidden will-change-[height]"
      >
        {/* Pixel-exact registration with Header's top wordmark (max-w-[1440px], px-4/6/8, top-3) */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 relative h-full">
          <div className="absolute top-[12px] left-4 sm:left-6 md:left-8 right-4 sm:right-6 md:right-8 overflow-hidden">
            <Wordmark
              className="w-full h-auto block text-[#F0EDE6]"
              letterClassName="preloader-letter"
            />
          </div>
        </div>
      </div>

      {/* =================================================================
          BOTTOM 40vh CRIMSON CURTAIN (peels DOWNWARD: height 40% -> 0%)
          Holds the 5 gliding white geometric polygon dots clustering at center
          ================================================================= */}
      <div
        ref={bottomCurtainRef}
        className="fixed bottom-0 left-0 right-0 h-[40vh] bg-crimson overflow-hidden flex flex-col justify-end pb-7 items-center will-change-[height]"
      >
        <div className="flex items-center justify-center gap-2.5">
          {[4, 5, 6, 8, 24].map((sides, idx) => (
            <span
              key={sides}
              className="preloader-dot w-2.5 h-2.5 bg-[#F0EDE6] inline-block"
              style={{
                borderRadius: sides >= 24 ? "9999px" : "0px",
                transform: idx === 0 ? "rotate(45deg)" : undefined,
                clipPath:
                  sides === 5
                    ? "polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)"
                    : sides === 6
                    ? "polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%)"
                    : sides === 8
                    ? "polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)"
                    : undefined,
              }}
            />
          ))}
        </div>
      </div>

      {/* =================================================================
          THE 60vh SEAM LINE: Odometer (left) + Traveling Scissors + Cut Along Line (right)
          ================================================================= */}
      <div
        ref={seamRef}
        className="fixed left-0 right-0 top-[60vh] -translate-y-1/2 z-20"
      >
        {/* Dashed un-cut perforation across full width */}
        <div className="w-full border-t border-dashed border-[#F0EDE6]/55" />

        {/* Solid cut line left behind by the traveling scissors */}
        <div
          ref={cutFillRef}
          className="absolute left-0 top-0 h-[1.5px] bg-[#F0EDE6]"
          style={{ width: "3%" }}
        />

        {/* Traveling White Scissors Icon cutting along the seam! */}
        <div
          ref={scissorsRef}
          className="absolute top-0 -translate-y-1/2 -translate-x-1/2 text-[#F0EDE6] bg-crimson px-1"
          style={{ left: "3%" }}
        >
          <Scissors className="w-5 h-5 rotate-0 block" strokeWidth={1.75} />
        </div>

        {/* Seam Metadata Row (above seam line: Odometer on left, CUT ALONG LINE »»» on right) */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 flex items-center justify-between -mt-7">
          {/* Exact Compact Rolling Odometer (#countup-counter) */}
          <div
            id="countup-counter"
            className="flex items-center font-mono font-bold text-[13px] text-[#F0EDE6] tabular-nums"
          >
            {[
              { ref: stripHRef, digits: HUNDREDS_DIGITS, key: "h" },
              { ref: stripTRef, digits: TENS_DIGITS, key: "t" },
              { ref: stripORef, digits: ONES_DIGITS, key: "o" },
            ].map((col) => (
              <div
                key={col.key}
                className="relative w-[10px] overflow-hidden"
                style={{ height: `${DIGIT_H}px` }}
              >
                <div
                  className="pointer-events-none absolute top-0 left-0 right-0 h-[5px] z-10"
                  style={{
                    background: "linear-gradient(to bottom, #CF1830, transparent)",
                  }}
                />
                <div
                  className="pointer-events-none absolute bottom-0 left-0 right-0 h-[5px] z-10"
                  style={{
                    background: "linear-gradient(to top, #CF1830, transparent)",
                  }}
                />
                <div
                  ref={col.ref}
                  className="absolute left-0 right-0 top-0 flex flex-col items-center"
                >
                  {col.digits.map((d, i) => (
                    <div
                      key={`${col.key}-${i}`}
                      className="w-full flex items-center justify-center leading-none"
                      style={{ height: `${DIGIT_H}px` }}
                    >
                      {d}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Right Cut-Along-Line Indicator */}
          <div className="flex items-center gap-2 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[#F0EDE6]/90">
            <span>cut along line</span>
            <span className="tracking-[0.2em]">» » »</span>
          </div>
        </div>
      </div>
    </div>
  );
}

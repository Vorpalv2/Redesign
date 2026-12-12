"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    __lenis?: Lenis | null;
  }
}

export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) {
      window.__lenis = null;
      return;
    }

    const LERP_SMOOTH = 0.07;
    const LERP_MOBILE = 0.3;
    const isMobile = window.matchMedia("(max-width: 768px)").matches;

    const lenis = new Lenis({
      lerp: isMobile ? LERP_MOBILE : LERP_SMOOTH,
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
    });

    window.__lenis = lenis;
    ScrollTrigger.config({ limitCallbacks: true, ignoreMobileResize: true });

    const onScroll = () => ScrollTrigger.update();
    lenis.on("scroll", onScroll);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Exact Neutomni [data-reveal="blur"] line-by-line blur + rise reveal
    const blurCtx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-reveal="blur"]').forEach((el) => {
        const targets = el.querySelectorAll(".reveal-line");
        const animTargets = targets.length > 0 ? targets : [el];

        gsap.fromTo(
          animTargets,
          {
            opacity: 0,
            filter: "blur(10px)",
            y: 15,
          },
          {
            opacity: 1,
            filter: "blur(0px)",
            y: 0,
            duration: 0.45,
            ease: "power1.out",
            stagger: 0.12,
            overwrite: true,
            scrollTrigger: {
              trigger: el,
              start: "top 86%",
              toggleActions: "play none none none",
            },
          }
        );
      });
    });

    // Smooth anchor navigation via Lenis
    const handleAnchorClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement | null)?.closest("a");
      if (!target) return;
      const href = target.getAttribute("href");
      if (!href || !href.startsWith("#") || href.length <= 1) return;
      const dest = document.querySelector(href);
      if (dest instanceof HTMLElement) {
        event.preventDefault();
        lenis.scrollTo(dest, { offset: 0, lerp: 0.12 });
      }
    };
    document.addEventListener("click", handleAnchorClick);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        ScrollTrigger.refresh(true);
      });
    }
    const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(true), 500);

    let resizeTimer: number | undefined;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => ScrollTrigger.refresh(true), 200);
    };
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      window.clearTimeout(refreshTimer);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("click", handleAnchorClick);
      blurCtx.revert();
      lenis.off("scroll", onScroll);
      gsap.ticker.remove(tick);
      lenis.destroy();
      window.__lenis = null;
    };
  }, []);

  return <>{children}</>;
}

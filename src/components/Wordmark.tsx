"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";

interface WordmarkProps {
  className?: string;
  label?: string;
  /** Enables the Neutomni-exact continuous 60°-step morphing geometric polygon emblem (used in Footer) */
  morphingEmblem?: boolean;
  /** Optional class applied to every letter path for staggered drop-in animations */
  letterClassName?: string;
}

/**
 * Generates an SVG polygon path around center (cx, cy) with outer radius R
 * for smoothly morphing the geometric emblem inside the footer wordmark.
 */
function regularPolygonPoints(
  cx: number,
  cy: number,
  r: number,
  sides: number,
  rotationRad: number
): string {
  const samples = 48;
  const sector = (Math.PI * 2) / sides;
  const blend = sides >= 20 ? 1 : 0;
  const parts: string[] = [];
  for (let i = 0; i < samples; i++) {
    const theta = (i / samples) * Math.PI * 2;
    const local = ((theta % sector) + sector) % sector - sector / 2;
    const polyR = (r * Math.cos(sector / 2)) / Math.max(0.5, Math.cos(local));
    const rad = blend ? r : polyR;
    const x = cx + Math.cos(theta + rotationRad) * rad;
    const y = cy + Math.sin(theta + rotationRad) * rad;
    parts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `${parts.join(" ")} Z`;
}

/**
 * Original monumental geometric Swiss architectural wordmark: "AAKASH"
 * With Neutomni-style bold modular proportions, stencil precision cuts,
 * overbar/underbar architectural accents, and optional continuously morphing geometric emblem.
 */
export function Wordmark({
  className = "w-full h-auto block",
  label = "AAKASH",
  morphingEmblem = false,
  letterClassName = "",
}: WordmarkProps) {
  const morphPathRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (!morphingEmblem || !morphPathRef.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    // Exact Neutomni footer loop: 7 shape stages rotating +60deg per 1s power2.inOut step
    const stages = [4, 5, 6, 8, 10, 24, 4];
    const proxy = { sides: 4, rot: 0 };
    const cx = 338;
    const cy = 128;
    const r = 64;

    const updatePath = () => {
      if (!morphPathRef.current) return;
      morphPathRef.current.setAttribute(
        "d",
        regularPolygonPoints(cx, cy, r, proxy.sides, (proxy.rot * Math.PI) / 180)
      );
    };
    updatePath();

    const tl = gsap.timeline({ repeat: -1 });
    for (let i = 1; i < stages.length; i++) {
      tl.to(proxy, {
        sides: stages[i],
        rot: i * 60,
        duration: 1,
        ease: "power2.inOut",
        onUpdate: updatePath,
      });
    }

    return () => {
      tl.kill();
    };
  }, [morphingEmblem]);

  return (
    <svg
      viewBox="0 0 1400 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={label}
    >
      {/* A #1 */}
      <g className={letterClassName}>
        <path
          d="M0 212L74 8H134L208 212H164L147 162H61L44 212H0ZM72 128H136L104 34L72 128Z"
          fill="currentColor"
        />
        <rect x="64" y="182" width="80" height="30" fill="currentColor" />
      </g>

      {/* A #2 (with signature overbar — transforms into continuous morphing geometric O-ring emblem in footer) */}
      <g className={letterClassName}>
        <rect x="234" y="8" width="208" height="28" fill="currentColor" />
        {morphingEmblem ? (
          <>
            <path
              ref={morphPathRef}
              d={regularPolygonPoints(338, 128, 64, 4, 0)}
              stroke="currentColor"
              strokeWidth="34"
              fill="none"
              strokeLinejoin="miter"
            />
          </>
        ) : (
          <path
            d="M234 212L302 52H374L442 212H398L382 170H294L278 212H234ZM306 138H370L338 66L306 138Z"
            fill="currentColor"
          />
        )}
      </g>

      {/* K */}
      <g className={letterClassName}>
        <rect x="472" y="8" width="40" height="204" fill="currentColor" />
        <path
          d="M524 106L616 8H668L572 108L674 212H620L524 112V106Z"
          fill="currentColor"
        />
      </g>

      {/* A #3 */}
      <g className={letterClassName}>
        <path
          d="M700 212L774 8H834L908 212H864L847 162H761L744 212H700ZM772 128H836L804 34L772 128Z"
          fill="currentColor"
        />
      </g>

      {/* S */}
      <g className={letterClassName}>
        <path
          d="M938 62C938 24 968 8 1036 8C1104 8 1134 28 1136 66H1094C1092 46 1076 38 1036 38C996 38 980 46 980 62C980 78 994 84 1044 92C1112 103 1140 120 1140 156C1140 196 1106 214 1038 214C968 214 934 192 932 152H974C976 174 994 184 1038 184C1080 184 1098 175 1098 158C1098 142 1082 134 1030 125C964 114 938 96 938 62Z"
          fill="currentColor"
        />
      </g>

      {/* H */}
      <g className={letterClassName}>
        <rect x="1172" y="8" width="42" height="204" fill="currentColor" />
        <rect x="1358" y="8" width="42" height="204" fill="currentColor" />
        <rect x="1226" y="92" width="120" height="36" fill="currentColor" />
      </g>
    </svg>
  );
}

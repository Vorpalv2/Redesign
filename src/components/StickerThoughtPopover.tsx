"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Mail, X } from "lucide-react";
import { usePortfolioData } from "./PortfolioDataProvider";

interface AnchorRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

interface StickerThoughtPopoverProps {
  open: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
  /** "down" for top Hero Header sticker, "up" for bottom Footer sticker */
  direction: "down" | "up";
}

/**
 * Anchored Thinking-Bubble Contact Form that pops directly out of the actual
 * Aakash sticker on the "H" crossbar — no dark fullscreen backdrop, no duplicate sticker!
 */
export function StickerThoughtPopover({
  open,
  onClose,
  anchorRef,
  direction,
}: StickerThoughtPopoverProps) {
  const { profile: PROFILE } = usePortfolioData();
  const popoverRef = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<AnchorRect | null>(null);
  const [vp, setVp] = useState({ w: 1440, h: 900 });

  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [messageText, setMessageText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [copied, setCopied] = useState(false);

  // Measure the live sticker's exact viewport coordinates whenever opened or resized
  useEffect(() => {
    if (!open) return;

    const measure = () => {
      const el = anchorRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setAnchor({
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
      });
      setVp({ w: window.innerWidth, h: window.innerHeight });
    };

    measure();
    setSubmitted(false);

    const startScrollY = window.scrollY;
    const onScroll = () => {
      if (Math.abs(window.scrollY - startScrollY) > 70) {
        onClose();
      } else {
        measure();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    const onPointerDownOutside = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (anchorRef.current?.contains(target)) return;
      onClose();
    };

    window.addEventListener("resize", measure, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDownOutside);

    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDownOutside);
    };
  }, [open, anchorRef, onClose]);

  if (!open || !anchor || typeof document === "undefined") return null;

  const isMobile = vp.w < 640;
  const cardWidth = Math.min(392, vp.w - 24);
  const rightMargin = Math.max(12, Math.min(vp.w - cardWidth - 12, vp.w - anchor.right));

  // Compute exact sticker center X relative to the right-aligned popover container
  const cardRightEdge = vp.w - rightMargin;
  const stickerCenterX = anchor.left + anchor.width * 0.42;
  const tailOffsetFromRight = Math.max(
    24,
    Math.min(cardWidth - 48, cardRightEdge - stickerCenterX)
  );

  // Vertical anchoring directly adjacent to the actual sticker on the "H"
  const topPosition =
    direction === "down"
      ? Math.max(16, Math.round(anchor.bottom + (isMobile ? 34 : 42)))
      : undefined;
  const bottomPosition =
    direction === "up"
      ? Math.max(16, Math.round(vp.h - anchor.top + 32))
      : undefined;

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = PROFILE.links.email;
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    const subjectLine = `Thought from ${senderName || "Portfolio Visitor"}`;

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
        setSubmitError(json.error || "Could not send thought.");
      } else {
        setSubmitted(true);
        setSenderName("");
        setSenderEmail("");
        setMessageText("");
      }
    } catch {
      setSubmitError("Network error — please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      ref={popoverRef}
      role="dialog"
      aria-label="Aakash thinking bubble contact form"
      className="fixed z-[95]"
      style={{
        width: `${cardWidth}px`,
        right: `${rightMargin}px`,
        top: topPosition !== undefined ? `${topPosition}px` : undefined,
        bottom: bottomPosition !== undefined ? `${bottomPosition}px` : undefined,
      }}
    >
      {/* 3 Graduated Thought-Trail Circles connecting directly to the real sticker on "H" */}
      {direction === "down" ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-[44px] h-[44px] w-[82px]"
          style={{ right: `${Math.max(8, tailOffsetFromRight - 14)}px` }}
        >
          {/* Smallest circle right by the sticker */}
          <span
            className="animate-thought-dot absolute top-0 right-1 w-2.5 h-2.5 rounded-full bg-white border-2 border-crimson shadow-sm block"
            style={{ animationDelay: "0ms" }}
          />
          {/* Medium circle */}
          <span
            className="animate-thought-dot absolute top-[12px] right-6 w-4 h-4 rounded-full bg-white border-2 border-crimson shadow-md block"
            style={{ animationDelay: "35ms" }}
          />
          {/* Largest circle kissing the top of the thought cloud */}
          <span
            className="animate-thought-dot absolute top-[26px] right-12 w-5 h-5 rounded-full bg-white border-2 border-crimson shadow-md block"
            style={{ animationDelay: "65ms" }}
          />
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[34px] h-[34px] w-[76px]"
          style={{ right: `${Math.max(8, tailOffsetFromRight - 14)}px` }}
        >
          {/* Largest circle kissing the bottom of the thought cloud */}
          <span
            className="animate-thought-dot absolute top-0 right-12 w-5 h-5 rounded-full bg-white border-2 border-crimson shadow-md block"
            style={{ animationDelay: "65ms" }}
          />
          {/* Medium circle */}
          <span
            className="animate-thought-dot absolute top-[14px] right-6 w-4 h-4 rounded-full bg-white border-2 border-crimson shadow-md block"
            style={{ animationDelay: "35ms" }}
          />
          {/* Smallest circle right above the footer sticker's head */}
          <span
            className="animate-thought-dot absolute top-[25px] right-1 w-2.5 h-2.5 rounded-full bg-white border-2 border-crimson shadow-sm block"
            style={{ animationDelay: "0ms" }}
          />
        </div>
      )}

      {/* Main Thinking-Bubble Cloud Card (no fullscreen backdrop — floats organically from the sticker!) */}
      <div
        className="animate-thought-bubble relative bg-white text-crimson rounded-[30px] border-2 border-crimson shadow-[0_24px_64px_rgba(18,18,22,0.18),0_4px_16px_rgba(207,24,48,0.1)] p-2"
        style={{
          transformOrigin: direction === "down" ? "84% -10%" : "84% 110%",
          animationDelay: "70ms",
        }}
      >
        <div
          className="rounded-[23px] border border-dashed border-crimson/25 p-4 sm:p-5"
          style={{
            backgroundImage:
              "radial-gradient(rgba(207, 24, 48, 0.08) 1px, transparent 1px)",
            backgroundSize: "15px 15px",
          }}
        >
          {/* Top Thought-Node Status Bar */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-crimson/8 border border-crimson/20 font-mono text-[9.5px] uppercase tracking-[0.14em] text-crimson">
              <span className="flex items-center gap-1" aria-hidden="true">
                <span className="w-1.5 h-1.5 rounded-full bg-crimson animate-pulse" />
                <span className="w-1.5 h-1.5 rounded-full bg-crimson/60 animate-pulse [animation-delay:180ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-crimson/35 animate-pulse [animation-delay:360ms]" />
              </span>
              <span>Thinking Node</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close thinking bubble"
              className="w-7 h-7 rounded-full border border-crimson/25 bg-white text-crimson hover:bg-crimson hover:text-white transition-colors flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2} />
            </button>
          </div>

          <h3 className="mt-3 text-[22px] sm:text-[24px] leading-[1.08] font-normal tracking-tight">
            What&apos;s on <span className="font-serif italic">your mind?</span>
          </h3>
          <p className="mt-1 text-[12.5px] leading-relaxed text-crimson/78">
            Drop a quick note straight into my inbox — roles, AI builds, or
            hardware ideas.
          </p>

          <form onSubmit={handleSubmit} className="mt-3.5 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Your name"
                aria-label="Your name"
                className="w-full px-3 py-2 rounded-2xl bg-white border border-crimson/25 text-[12.5px] text-crimson placeholder:text-crimson/45 focus:outline-none focus:border-crimson transition-colors"
              />
              <input
                type="email"
                required
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder="Your email"
                aria-label="Your email"
                className="w-full px-3 py-2 rounded-2xl bg-white border border-crimson/25 text-[12.5px] text-crimson placeholder:text-crimson/45 focus:outline-none focus:border-crimson transition-colors"
              />
            </div>
            <textarea
              rows={3}
              required
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Type a thought, project brief, or just say hi..."
              aria-label="Your message"
              className="w-full px-3 py-2 rounded-2xl bg-white border border-crimson/25 text-[12.5px] text-crimson placeholder:text-crimson/45 focus:outline-none focus:border-crimson resize-none transition-colors"
            />
            {submitError && (
              <p className="text-[11.5px] text-crimson font-medium">
                {submitError}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full bg-crimson text-white font-mono text-[10.5px] uppercase tracking-[0.12em] hover:bg-crimson-deep disabled:opacity-60 transition-colors shadow-[0_8px_18px_rgba(207,24,48,0.24)] cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>
                {submitting
                  ? "Sending..."
                  : submitted
                    ? "Thought Sent ✓"
                    : "Send Thought"}
              </span>
            </button>
          </form>

          <div className="mt-3 pt-3 border-t border-dashed border-crimson/20 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-serif italic text-[13.5px] truncate">
                {PROFILE.email}
              </span>
              <button
                type="button"
                onClick={copyEmail}
                className="px-2 py-0.5 rounded-full border border-crimson/25 bg-white text-crimson font-mono text-[9px] uppercase tracking-wider hover:bg-crimson hover:text-white transition-colors shrink-0 cursor-pointer"
              >
                {copied ? "Copied ✓" : "Copy"}
              </button>
            </div>

            <div className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider shrink-0">
              <a
                href={PROFILE.links.linkedin}
                target="_blank"
                rel="noreferrer"
                className="px-2 py-0.5 rounded-full border border-crimson/30 bg-white text-crimson hover:bg-crimson hover:text-white transition-colors"
              >
                LinkedIn
              </a>
              <a
                href={PROFILE.links.github}
                target="_blank"
                rel="noreferrer"
                className="px-2 py-0.5 rounded-full border border-crimson/30 bg-white text-crimson hover:bg-crimson hover:text-white transition-colors"
              >
                GitHub
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Home } from "lucide-react";

/**
 * Isolated client island for the Server Component 404 page:
 * displays the live unmatched pathname (hydration-safe for static /_not-found)
 * and handles browser-history "Go Back" with a safe fallback to "/".
 */
export function NotFoundClientControls() {
  const pathname = usePathname();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const displayPath = mounted && pathname ? pathname : "/404";

  const handleGoBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  return (
    <div className="mt-6 space-y-6">
      {/* Live Attempted Path Monospace Chip */}
      <div className="inline-flex items-center gap-2.5 max-w-full px-3.5 py-2 bg-surface border border-crimson/20 font-mono text-[11.5px] text-crimson/85">
        <span className="px-1.5 py-0.5 bg-crimson text-white text-[10px] font-semibold uppercase tracking-wider shrink-0">
          GET
        </span>
        <span className="truncate">{displayPath}</span>
        <span className="text-crimson/45 shrink-0">→</span>
        <span className="font-semibold text-crimson shrink-0">404</span>
      </div>

      {/* Primary & Secondary Navigation Recovery Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-3 bg-crimson text-white hover:bg-crimson-deep transition-colors font-mono text-[11.5px] uppercase tracking-[0.12em] rounded-sm"
        >
          <Home className="w-4 h-4" strokeWidth={1.8} />
          <span>Back to Home</span>
        </Link>

        <button
          type="button"
          onClick={handleGoBack}
          className="inline-flex items-center gap-2 px-5 py-3 border border-crimson/35 text-crimson hover:bg-crimson hover:text-white transition-colors font-mono text-[11.5px] uppercase tracking-[0.12em] rounded-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.8} />
          <span>Go Back</span>
        </button>
      </div>
    </div>
  );
}

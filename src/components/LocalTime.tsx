"use client";

import { useEffect, useState } from "react";
import { PROFILE } from "@/data/portfolio";

interface LocalTimeProps {
  className?: string;
  showLabel?: boolean;
  labelClassName?: string;
}

export function LocalTime({
  className = "",
  showLabel = true,
  labelClassName = "",
}: LocalTimeProps) {
  const [timeStr, setTimeStr] = useState<string>("--:--:--");

  useEffect(() => {
    const formatTime = () => {
      try {
        const now = new Date();
        const formatted = new Intl.DateTimeFormat("en-GB", {
          timeZone: PROFILE.timezone,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(now);
        setTimeStr(formatted);
      } catch {
        setTimeStr("12:00:00");
      }
    };

    formatTime();
    const interval = window.setInterval(formatTime, 1000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className={`font-mono text-[11px] uppercase tracking-[0.08em] tabular-nums ${className}`}>
      {showLabel && (
        <div className={`opacity-75 mb-0.5 ${labelClassName}`}>LOCAL TIME</div>
      )}
      <div>
        {timeStr} <span className="opacity-80">({PROFILE.timezoneLabel})</span>
      </div>
    </div>
  );
}

"use client";

import { forwardRef } from "react";
import { isVideoMediaUrl } from "@/lib/media";

interface ProjectMediaProps {
  src: string;
  alt: string;
  className?: string;
  loading?: "eager" | "lazy";
  controls?: boolean;
}

/**
 * Renders either a silent, looping inline <video> or a standard <img>
 * based on whether the Vercel Blob URL is a video (.mp4, .webm, .mov, .m4v, .ogv)
 * or an image. Forwards ref to the underlying DOM element for GSAP / carousel transforms.
 */
export const ProjectMedia = forwardRef<HTMLElement, ProjectMediaProps>(
  function ProjectMedia({ src, alt, className, loading, controls = false }, ref) {
    if (isVideoMediaUrl(src)) {
      return (
        <video
          ref={ref as React.Ref<HTMLVideoElement>}
          src={src}
          aria-label={alt}
          className={className}
          autoPlay
          loop
          muted
          playsInline
          controls={controls}
          preload="metadata"
        />
      );
    }

    return (
      <img
        ref={ref as React.Ref<HTMLImageElement>}
        src={src}
        alt={alt}
        className={className}
        loading={loading}
      />
    );
  }
);

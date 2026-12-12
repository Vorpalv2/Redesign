"use client";

import { forwardRef } from "react";
import { isVideoMediaUrl } from "@/lib/media";

interface ProjectMediaProps {
  src: string;
  alt: string;
  className?: string;
  loading?: "eager" | "lazy";
  controls?: boolean;
  loop?: boolean;
  autoPlay?: boolean;
  onEnded?: () => void;
  onError?: () => void;
}

/**
 * Renders either a silent, inline <video> or a standard <img>
 * based on whether the Vercel Blob URL is a video (.mp4, .webm, .mov, .m4v, .ogv)
 * or an image. Forwards ref to the underlying DOM element for GSAP / carousel transforms.
 */
export const ProjectMedia = forwardRef<HTMLElement, ProjectMediaProps>(
  function ProjectMedia(
    {
      src,
      alt,
      className,
      loading,
      controls = false,
      loop = true,
      autoPlay = true,
      onEnded,
      onError,
    },
    ref
  ) {
    if (isVideoMediaUrl(src)) {
      return (
        <video
          ref={ref as React.Ref<HTMLVideoElement>}
          src={src}
          aria-label={alt}
          className={className}
          autoPlay={autoPlay}
          loop={loop}
          muted
          playsInline
          controls={controls}
          preload="metadata"
          onEnded={onEnded}
          onError={onError}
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

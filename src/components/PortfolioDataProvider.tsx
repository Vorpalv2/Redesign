"use client";

import { createContext, useContext } from "react";
import {
  FAQ_LINES,
  PROFILE,
  SELECTED_PROJECTS,
  type ProjectItem,
} from "@/data/portfolio";
import type { DynamicProfile, PortfolioPayload } from "@/lib/portfolio-data";

const defaultValue: PortfolioPayload = {
  profile: {
    name: PROFILE.name,
    handle: PROFILE.handle,
    roleLine: PROFILE.roleLine,
    email: PROFILE.email,
    location: PROFILE.location,
    timezone: PROFILE.timezone,
    timezoneLabel: PROFILE.timezoneLabel,
    availability: PROFILE.availability,
    portraitUrl: PROFILE.portraitUrl,
    bioShort: PROFILE.bioShort,
    heroEquation: PROFILE.heroEquation,
    aboutHighlights: PROFILE.aboutHighlights,
    links: PROFILE.links,
  },
  projects: SELECTED_PROJECTS,
  faqLines: FAQ_LINES,
};

const PortfolioDataContext = createContext<PortfolioPayload>(defaultValue);

export function PortfolioDataProvider({
  data,
  children,
}: {
  data: PortfolioPayload;
  children: React.ReactNode;
}) {
  return (
    <PortfolioDataContext.Provider value={data}>
      {children}
    </PortfolioDataContext.Provider>
  );
}

export function usePortfolioData(): {
  profile: DynamicProfile;
  projects: ProjectItem[];
  faqLines: string[];
} {
  return useContext(PortfolioDataContext);
}

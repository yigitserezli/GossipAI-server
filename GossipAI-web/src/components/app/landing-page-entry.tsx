"use client";

import { LandingPage } from "@/components/app/landing-page";
import type { SloganEntry } from "@/components/app/landing/types";

export function LandingPageEntry({ slogans }: { slogans?: Record<string, SloganEntry> }) {
    return <LandingPage slogans={slogans} />;
}

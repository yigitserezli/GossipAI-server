"use client";

import { useMemo, useSyncExternalStore } from "react";
import { z } from "zod";
import { TRANSLATIONS, type LandingLanguage } from "@/components/app/landing/content";
import { IntroLoader } from "@/components/app/landing/intro-loader";
import { SmoothScroll } from "@/components/app/landing/smooth-scroll";
import {
    getServerLandingLanguage,
    readStoredLandingLanguage,
    storeLandingLanguage,
    subscribeToLandingLanguage,
} from "@/components/app/landing/language-storage";
import {
    LandingBackground,
    LandingCtaSection,
    LandingFeatureRealmSection,
    LandingFeaturesSection,
    LandingFooter,
    LandingHero,
    LandingHowItWorksSection,
    LandingNavbar,
    LandingPricingSection,
    LandingValueSection,
} from "@/components/app/landing/sections";
import type { SloganEntry } from "@/components/app/landing/types";
import { useApiQuery } from "@/lib/query/hooks";

const publicPlanSchema = z.object({
    plan: z.enum(["basic", "premium"]),
    displayName: z.string(),
    priceUsd: z.number(),
    billingInterval: z.string(),
    dailyPromptLimit: z.number(),
});

const publicPlansSchema = z.array(publicPlanSchema);

export function LandingPage({ slogans }: { slogans?: Record<string, SloganEntry> }) {
    // Server-rendered in the default language, then switched to the visitor's
    // stored choice once hydrated, so the page is real HTML for search engines.
    const language: LandingLanguage = useSyncExternalStore(
        subscribeToLandingLanguage,
        readStoredLandingLanguage,
        getServerLandingLanguage,
    );
    const setLanguage = storeLandingLanguage;

    const copy = TRANSLATIONS[language] ?? TRANSLATIONS.en;
    const sloganEntry = useMemo(() => {
        const key = language.toLowerCase();
        const fallback = slogans?.en;
        return slogans?.[key] ?? fallback;
    }, [language, slogans]);

    const plansQuery = useApiQuery({
        queryKey: ["public", "subscription", "plans"],
        request: {
            method: "GET",
            url: "/subscription/plans",
        },
        schema: publicPlansSchema,
        options: {
            retry: 1,
        },
    });

    const basicPlan = useMemo(
        () => plansQuery.data?.find((plan) => plan.plan === "basic") ?? { priceUsd: 0, dailyPromptLimit: 5 },
        [plansQuery.data],
    );
    const premiumPlan = useMemo(
        () => plansQuery.data?.find((plan) => plan.plan === "premium") ?? { priceUsd: 9.99, dailyPromptLimit: 100 },
        [plansQuery.data],
    );

    const formatUSD = (value: number) =>
        new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
            minimumFractionDigits: value === 0 ? 0 : 2,
        }).format(value);

    return (
        <div lang={language} className="gai-site flex flex-col">
            <IntroLoader />
            <SmoothScroll />
            <LandingBackground />
            <LandingNavbar copy={copy} language={language} onLanguageChange={setLanguage} />
            <main className="flex-1">
                <LandingHero copy={copy} sloganEntry={sloganEntry} />
                <LandingFeatureRealmSection copy={copy} />
                <LandingFeaturesSection copy={copy} />
                <LandingHowItWorksSection copy={copy} />
                <LandingValueSection copy={copy} />
                <LandingPricingSection copy={copy} basicPlan={basicPlan} premiumPlan={premiumPlan} formatUSD={formatUSD} />
                <LandingCtaSection copy={copy} />
            </main>
            <LandingFooter copy={copy} />
        </div>
    );
}

import { Check } from "lucide-react";
import type { LandingCopy } from "@/components/app/landing/content";
import type { PlanSummary } from "@/components/app/landing/types";
import { Reveal, SectionTitle } from "@/components/app/landing/primitives";
import { cn } from "@/lib/utils";

function PlanColumn({
  name,
  price,
  per,
  blurb,
  features,
  featured = false,
  delay,
}: {
  name: string;
  price: string;
  per: string;
  blurb: string;
  features: string[];
  featured?: boolean;
  delay: number;
}) {
  return (
    <Reveal
      motion="card"
      delay={delay}
      className={cn(
        "relative flex flex-col overflow-hidden rounded-[32px] p-8 sm:p-10",
        featured
          ? "bg-[radial-gradient(90%_60%_at_50%_0%,rgba(127,25,230,0.26),transparent_70%),rgba(255,255,255,0.035)] ring-1 ring-[rgba(199,146,255,0.28)] ring-inset"
          : "ring-1 ring-(--g-hairline) ring-inset",
      )}
    >
      <h3 className={cn("text-[17px] font-semibold tracking-[-0.01em]", featured ? "text-(--g-accent)" : "text-white")}>
        {name}
      </h3>
      <p className="mt-6 flex items-baseline gap-2">
        <span className="gai-tabular text-[clamp(2.75rem,5vw,3.75rem)] font-semibold leading-none tracking-[-0.04em] text-white">
          {price}
        </span>
        <span className="text-[13px] text-(--g-text-2)">{per}</span>
      </p>
      <p className="mt-5 max-w-[40ch] text-[16px] leading-[1.55] text-(--g-text-2)">{blurb}</p>
      <ul className="mt-8 space-y-3.5 border-t border-(--g-hairline) pt-8">
        {features.map((item) => (
          <li key={item} className="flex items-start gap-3 text-[15px] leading-[1.5] text-white/90">
            <Check
              className={cn("mt-0.5 h-4 w-4 shrink-0", featured ? "text-(--g-accent)" : "text-(--g-text-2)")}
              strokeWidth={2.5}
              aria-hidden="true"
            />
            {item}
          </li>
        ))}
      </ul>
    </Reveal>
  );
}

export function LandingPricingSection({
  copy,
  basicPlan,
  premiumPlan,
  formatUSD,
}: {
  copy: LandingCopy;
  basicPlan: PlanSummary;
  premiumPlan: PlanSummary;
  formatUSD: (value: number) => string;
}) {
  return (
    <section id="plans" className="scroll-mt-20 border-t border-(--g-hairline)">
      <div className="mx-auto w-full max-w-[1120px] px-5 py-24 sm:px-8 sm:py-32">
        <Reveal motion="title" className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionTitle className="max-w-[15ch]">{copy.plansHeading}</SectionTitle>
          <p className="max-w-[40ch] text-[16px] leading-[1.6] text-(--g-text-2)">{copy.plansSubheading}</p>
        </Reveal>

        <div className="mt-14 grid gap-4 lg:grid-cols-2">
          <PlanColumn
            name={copy.basicLabel}
            price={formatUSD(basicPlan.priceUsd)}
            per={copy.usdPerMonth}
            blurb={copy.basicBlurb}
            delay={0}
            features={[
              copy.basicCoreFeature,
              `${copy.dailyPromptLabel}: ${basicPlan.dailyPromptLimit}`,
              copy.standardResponseFeature,
              copy.platformFeature,
            ]}
          />
          <PlanColumn
            featured
            name={copy.premiumLabel}
            price={formatUSD(premiumPlan.priceUsd)}
            per={copy.usdPerMonth}
            blurb={copy.premiumBlurb}
            delay={80}
            features={[
              copy.premiumCoreFeature,
              `${copy.dailyPromptLabel}: ${premiumPlan.dailyPromptLimit}`,
              copy.premiumReasoningFeature,
              copy.premiumPriorityFeature,
              copy.premiumWorkflowFeature,
            ]}
          />
        </div>
      </div>
    </section>
  );
}

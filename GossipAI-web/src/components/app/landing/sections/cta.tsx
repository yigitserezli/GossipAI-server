import type { LandingCopy } from "@/components/app/landing/content";
import { Reveal, SectionTitle, StoreButtons } from "@/components/app/landing/primitives";

export function LandingCtaSection({ copy }: { copy: LandingCopy }) {
  return (
    <section className="relative isolate overflow-hidden border-t border-(--g-hairline)">
      <div aria-hidden="true" className="gai-cta-bloom" />
      <Reveal motion="title" className="mx-auto flex w-full max-w-[1120px] flex-col items-center px-5 py-28 text-center sm:px-8 sm:py-36">
        <SectionTitle className="max-w-[18ch] text-[clamp(2.25rem,5vw,4.25rem)] leading-[1.06]">{copy.ctaHeading}</SectionTitle>
        <p className="mt-6 max-w-[50ch] text-[18px] leading-[1.55] text-(--g-text-2)">{copy.ctaDescription}</p>
        <StoreButtons copy={copy} className="mt-10 justify-center" />
        <p className="mt-5 text-[13px] text-(--g-text-3)">{copy.ctaBullets.join(" · ")}</p>
      </Reveal>
    </section>
  );
}

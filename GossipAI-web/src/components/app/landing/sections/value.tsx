import { ArrowUpRight, Check } from "lucide-react";
import { STORE_LINKS } from "@/config/store-links";
import type { LandingCopy } from "@/components/app/landing/content";
import { Reveal, SectionTitle } from "@/components/app/landing/primitives";

export function LandingValueSection({ copy }: { copy: LandingCopy }) {
  return (
    <section className="border-t border-(--g-hairline)">
      <div className="mx-auto w-full max-w-[1120px] px-5 py-24 sm:px-8 sm:py-32">
        <Reveal motion="title" className="mx-auto max-w-[760px] text-center">
          <SectionTitle className="text-[clamp(2.25rem,5vw,4.25rem)] leading-[1.06]">{copy.valueHeading}</SectionTitle>
          <p className="mx-auto mt-6 max-w-[46ch] text-[18px] leading-[1.55] text-(--g-text-2)">{copy.valueDescription}</p>
        </Reveal>

        <ul className="mx-auto mt-16 grid max-w-[880px] gap-x-12 gap-y-6 sm:grid-cols-2">
          {copy.valueBullets.map((item, index) => (
            <Reveal as="li" key={item} delay={index * 50} className="flex items-start gap-3.5">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[rgba(127,25,230,0.22)] text-(--g-accent)">
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
              </span>
              <span className="text-[16px] leading-[1.55] text-white/90">{item}</span>
            </Reveal>
          ))}
        </ul>

        <Reveal className="mx-auto mt-20 flex max-w-[880px] flex-col gap-6 border-t border-(--g-hairline) pt-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-[clamp(1.5rem,2.6vw,2rem)] font-semibold leading-[1.15] tracking-[-0.03em] text-white">
              {copy.missionHeading}
            </h3>
            <p className="mt-3 max-w-[48ch] text-[16px] leading-[1.6] text-(--g-text-2)">{copy.missionDescription}</p>
          </div>
          <a
            href={STORE_LINKS.appStore}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex shrink-0 items-center gap-1.5 text-[15px] font-semibold text-(--g-accent) transition-colors hover:text-white"
          >
            {copy.missionCta}
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </a>
        </Reveal>
      </div>
    </section>
  );
}

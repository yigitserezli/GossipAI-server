import type { LandingCopy } from "@/components/app/landing/content";
import type { SloganEntry } from "@/components/app/landing/types";
import { ChatPreview, StoreButtons, enterStyle } from "@/components/app/landing/primitives";

export function LandingHero({
  copy,
  sloganEntry,
}: {
  copy: LandingCopy;
  sloganEntry?: SloganEntry;
}) {
  return (
    <section className="mx-auto grid w-full max-w-[1120px] items-center gap-16 px-5 pb-24 pt-14 sm:px-8 sm:pt-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12 lg:pb-32 lg:pt-24">
      <div className="text-center lg:text-left">
        <h1
          className="gai-enter mx-auto max-w-[14ch] text-[clamp(2.75rem,6.4vw,5.5rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-balance text-white lg:mx-0"
          style={enterStyle(0)}
        >
          {sloganEntry?.logo ?? `${copy.heroLead} ${copy.heroHighlight}`}
        </h1>
        <p
          className="gai-enter mx-auto mt-6 max-w-[38ch] text-[18px] leading-[1.55] text-(--g-text-2) text-pretty lg:mx-0"
          style={enterStyle(80)}
        >
          {sloganEntry?.subtitle ?? copy.heroDescription}
        </p>
        <div className="gai-enter mt-10" style={enterStyle(160)}>
          <StoreButtons copy={copy} className="justify-center lg:justify-start" />
          <p className="mt-5 text-[13px] text-(--g-text-3)">{copy.ctaBullets.join(" · ")}</p>
        </div>
      </div>

      <div className="gai-enter" style={enterStyle(240)}>
        <ChatPreview copy={copy} />
      </div>
    </section>
  );
}

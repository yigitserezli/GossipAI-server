import type { CSSProperties, ReactNode } from "react";
import { History, ScanSearch } from "lucide-react";
import type { LandingCopy } from "@/components/app/landing/content";
import type { SloganEntry } from "@/components/app/landing/types";
import { HeroPhone } from "@/components/app/landing/hero-phone";
import { StoreButtons, enterStyle } from "@/components/app/landing/primitives";

/**
 * Splits a line into words that each come up out of a soft blur, one after
 * another, so the headline reads itself in. Spaces stay real text, so the
 * heading is announced and copied as one sentence.
 */
function Words({ text, start, step = 55, className }: { text: string; start: number; step?: number; className?: string }) {
  return text
    .split(" ")
    .filter(Boolean)
    .map((word, index, words) => (
      <span key={`${word}-${index}`} className={className}>
        <span className="gai-word" style={enterStyle(start + index * step)}>
          {word}
        </span>
        {index < words.length - 1 ? " " : null}
      </span>
    ));
}

function FloatingNote({
  icon,
  label,
  className,
  delay,
  drift,
}: {
  icon: ReactNode;
  label: string;
  className: string;
  delay: number;
  drift: string;
}) {
  return (
    <div aria-hidden="true" className={`gai-note absolute hidden lg:block ${className}`} style={{ "--gai-drift": drift } as CSSProperties}>
      <div className="gai-enter-pop" style={enterStyle(delay)}>
        <div className="gai-float flex items-center gap-2.5 rounded-2xl bg-[#15121a] py-2.5 pl-2.5 pr-4 text-[14px] font-semibold tracking-[-0.01em] text-white shadow-[0_18px_40px_-16px_rgba(0,0,0,0.9)] ring-1 ring-white/10">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-[rgba(127,25,230,0.24)] text-(--g-accent)">{icon}</span>
          {label}
        </div>
      </div>
    </div>
  );
}

export function LandingHero({
  copy,
  sloganEntry,
}: {
  copy: LandingCopy;
  sloganEntry?: SloganEntry;
}) {
  const slogan = sloganEntry?.logo?.trim();
  const lead = slogan ?? copy.heroLead;
  const highlight = slogan ? null : copy.heroHighlight;
  const leadWords = lead.split(" ").filter(Boolean).length;

  return (
    <section className="gai-hero relative mx-auto grid w-full max-w-[1180px] items-center gap-20 px-5 pb-28 pt-12 sm:px-8 sm:pt-20 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-24 lg:pt-10">
      <div className="gai-hero-copy text-center lg:text-left">
        <h1 className="mx-auto max-w-[13ch] text-[clamp(3rem,7.2vw,6rem)] font-semibold leading-[0.98] tracking-[-0.045em] text-balance text-white lg:mx-0">
          <Words text={lead} start={60} />
          {highlight ? (
            <>
              {" "}
              <Words text={highlight} start={60 + leadWords * 55 + 90} className="text-(--g-accent)" />
            </>
          ) : null}
        </h1>
        <p
          className="gai-enter mx-auto mt-7 max-w-[36ch] text-[clamp(1.0625rem,1.5vw,1.25rem)] leading-[1.55] text-(--g-text-2) text-pretty lg:mx-0"
          style={enterStyle(520)}
        >
          {sloganEntry?.subtitle ?? copy.heroDescription}
        </p>
        <div className="gai-enter mt-10" style={enterStyle(640)}>
          <StoreButtons copy={copy} className="justify-center lg:justify-start" />
          <p className="mt-5 text-[13px] text-(--g-text-3)">{copy.ctaBullets.join(" · ")}</p>
        </div>
      </div>

      <div className="gai-hero-stage relative mx-auto w-full max-w-[460px]">
        <div aria-hidden="true" className="gai-hero-halo" />
        <div className="gai-enter-phone" style={enterStyle(260)}>
          <HeroPhone copy={copy} />
        </div>
        <FloatingNote
          icon={<ScanSearch className="h-4 w-4" />}
          label={copy.featureCards[1]?.title ?? ""}
          className="right-[calc(50%+148px)] top-[44%]"
          delay={1250}
          drift="-150px"
        />
        <FloatingNote
          icon={<History className="h-4 w-4" />}
          label={copy.featureCards[3]?.title ?? ""}
          className="left-[calc(50%+150px)] top-[17%]"
          delay={1450}
          drift="-60px"
        />
      </div>
    </section>
  );
}

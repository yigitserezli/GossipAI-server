import type { LandingCopy } from "@/components/app/landing/content";
import { Reveal, SectionTitle } from "@/components/app/landing/primitives";

export function LandingHowItWorksSection({ copy }: { copy: LandingCopy }) {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-t border-(--g-hairline)">
      <div className="mx-auto w-full max-w-[1120px] px-5 py-24 sm:px-8 sm:py-32">
        <Reveal motion="title">
          <SectionTitle className="max-w-[16ch]">{copy.howHeading}</SectionTitle>
        </Reveal>

        <ol className="mt-14 grid gap-4 lg:grid-cols-3">
          {copy.howSteps.map(({ title, desc }, index) => (
            <Reveal
              as="li"
              motion="card"
              key={title}
              delay={index * 80}
              className="flex flex-col rounded-[28px] bg-(--g-fill) p-8 ring-1 ring-(--g-hairline) ring-inset"
            >
              <span className="gai-tabular grid h-8 w-8 place-items-center rounded-full bg-white/[0.06] text-[13px] font-semibold text-(--g-accent)">
                {index + 1}
              </span>
              <h3 className="mt-10 text-[21px] font-semibold leading-[1.2] tracking-[-0.025em] text-white">{title}</h3>
              <p className="mt-2 text-[16px] leading-[1.55] text-(--g-text-2)">{desc}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

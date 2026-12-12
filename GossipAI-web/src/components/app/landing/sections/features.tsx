import { BriefcaseBusiness, HeartHandshake } from "lucide-react";
import type { LandingCopy } from "@/components/app/landing/content";
import { Reveal, SectionTitle } from "@/components/app/landing/primitives";

export function LandingFeaturesSection({ copy }: { copy: LandingCopy }) {
  const realms = [
    {
      icon: <HeartHandshake className="h-5 w-5" aria-hidden="true" />,
      title: copy.featuresRealmPersonalTitle,
      description: copy.featuresRealmPersonalDescription,
    },
    {
      icon: <BriefcaseBusiness className="h-5 w-5" aria-hidden="true" />,
      title: copy.featuresRealmProfessionalTitle,
      description: copy.featuresRealmProfessionalDescription,
    },
  ];

  return (
    <section id="features" className="scroll-mt-20 border-t border-(--g-hairline)">
      <div className="mx-auto grid w-full max-w-[1120px] gap-14 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <Reveal motion="title" className="lg:sticky lg:top-28 lg:self-start">
          <SectionTitle className="max-w-[14ch]">
            {copy.featuresRealmHeadingLine1} {copy.featuresRealmHeadingLine2}{" "}
            <span className="text-(--g-accent)">{copy.featuresRealmHeadingLine3}</span>
          </SectionTitle>
          <p className="mt-6 max-w-[42ch] text-[17px] leading-[1.6] text-(--g-text-2)">{copy.featuresRealmDescription}</p>
        </Reveal>

        <div className="space-y-4">
          {realms.map((realm, index) => (
            <Reveal
              as="article"
              motion="card"
              key={realm.title}
              delay={index * 80}
              className="rounded-[28px] bg-(--g-fill) p-8 ring-1 ring-(--g-hairline) ring-inset sm:p-10"
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-white/[0.06] text-(--g-accent)">
                {realm.icon}
              </span>
              <h3 className="mt-8 text-[clamp(1.5rem,2.4vw,1.875rem)] font-semibold leading-[1.15] tracking-[-0.03em] text-white">
                {realm.title}
              </h3>
              <p className="mt-3 max-w-[52ch] text-[16px] leading-[1.6] text-(--g-text-2)">{realm.description}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

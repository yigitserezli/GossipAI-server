import type { ReactNode } from "react";
import { History, MessageSquareText, ScanSearch, UsersRound } from "lucide-react";
import type { LandingCopy } from "@/components/app/landing/content";
import { Reveal, SectionTitle } from "@/components/app/landing/primitives";

const ICONS: ReactNode[] = [
  <UsersRound key="personas" className="h-5 w-5" aria-hidden="true" />,
  <ScanSearch key="analysis" className="h-5 w-5" aria-hidden="true" />,
  <MessageSquareText key="whatsapp" className="h-5 w-5" aria-hidden="true" />,
  <History key="memory" className="h-5 w-5" aria-hidden="true" />,
];

export function LandingFeatureRealmSection({ copy }: { copy: LandingCopy }) {
  return (
    <section className="mx-auto w-full max-w-[1120px] px-5 py-24 sm:px-8 sm:py-32">
      <Reveal motion="title">
        <SectionTitle className="max-w-[18ch]">{copy.featureHeading}</SectionTitle>
      </Reveal>
      <ul className="mt-14 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-4">
        {copy.featureCards.map(({ title, desc }, index) => (
          <Reveal as="li" key={title} delay={index * 60} className="border-t border-(--g-hairline) pb-10 pt-6">
            <span className="text-(--g-accent)">{ICONS[index]}</span>
            <h3 className="mt-5 text-[19px] font-semibold tracking-[-0.02em] text-white">{title}</h3>
            <p className="mt-2 text-[16px] leading-[1.55] text-(--g-text-2)">{desc}</p>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

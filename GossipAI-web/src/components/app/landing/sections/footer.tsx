import Image from "next/image";
import Link from "next/link";
import { STORE_LINKS, isStoreLinkLive } from "@/config/store-links";
import type { LandingCopy } from "@/components/app/landing/content";

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[13px] text-(--g-text-3)">{title}</p>
      <ul className="mt-4 space-y-2.5 text-[14px]">{children}</ul>
    </div>
  );
}

const linkClass = "text-(--g-text-2) transition-colors hover:text-white";

export function LandingFooter({ copy, sectionHrefPrefix = "" }: { copy: LandingCopy; sectionHrefPrefix?: string }) {
  return (
    <footer id="footer" className="border-t border-(--g-hairline)">
      <div className="mx-auto grid w-full max-w-[1120px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-lg">
            <Image
              src="/AppIcons/Assets.xcassets/AppIcon.appiconset/60.png"
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 rounded-[8px]"
            />
            <span className="whitespace-nowrap text-[15px] font-semibold tracking-[-0.02em] text-white">Gossip AI</span>
          </Link>
          <p className="mt-4 max-w-[30ch] text-[14px] leading-[1.6] text-(--g-text-2)">{copy.missionDescription}</p>
        </div>

        <FooterColumn title="Product">
          <li><a href={`${sectionHrefPrefix}#features`} className={linkClass}>{copy.features}</a></li>
          <li><a href={`${sectionHrefPrefix}#how-it-works`} className={linkClass}>{copy.howItWorks}</a></li>
          <li><a href={`${sectionHrefPrefix}#plans`} className={linkClass}>{copy.plans}</a></li>
          <li><Link href="/support" className={linkClass}>{copy.support}</Link></li>
        </FooterColumn>

        <FooterColumn title="Platform">
          <li>
            <a href={STORE_LINKS.appStore} target="_blank" rel="noopener noreferrer" className={linkClass}>
              iOS App
            </a>
          </li>
          {isStoreLinkLive(STORE_LINKS.playStore) ? (
            <li>
              <a href={STORE_LINKS.playStore} target="_blank" rel="noopener noreferrer" className={linkClass}>
                Android App
              </a>
            </li>
          ) : null}
        </FooterColumn>

        <FooterColumn title="Legal">
          <li><Link href="/privacy" className={linkClass}>{copy.footerPrivacy}</Link></li>
          <li><Link href="/terms" className={linkClass}>{copy.footerTerms}</Link></li>
          <li><Link href="/cookies" className={linkClass}>{copy.footerCookies}</Link></li>
          <li><Link href="/refund" className={linkClass}>{copy.footerRefund}</Link></li>
          <li><Link href="/data-deletion" className={linkClass}>Data deletion</Link></li>
        </FooterColumn>
      </div>
      <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center gap-x-8 gap-y-4 border-t border-(--g-hairline) px-5 py-6 text-[13px] text-(--g-text-3) sm:px-8">
        <p>
          © {new Date().getFullYear()} Gossip AI. {copy.footerRights}
        </p>
        <a
          href="https://otters.studio"
          target="_blank"
          rel="noopener noreferrer"
          className="gai-footer-maker inline-flex items-center gap-2.5 rounded-md"
        >
          <span>Made by</span>
          <Image
            src="/brand/otters-logo-light.svg"
            alt="Otters Studio"
            width={340}
            height={107}
            unoptimized
            className="h-6 w-auto"
          />
        </a>
      </div>
    </footer>
  );
}

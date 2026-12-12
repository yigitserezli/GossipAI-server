"use client";

import { SmoothScroll } from "@/components/app/landing/smooth-scroll";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { LandingBackground } from "@/components/app/landing/sections";
import { cn } from "@/lib/utils";

type LegalShellProps = {
  title: string;
  subtitle: string;
  active: "terms" | "privacy" | "cookies" | "refund" | "data-deletion";
  children: React.ReactNode;
  navExtra?: React.ReactNode;
  backToHome?: string;
  footerRights?: string;
  footerPrivacy?: string;
  footerTerms?: string;
  footerCookies?: string;
  footerRefund?: string;
  language?: string;
};

export function LegalShell({
  title,
  subtitle,
  active,
  children,
  navExtra,
  backToHome = "Back to home",
  footerRights = "All rights reserved.",
  footerPrivacy = "Privacy Policy",
  footerTerms = "Terms of Service",
  footerCookies = "Cookie Policy",
  footerRefund = "Refund Policy",
  language,
}: LegalShellProps) {
  const footerLinks = [
    { href: "/privacy", key: "privacy", label: footerPrivacy },
    { href: "/terms", key: "terms", label: footerTerms },
    { href: "/cookies", key: "cookies", label: footerCookies },
    { href: "/refund", key: "refund", label: footerRefund },
  ] as const;

  return (
    <div lang={language} className="gai-site flex flex-col">
      <SmoothScroll />
      <LandingBackground />

      <header className="sticky top-0 z-40 bg-[rgba(10,10,10,0.72)] shadow-[inset_0_-1px_0_var(--g-hairline)] backdrop-blur-xl backdrop-saturate-150">
        <nav className="mx-auto flex h-16 w-full max-w-[760px] items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5 rounded-lg">
            <Image
              src="/AppIcons/Assets.xcassets/AppIcon.appiconset/60.png"
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 rounded-[8px]"
              priority
            />
            <span className="whitespace-nowrap text-[15px] font-semibold tracking-[-0.02em] text-white">Gossip AI</span>
          </Link>
          <div className="flex items-center gap-3">
            {navExtra}
            <Link
              href="/"
              className="hidden items-center gap-1.5 text-[14px] text-(--g-text-2) transition-colors hover:text-white sm:inline-flex"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {backToHome}
            </Link>
          </div>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-[760px] flex-1 px-5 pb-24 pt-16 sm:px-8 sm:pt-20">
        <header className="gai-enter mb-14">
          <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.04em] text-balance text-white">
            {title}
          </h1>
          <p className="mt-4 text-[13px] text-(--g-text-2)">{subtitle}</p>
        </header>

        <div className="space-y-12">{children}</div>
      </main>

      <footer className="border-t border-(--g-hairline)">
        <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p className="text-[13px] text-(--g-text-3)">
            © {new Date().getFullYear()} Gossip AI. {footerRights}
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
            {footerLinks.map((link) => (
              <Link
                key={link.key}
                href={link.href}
                aria-current={active === link.key ? "page" : undefined}
                className={cn(
                  "transition-colors",
                  active === link.key ? "text-white" : "text-(--g-text-2) hover:text-white",
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-(--g-hairline) pt-8">
      <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-white">{title}</h2>
      <div className="mt-4 space-y-4 text-[16px] leading-[1.7] text-(--g-text-2) [&_strong]:font-semibold [&_strong]:text-white [&_ul]:space-y-2">
        {children}
      </div>
    </section>
  );
}

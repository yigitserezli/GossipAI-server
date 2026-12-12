"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeftIcon, Loader2Icon } from "lucide-react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { toast } from "sonner";
import { RulesDashboard } from "@/components/app/rules-dashboard";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import {
  clearAdminAttemptState,
  getAdminLockRemainingMs,
  isAdminEmailAllowed,
  isAdminUnlockedInSession,
  lockAdminInSession,
  normalizeAdminPasscode,
  registerAdminFailedAttempt,
  unlockAdminInSession,
  verifyAdminPasscodeOnServer,
} from "@/lib/security/admin-gate";
import { showApiErrorToast } from "@/lib/toast/notify";
import { useAuthStore } from "@/stores/auth-store";

/** Puts the admin theme on <html> so portalled sheets, dialogs and toasts share it. */
function useAdminTheme() {
  useEffect(() => {
    const root = document.documentElement;
    const hadDark = root.classList.contains("dark");
    root.classList.add("admin-theme", "dark");
    return () => {
      root.classList.remove("admin-theme");
      if (!hadDark) root.classList.remove("dark");
    };
  }, []);
}

export function AdminGate() {
  useAdminTheme();
  const userEmail = useAuthStore((state) => state.user?.email ?? null);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [hasCheckedSession, setHasCheckedSession] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setIsUnlocked(isAdminUnlockedInSession());
    setHasCheckedSession(true);
  }, []);

  const fail = (message: string) => {
    setErrorMessage(message);
    setShakeKey((key) => key + 1);
    setPasscode("");
  };

  const onUnlock = async (value = passcode) => {
    const lockRemainingMs = getAdminLockRemainingMs();
    if (lockRemainingMs > 0) {
      fail(`Çok fazla hatalı deneme. ${Math.ceil(lockRemainingMs / 1000)} sn sonra tekrar dene.`);
      return;
    }

    if (!isAdminEmailAllowed(userEmail)) {
      fail("Bu hesap admin paneli için yetkili değil.");
      return;
    }

    if (value.length !== 6) {
      fail("6 haneli PIN gir.");
      return;
    }

    setIsVerifying(true);
    setErrorMessage(null);

    try {
      const isValid = await verifyAdminPasscodeOnServer(value);

      if (!isValid) {
        const failed = registerAdminFailedAttempt();
        fail(
          failed.locked
            ? "3 hatalı deneme. Panel 5 dakika kilitlendi."
            : `PIN hatalı. Kalan deneme: ${failed.remainingAttempts}`
        );
        return;
      }

      clearAdminAttemptState();
      unlockAdminInSession(value);
      setIsUnlocked(true);
      setPasscode("");
      toast.success("Panel açıldı.");
    } catch (error) {
      setShakeKey((key) => key + 1);
      showApiErrorToast(error, "PIN doğrulanamadı");
    } finally {
      setIsVerifying(false);
    }
  };

  const onLock = () => {
    lockAdminInSession();
    setIsUnlocked(false);
    toast.success("Panel kilitlendi.");
  };

  if (!hasCheckedSession) {
    return <div className="min-h-dvh bg-[var(--admin-ground)]" />;
  }

  if (isUnlocked) {
    return <RulesDashboard onLock={onLock} />;
  }

  return (
    <div className="admin-light relative flex min-h-dvh items-center justify-center px-6 text-foreground">
      <div className="admin-enter flex w-full max-w-[380px] flex-col items-center text-center">
        <Image
          src="/AppIcons/Assets.xcassets/AppIcon.appiconset/180.png"
          alt=""
          width={56}
          height={56}
          priority
          className="rounded-[15px] shadow-[0_12px_40px_rgba(169,80,249,0.28)]"
        />
        <h1 className="mt-7 text-[28px] leading-tight font-semibold tracking-[-0.025em]">Yönetim paneli</h1>
        <p className="mt-2 text-[15px] text-muted-foreground">Devam etmek için 6 haneli PIN&apos;ini gir.</p>

        <div key={shakeKey} className={shakeKey > 0 ? "admin-shake mt-9" : "mt-9"}>
          <InputOTP
            maxLength={6}
            value={passcode}
            onChange={(value) => {
              setErrorMessage(null);
              setPasscode(normalizeAdminPasscode(value));
            }}
            pattern={REGEXP_ONLY_DIGITS}
            onComplete={(value) => void onUnlock(normalizeAdminPasscode(value))}
            disabled={isVerifying}
            autoFocus
            containerClassName="justify-center"
          >
            <InputOTPGroup className="gap-1.5 rounded-none min-[375px]:gap-2 min-[414px]:gap-2.5">
              {Array.from({ length: 6 }).map((_, index) => (
                <InputOTPSlot
                  key={index}
                  index={index}
                  className="size-10 rounded-[12px] min-[375px]:size-[46px] min-[414px]:size-[52px] min-[414px]:rounded-[14px] border border-[var(--admin-hairline)] bg-white/[0.03] text-[18px] font-semibold transition-[border-color,box-shadow] duration-200 first:rounded-[12px] first:border-l min-[414px]:text-[20px] min-[414px]:first:rounded-[14px] data-[active=true]:border-[#a950f9] data-[active=true]:ring-[3px] data-[active=true]:ring-[rgba(169,80,249,0.22)] last:rounded-[12px] min-[414px]:last:rounded-[14px]"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>

        <p aria-live="polite" className="mt-4 min-h-5 text-[13px] text-[var(--admin-danger)]">
          {errorMessage}
        </p>

        <Button
          className="mt-4 h-12 w-full rounded-full text-[15px] font-semibold"
          onClick={() => void onUnlock()}
          disabled={isVerifying || passcode.length !== 6}
        >
          {isVerifying ? <Loader2Icon className="size-4 animate-spin" /> : null}
          {isVerifying ? "Doğrulanıyor" : "Paneli aç"}
        </Button>
        <Button variant="ghost" className="mt-2 rounded-full text-muted-foreground" asChild>
          <Link href="/">
            <ArrowLeftIcon className="size-4" />
            Siteye dön
          </Link>
        </Button>
      </div>
    </div>
  );
}

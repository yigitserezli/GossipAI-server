"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, ChevronLeft, Pause, Play, Plus, Sparkles } from "lucide-react";
import type { LandingCopy } from "@/components/app/landing/content";
import { cn } from "@/lib/utils";

/** How long one typed character takes, per kind of field. */
const CHAR_MS = { name: 110, field: 30, composer: 34 };

type Timeline = ReturnType<typeof buildTimeline>;

/**
 * The scene's beats, in milliseconds from the start of a loop. Typing beats
 * take as long as their text, so every language plays at the same pace.
 */
function buildTimeline(copy: LandingCopy) {
  const { demo, phone } = copy;
  let clock = 0;
  const after = (ms: number) => (clock += ms);
  const length = (text: string) => Array.from(text).length;

  const avatar = after(900);
  const nameStart = after(450);
  after(length(demo.name) * CHAR_MS.name);
  const chip = after(550);
  const next1 = after(800);
  const act2 = after(260);
  const situationStart = after(500);
  after(length(phone.situation) * CHAR_MS.field);
  const styleStart = after(380);
  after(length(phone.style) * CHAR_MS.field);
  const next2 = after(700);
  const act3 = after(260);
  const checks = [after(500), after(550), after(550)] as const;
  const act4 = after(850);
  const composerStart = after(650);
  after(length(demo.user) * CHAR_MS.composer);
  const sent = after(380);
  const typing = after(420);
  const read = after(1350);
  const draft = after(520);
  const afterNote = after(520);
  const end = after(4600);

  return { avatar, nameStart, chip, next1, act2, situationStart, styleStart, next2, act3, checks, act4, composerStart, sent, typing, read, draft, afterNote, end };
}

/** The part of a text typed so far. */
function typed(text: string, start: number, perChar: number, elapsed: number) {
  const chars = Array.from(text);
  const count = Math.max(0, Math.min(chars.length, Math.floor((elapsed - start) / perChar)));
  return chars.slice(0, count).join("");
}

/** Blank space the screen fades through when the scene starts over. */
const FADE_MS = 420;

/**
 * Runs the scene's clock while the phone is on screen and the tab is visible.
 * It starts at the finished chat, which is what the server renders and what
 * visitors who prefer reduced motion keep seeing.
 */
function useSceneClock(timeline: Timeline) {
  const finalFrame = timeline.afterNote + 900;
  const [elapsed, setElapsed] = useState(finalFrame);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(false);
  const controlRef = useRef<() => void>(() => {});

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let started = false;
    let visible = false;
    let last = 0;
    let painted = 0;
    let value = 0;

    const tick = (now: number) => {
      if (!started) {
        started = true;
        setRunning(true);
      }
      if (last) value = (value + Math.min(now - last, 64)) % timeline.end;
      last = now;
      if (now - painted > 33) {
        painted = now;
        setElapsed(value);
      }
      frame = requestAnimationFrame(tick);
    };

    const update = () => {
      const shouldRun = visible && !document.hidden && !pausedRef.current;
      if (shouldRun && !frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      } else if (!shouldRun && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };
    controlRef.current = update;

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        update();
      },
      { threshold: 0.2 },
    );
    observer.observe(element);
    document.addEventListener("visibilitychange", update);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      cancelAnimationFrame(frame);
    };
  }, [timeline.end]);

  const togglePaused = () => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
    controlRef.current();
  };

  return { ref, elapsed, running, paused, togglePaused };
}

type ScreenState = "before" | "active" | "after";

function Screen({ state, instant, children }: { state: ScreenState; instant: boolean; children: ReactNode }) {
  return (
    <div className="gai-ph-screen" data-state={state} data-instant={instant || undefined}>
      {children}
    </div>
  );
}

function Caret({ on }: { on: boolean }) {
  return on ? <span className="gai-ph-caret" /> : null;
}

function Progress({ step }: { step: 1 | 2 }) {
  return (
    <div className="mt-3 flex gap-1.5 px-5">
      {[1, 2, 3].map((index) => (
        <span
          key={index}
          className={cn("h-[3px] flex-1 rounded-full transition-colors duration-500", index <= step ? "bg-(--g-brand)" : "bg-white/10")}
        />
      ))}
    </div>
  );
}

function NavBar({ title }: { title: string }) {
  return (
    <div className="relative flex h-10 items-center justify-center px-4">
      <ChevronLeft className="absolute left-3 h-5 w-5 text-white/80" />
      <span className="text-[14px] font-semibold tracking-[-0.01em] text-white">{title}</span>
    </div>
  );
}

function ContinueButton({ label, pressed }: { label: string; pressed: boolean }) {
  return (
    <div className="absolute inset-x-5 bottom-9">
      <div
        className={cn(
          "grid h-12 place-items-center rounded-full bg-(--g-brand) text-[15px] font-semibold text-white transition-transform duration-150",
          pressed && "scale-[0.96] bg-(--g-brand-hover)",
        )}
      >
        {label}
      </div>
    </div>
  );
}

function Field({ label, value, typing, tall }: { label: string; value: string; typing: boolean; tall?: boolean }) {
  return (
    <div>
      <span className="text-[12px] font-medium text-(--g-text-2)">{label}</span>
      <div
        className={cn(
          "mt-1.5 rounded-2xl bg-white/[0.05] px-3.5 text-[14px] leading-[1.4] text-white ring-1 ring-inset transition-shadow duration-300",
          tall ? "min-h-[66px] py-2.5" : "flex h-11 items-center",
          typing ? "ring-(--g-brand)" : "ring-(--g-hairline)",
        )}
      >
        <span>
          {value}
          <Caret on={typing} />
        </span>
      </div>
    </div>
  );
}

function StatusBar() {
  return (
    <div className="absolute inset-x-0 top-0 z-20 flex h-[46px] items-center justify-between pl-8 pr-6 pt-1 text-white">
      <span className="gai-tabular text-[14px] font-semibold tracking-[-0.01em]">9:41</span>
      <span className="flex items-center gap-[5px]">
        <svg viewBox="0 0 18 12" className="h-[11px] w-[17px] fill-current">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg viewBox="0 0 16 12" className="h-[11px] w-[15px] fill-current">
          <path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.4 10.4 0 0 0 8 .4 10.4 10.4 0 0 0 .8 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4Zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.3-1.3A6.6 6.6 0 0 0 8 4a6.6 6.6 0 0 0-4.7 1.8l1.3 1.3A4.8 4.8 0 0 1 8 5.8Zm0 3.5c.4 0 .8.2 1.1.4L8 11.6 6.9 9.7c.3-.2.7-.4 1.1-.4Z" />
        </svg>
        <svg viewBox="0 0 27 13" className="h-[12px] w-[25px]">
          <rect x="0.5" y="0.5" width="22" height="12" rx="3.6" fill="none" stroke="currentColor" strokeOpacity="0.4" />
          <rect x="2" y="2" width="16" height="9" rx="2.2" fill="currentColor" />
          <path d="M24 4.5v4c.8-.3 1.4-1.1 1.4-2s-.6-1.7-1.4-2Z" fill="currentColor" fillOpacity="0.45" />
        </svg>
      </span>
    </div>
  );
}

/**
 * A lifelike iPhone in the hero. On its screen someone sets up a persona
 * (name, relationship, where things stand), Gossip AI gets to know them, and
 * the chat starts: the question is typed and sent, Gossip AI types, then the
 * honest read and a message to send arrive. The scene loops while it is on
 * screen; it can be paused, and with reduced motion it rests on the chat.
 */
export function HeroPhone({ copy }: { copy: LandingCopy }) {
  const { demo, phone } = copy;
  const timeline = useMemo(() => buildTimeline(copy), [copy]);
  const { ref, elapsed, running, paused, togglePaused } = useSceneClock(timeline);
  const t = timeline;
  const at = (moment: number) => elapsed >= moment;

  const act = elapsed < t.act2 ? 0 : elapsed < t.act3 ? 1 : elapsed < t.act4 ? 2 : 3;
  const stateOf = (index: number): ScreenState => (index === act ? "active" : index < act ? "after" : "before");
  // While the screen is blank between loops, screens jump back without sliding.
  const blank = running && (elapsed > t.end - FADE_MS || elapsed < 160);

  const name = typed(demo.name, t.nameStart, CHAR_MS.name, elapsed);
  const situation = typed(phone.situation, t.situationStart, CHAR_MS.field, elapsed);
  const style = typed(phone.style, t.styleStart, CHAR_MS.field, elapsed);
  const composer = at(t.sent) ? "" : typed(demo.user, t.composerStart, CHAR_MS.composer, elapsed);
  const typingName = at(t.nameStart) && name.length < demo.name.length;
  const typingSituation = at(t.situationStart) && situation.length < phone.situation.length;
  const typingStyle = at(t.styleStart) && style.length < phone.style.length;
  const pressed = (moment: number) => elapsed >= moment - 200 && elapsed < moment + 40;
  const avatarSrc = `/landing/${phone.avatar}.webp`;
  const preparing = phone.preparing.replace("{name}", demo.name);
  const relationship = phone.relationships[0];

  return (
    <figure aria-label={demo.caption} className="relative mx-auto w-fit">
      <figcaption className="sr-only">
        {demo.user} {demo.read} “{demo.draft}” {demo.after}
      </figcaption>

      <div ref={ref} aria-hidden="true" className="gai-iphone">
        <span className="gai-iphone-btn left-[-3px] top-[112px] h-[30px]" />
        <span className="gai-iphone-btn left-[-3px] top-[166px] h-[54px]" />
        <span className="gai-iphone-btn left-[-3px] top-[232px] h-[54px]" />
        <span className="gai-iphone-btn right-[-3px] top-[190px] h-[84px]" />
        <span className="gai-iphone-btn right-[-3px] top-[372px] h-[44px] opacity-70" />

        <div className="gai-iphone-bezel">
          <div className="gai-iphone-screen">
            <span className="gai-iphone-island" />
            <StatusBar />

            <div className={cn("gai-ph-stage", blank && "opacity-0")}>
              {/* 1 · Create a persona */}
              <Screen state={stateOf(0)} instant={blank}>
                <div className="pt-[50px]">
                  <NavBar title={phone.newPersona} />
                  <Progress step={1} />
                  <h3 className="px-5 pt-6 text-[25px] font-semibold leading-[1.1] tracking-[-0.035em] text-white">{phone.createTitle}</h3>
                  <div className="flex justify-center pt-6">
                    <span className={cn("gai-ph-avatar relative grid h-[84px] w-[84px] place-items-center rounded-full", at(t.avatar) && "is-set")}>
                      <span className="absolute inset-0 grid place-items-center rounded-full border border-dashed border-white/20 bg-white/[0.04] text-(--g-text-2)">
                        <Plus className="h-6 w-6" />
                      </span>
                      <Image src={avatarSrc} alt="" width={84} height={84} className="gai-ph-avatar-img absolute inset-0 rounded-full" />
                      {pressed(t.avatar) ? <span className="gai-ph-tap" /> : null}
                    </span>
                  </div>
                  <div className="space-y-4 px-5 pt-6">
                    <Field label={phone.nameLabel} value={name} typing={typingName} />
                    <div>
                      <span className="text-[12px] font-medium text-(--g-text-2)">{phone.relationshipLabel}</span>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {phone.relationships.map((option, index) => {
                          const selected = index === 0 && at(t.chip);
                          return (
                            <span
                              key={option}
                              className={cn(
                                "rounded-full px-3 py-1.5 text-[13px] font-medium ring-1 ring-inset transition-[background-color,color,transform] duration-300",
                                selected ? "bg-(--g-brand) text-white ring-transparent" : "bg-white/[0.04] text-white/75 ring-(--g-hairline)",
                                index === 0 && pressed(t.chip) && "scale-95",
                              )}
                            >
                              {option}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
                <ContinueButton label={phone.continue} pressed={pressed(t.next1)} />
              </Screen>

              {/* 2 · Where things stand */}
              <Screen state={stateOf(1)} instant={blank}>
                <div className="pt-[50px]">
                  <NavBar title={phone.newPersona} />
                  <Progress step={2} />
                  <h3 className="px-5 pt-6 text-[25px] font-semibold leading-[1.1] tracking-[-0.035em] text-balance text-white">
                    {phone.situationTitle}
                  </h3>
                  <div className="space-y-4 px-5 pt-6">
                    <Field label={phone.situationLabel} value={situation} typing={typingSituation} tall />
                    <Field label={phone.styleLabel} value={style} typing={typingStyle} tall />
                  </div>
                </div>
                <ContinueButton label={phone.continue} pressed={pressed(t.next2)} />
              </Screen>

              {/* 3 · Gossip AI gets to know them */}
              <Screen state={stateOf(2)} instant={blank}>
                <div className="flex h-full flex-col items-center justify-center px-7 pb-10 text-center">
                  <span className={cn("gai-ph-ring relative grid h-[112px] w-[112px] place-items-center rounded-full", at(t.checks[2]) && "is-done")}>
                    <Image src={avatarSrc} alt="" width={96} height={96} className="rounded-full" />
                  </span>
                  <span className="mt-5 text-[22px] font-semibold tracking-[-0.03em] text-white">{demo.name}</span>
                  <span className="mt-0.5 text-[14px] font-medium text-(--g-accent)">{relationship}</span>
                  <span className="mt-6 text-[13px] text-(--g-text-2)">{preparing}</span>
                  <ul className="mt-4 w-full max-w-[220px] space-y-2.5 text-left">
                    {phone.checks.map((check, index) => (
                      <li
                        key={check}
                        className={cn(
                          "flex items-center gap-2.5 text-[14px] text-white transition-[opacity,transform] duration-500 ease-(--g-ease)",
                          at(t.checks[index]) ? "opacity-100" : "translate-y-1.5 opacity-0",
                        )}
                      >
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-[rgba(127,25,230,0.28)] text-(--g-accent)">
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                        {check}
                      </li>
                    ))}
                  </ul>
                </div>
              </Screen>

              {/* 4 · The chat */}
              <Screen state={stateOf(3)} instant={blank}>
                <div className="flex h-full flex-col pt-[50px]">
                  <div className="flex items-center gap-2.5 px-3 pb-3 pt-1">
                    <ChevronLeft className="h-5 w-5 text-white/80" />
                    <Image src={avatarSrc} alt="" width={36} height={36} className="rounded-full" />
                    <span className="flex flex-col leading-tight">
                      <span className="text-[15px] font-semibold tracking-[-0.02em] text-white">{demo.name}</span>
                      <span className="text-[12px] text-(--g-text-2)">{relationship}</span>
                    </span>
                  </div>
                  <div className="mx-4 h-px bg-(--g-hairline)" />

                  <div className="flex min-h-0 flex-1 flex-col justify-end gap-4 overflow-hidden px-4 pb-3">
                    <p
                      className={cn(
                        "gai-ph-msg ml-auto w-fit max-w-[84%] rounded-[20px] rounded-br-md bg-(--g-brand) px-3.5 py-2.5 text-[14px] leading-[1.4] text-white",
                        at(t.sent) && "is-in",
                      )}
                    >
                      {demo.user}
                    </p>
                    <div className={cn("gai-ph-msg space-y-2.5", at(t.typing) && "is-in")}>
                      <span className="flex items-center gap-2 text-[12px] font-semibold text-(--g-text-2)">
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-white/[0.07]">
                          <Sparkles className="h-3 w-3 text-(--g-accent)" />
                        </span>
                        Gossip AI
                      </span>
                      {at(t.typing) && !at(t.read) ? (
                        <span className="gai-ph-dots">
                          <span />
                          <span />
                          <span />
                        </span>
                      ) : null}
                      <p className={cn("gai-ph-msg text-[14px] leading-[1.5] text-white/92", at(t.read) && "is-in", !at(t.read) && "hidden")}>
                        {demo.read}
                      </p>
                      <p
                        className={cn(
                          "gai-ph-msg rounded-2xl bg-white/[0.05] px-3.5 py-2.5 text-[14px] leading-[1.45] text-white ring-1 ring-(--g-hairline) ring-inset",
                          at(t.draft) && "is-in",
                          !at(t.read) && "hidden",
                        )}
                      >
                        “{demo.draft}”
                      </p>
                      <p className={cn("gai-ph-msg text-[14px] leading-[1.5] text-white/92", at(t.afterNote) && "is-in", !at(t.read) && "hidden")}>
                        {demo.after}
                      </p>
                    </div>
                  </div>

                  <div className="px-3 pb-8">
                    <div className="flex min-h-11 items-center justify-between gap-2 rounded-[22px] bg-white/[0.05] py-1.5 pl-4 pr-1.5 ring-1 ring-(--g-hairline) ring-inset">
                      <span className={cn("line-clamp-2 text-[14px] leading-[1.35]", composer ? "text-white" : "text-(--g-text-3)")}>
                        {composer || demo.composer}
                        <Caret on={Boolean(composer)} />
                      </span>
                      <span
                        className={cn(
                          "grid h-8 w-8 shrink-0 place-items-center rounded-full transition-colors duration-300",
                          composer ? "bg-(--g-brand) text-white" : "bg-white/[0.08] text-white/50",
                          pressed(t.sent) && "scale-90",
                        )}
                      >
                        <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9">
                          <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                    </div>
                  </div>
                </div>
              </Screen>
            </div>

            <span className="gai-iphone-home" />
            <span className="gai-iphone-glare" />
          </div>
        </div>
      </div>

      {running ? (
        <button
          type="button"
          onClick={togglePaused}
          aria-label={paused ? phone.play : phone.pause}
          className="absolute -bottom-12 right-2 grid h-9 w-9 place-items-center rounded-full text-(--g-text-3) transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--g-accent)"
        >
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
      ) : null}
    </figure>
  );
}

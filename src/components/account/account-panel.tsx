"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { flushSync } from "react-dom";
import { Button } from "~/components/ui/button";
import {
  cancelFirstMessage,
  confirmFirstMessage,
  readFirstMessage,
  type FirstMessage,
} from "~/lib/first-message";
import { cn } from "~/lib/utils";
import { AccountForm } from "./account-form";
import type { AccountInput } from "./account-form.schema";
import {
  setAccountPanelHandle,
  type AccountPanelMode,
  type AccountPanelProps,
} from "./account-panel-store";
import { ArrivalStatus } from "./arrival-status";
import { ArrivingThread } from "./arriving-thread";
import { ConversationHeader } from "./conversation-header";
import { getForgotText, getPanelText } from "./get-panel-text";
import { glideIntoThread } from "./glide-into-thread";
import { openConversation } from "./open-conversation";
import { HelloSignIn } from "./hello-sign-in";
import { PanelBack } from "./panel-back";
import { PanelMotion } from "./panel-motion";
import { ResetRequestForm } from "./reset-request-form";
import { ResetSent } from "./reset-sent";
import { useAccountRequest } from "./use-account-request";
import { useHello } from "./use-hello";
import { useForgotPassword } from "./use-forgot-password";
import { warmConversation } from "./warm-conversation";

const FOOTER_LINK =
  "focus-visible:ring-ring flex h-11 items-center rounded-sm underline-offset-2 outline-none hover:underline focus-visible:ring-2";

const nextFrame = () =>
  new Promise((resolve) => requestAnimationFrame(resolve));

/**
 * hello, or email and password, over the page that asked for them. It is closed until
 * `openAccountPanel`, and stays open while that page becomes the conversation.
 */
export function AccountPanel({
  canResetPassword,
  helloOrigin,
}: AccountPanelProps) {
  const router = useRouter();
  const headingId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const arrivingRef = useRef<HTMLDivElement>(null);
  const motionRef = useRef<PanelMotion>(null);
  const backRef = useRef<PanelBack>(null);
  const isLeavingRef = useRef(false);
  const openedModeRef = useRef<AccountPanelMode>("register");

  const [mode, setMode] = useState<AccountPanelMode>("register");
  const [message, setMessage] = useState<FirstMessage | null>(null);
  const [isArriving, setIsArriving] = useState(false);
  /** Changes once someone has arrived, so that no password is kept. */
  const [formKey, setFormKey] = useState(0);
  const forgot = useForgotPassword((render) => {
    if (motionRef.current) motionRef.current.change(render);
    else render();
  });

  // Signing in from the header is no wish to send it
  const isMeant = () =>
    openedModeRef.current === "register" || mode === "register";

  const hello = useHello(helloOrigin);
  const request = useAccountRequest((userId) => {
    if (dialogRef.current?.open) {
      if (isMeant()) confirmFirstMessage(userId);
      setIsArriving(true);
    } else {
      // Closed meanwhile, which takes back that wish
      setFormKey((key) => key + 1);
    }
    void backRef.current?.remove().then(() => openConversation(router));
  });

  const isBusy = request.isBusy || hello.isOpening;
  const isBusyRef = useRef(isBusy);
  useEffect(() => {
    isBusyRef.current = isBusy;
  }, [isBusy]);

  const closeRef = useRef(() => {
    if (isBusyRef.current) return;
    void backRef.current?.remove();
    void motionRef.current?.close();
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    const rail = railRef.current;
    const sheet = sheetRef.current;
    const scroller = scrollerRef.current;
    const scrim = scrimRef.current;
    if (!dialog || !rail || !sheet || !scroller || !scrim) return;
    const motion = new PanelMotion(
      { dialog, rail, sheet, scroller, scrim },
      closeRef.current,
    );
    motionRef.current = motion;
    // Also during a sign-up, since the browser has already gone back
    const back = new PanelBack(() => void motion.close());
    backRef.current = back;

    const forgetHandle = setAccountPanelHandle({
      open: (nextMode) => {
        if (dialog.open) return;
        openedModeRef.current = nextMode;
        // The field has to be the right one before it gets the focus
        flushSync(() => {
          setMode(nextMode);
          setMessage(readFirstMessage());
        });
        motion.open(dialog.querySelector("input"));
        back.add();
        void warmConversation();
      },
      leave: async () => {
        if (!dialog.open) return false;
        isLeavingRef.current = true;
        // Has the thread on screen before it is shown
        await nextFrame();
        await nextFrame();
        // Without a match the copy fades out with what is behind it
        const { current: cover } = coverRef;
        const { current: arriving } = arrivingRef;
        if (cover && arriving && glideIntoThread(arriving)) {
          cover.style.visibility = "hidden";
          arriving.style.visibility = "hidden";
        }
        await motion.close();
        return true;
      },
    });
    return () => {
      forgetHandle();
      motion.destroy();
    };
  }, []);

  // The keyboard goes down now, once, and not while something changes
  const lowerKeyboard = () => dialogRef.current?.focus({ preventScroll: true });

  const handleSubmit = (input: AccountInput) => {
    lowerKeyboard();
    hello.clearError();
    return request.submit(mode, input);
  };

  const handleHello = () => {
    lowerKeyboard();
    void hello.start({
      mode: openedModeRef.current,
      messageId: isMeant() ? (readFirstMessage()?.id ?? null) : null,
    });
  };

  const handleClosed = () => {
    if (isLeavingRef.current || isArriving) {
      setFormKey((key) => key + 1);
      forgot.setLogin("");
    }
    forgot.close();
    if (isLeavingRef.current) {
      isLeavingRef.current = false;
    } else {
      cancelFirstMessage();
      // The browser gives the focus back to the field, but not the keyboard
      const isTouch = window.matchMedia("(pointer: coarse)").matches;
      const { activeElement } = document;
      if (isTouch && activeElement instanceof HTMLTextAreaElement) {
        activeElement.blur();
      }
    }
    coverRef.current?.style.removeProperty("visibility");
    setIsArriving(false);
    hello.reset();
    request.reset();
  };

  const { isQuote, submitLabel, ...text } = getPanelText(mode, message);
  const { heading, line } = forgot.step
    ? getForgotText(forgot.step, message)
    : text;
  const isRegister = mode === "register";

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      aria-labelledby={headingId}
      data-arriving={isArriving || undefined}
      onCancel={(event) => {
        event.preventDefault();
        closeRef.current();
      }}
      onClose={handleClosed}
      className="group/panel text-popover-foreground fixed inset-x-0 top-0 m-0 h-dvh max-h-none w-full max-w-none overflow-visible bg-transparent p-0 outline-none backdrop:bg-transparent"
    >
      <div
        ref={scrimRef}
        aria-hidden
        onClick={() => closeRef.current()}
        className="bg-scrim absolute inset-x-0 -inset-y-[50vh] touch-none opacity-0 transition-opacity duration-300 ease-out group-data-arriving/panel:opacity-0! group-data-arriving/panel:duration-200 group-data-dragging/panel:transition-none group-data-[state=open]/panel:opacity-100"
      />
      {/* What is beneath becomes the conversation behind this */}
      <div
        aria-hidden
        className="text-foreground pointer-events-none absolute inset-0 flex flex-col opacity-0 transition-opacity duration-200 ease-out group-data-[state=open]/panel:group-data-arriving/panel:opacity-100"
      >
        <div className="bg-background">
          <ConversationHeader />
        </div>
        <div ref={coverRef} className="bg-background flex-1" />
      </div>

      <div ref={railRef} className="absolute inset-x-0 top-0 h-0">
        {isArriving && isRegister && message && (
          <ArrivingThread ref={arrivingRef} message={message} />
        )}
        <div
          ref={sheetRef}
          className="group-data-[state=open]/panel:ease-spring-sheet absolute inset-x-0 bottom-(--gap) mx-auto w-full max-w-[44rem] translate-y-[calc(100%+2rem)] transition-[translate,opacity] duration-240 ease-out will-change-[translate] [--gap:0px] group-data-dragging/panel:transition-none group-data-[state=open]/panel:translate-y-0 group-data-[state=open]/panel:duration-460 motion-reduce:translate-y-0 motion-reduce:opacity-0 motion-reduce:group-data-[state=open]/panel:opacity-100 md:[--gap:1rem]"
        >
          {/* The same colour goes on below, for while the keyboard moves */}
          <div
            aria-hidden
            className="bg-popover absolute inset-x-0 top-1/2 h-screen md:hidden"
          />
          <div className="bg-popover rounded-t-panel shadow-overlay md:rounded-panel relative flex max-h-[calc(var(--visible-height)-0.5rem)] flex-col">
            <div className="shrink-0 touch-none px-4 pt-2 md:px-5 md:pt-3">
              <div
                aria-hidden
                className="bg-input mx-auto h-1 w-9 rounded-full md:hidden"
              />
              <div className="-mr-2 flex items-start gap-2 pt-1">
                <h2
                  id={headingId}
                  className="text-card-title min-w-0 grow py-[0.6875rem] break-words"
                >
                  {heading}
                </h2>
                <button
                  type="button"
                  aria-label="Close"
                  disabled={isBusy}
                  onClick={() => closeRef.current()}
                  className="press text-muted-foreground hover:text-foreground focus-visible:ring-ring flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 disabled:opacity-40"
                >
                  <X className="size-5" />
                </button>
              </div>
              {line && (
                <p
                  className={cn(
                    "text-muted-foreground text-row -mt-1.5 mb-3 break-words group-data-short/panel:hidden",
                    isQuote && "line-clamp-1",
                  )}
                >
                  {line}
                </p>
              )}
            </div>
            <div
              ref={scrollerRef}
              className="flex min-h-0 flex-col overflow-y-auto overscroll-contain px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] group-data-keyboard/panel:pb-1 group-data-short/panel:pb-3 md:px-5 md:pb-2"
            >
              {forgot.step === null && !isArriving && (
                <HelloSignIn
                  hello={hello}
                  isDisabled={isBusy}
                  onStart={handleHello}
                />
              )}
              {forgot.step === null && (
                <AccountForm
                  key={formKey}
                  mode={mode}
                  submitLabel={submitLabel}
                  isBusy={isBusy}
                  defaultLogin={forgot.login}
                  isWide
                  onSubmit={handleSubmit}
                  onSignInInstead={() => setMode("sign_in")}
                  onForgotPassword={canResetPassword ? forgot.start : undefined}
                />
              )}
              {forgot.step === "email" && (
                <ResetRequestForm
                  defaultEmail={forgot.email}
                  focusOn={forgot.focusOn}
                  isWide
                  onEmailChange={forgot.setLogin}
                  onSubmit={lowerKeyboard}
                  onSent={forgot.finish}
                />
              )}
              {forgot.step === "sent" && <ResetSent email={forgot.login} />}
              {isArriving ? (
                <ArrivalStatus mode={mode} />
              ) : (
                <div className="text-row flex flex-wrap items-center gap-x-5 group-data-short/panel:hidden">
                  <Button
                    variant="link"
                    disabled={isBusy}
                    onClick={() => {
                      if (forgot.step) forgot.back();
                      else setMode(isRegister ? "sign_in" : "register");
                    }}
                    className="text-row mr-auto h-11 gap-1 px-0 font-normal whitespace-normal"
                  >
                    {!forgot.step &&
                      (isRegister ? "Have an account?" : "New here?")}
                    <span className="font-medium underline underline-offset-2">
                      {forgot.step
                        ? "Back to sign in"
                        : isRegister
                          ? "Sign in"
                          : "Create an account"}
                    </span>
                  </Button>
                  <div className="flex gap-x-5">
                    {(["privacy", "terms"] as const).map((page) => (
                      <a
                        key={page}
                        href={`/${page}`}
                        target="_blank"
                        rel="noopener"
                        className={`${FOOTER_LINK} text-muted-foreground capitalize`}
                      >
                        {page}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}

import { getFirstMessageText, type FirstMessage } from "~/lib/first-message";
import { getStarter } from "~/lib/starters";
import type { AccountPanelMode } from "./account-panel-store";
import type { ForgotStep } from "./use-forgot-password";

interface PanelText {
  heading: string;
  line: string | null;
  /** `line` is what they wrote, so its beginning is enough. */
  isQuote?: boolean;
  submitLabel: string;
}

/** What the panel says, for what they are about to send. */
export function getPanelText(
  mode: AccountPanelMode,
  message: FirstMessage | null,
): PanelText {
  if (mode === "sign_in") {
    return {
      heading: "Sign in",
      line: message && "Your message is saved.",
      submitLabel: "Sign in",
    };
  }
  if (!message) {
    return {
      heading: "Create an account",
      line: null,
      submitLabel: "Create account",
    };
  }
  if (getStarter(message.start)?.needsApp) {
    return {
      heading: "First, make an EthioClaw account",
      line: "Next you'll connect Gmail on Google's own page. I never see your Google password.",
      submitLabel: "Create account",
    };
  }
  return {
    heading: "Create an account to send this",
    isQuote: true,
    line: `“${getFirstMessageText(message)}”`,
    submitLabel: "Create account and send",
  };
}

/** The same while they ask for a link to choose a new password. */
export function getForgotText(
  step: ForgotStep,
  message: FirstMessage | null,
): Pick<PanelText, "heading" | "line"> {
  if (step === "sent") {
    return {
      heading: "Check your email",
      line: message && "Your message is saved.",
    };
  }
  return {
    heading: "Forgot your password?",
    line: message
      ? "Get a link by email. Your message is saved."
      : "Get a link to choose a new one.",
  };
}

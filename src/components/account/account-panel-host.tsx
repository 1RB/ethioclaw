import { getHelloOrigin } from "~/server/hello/get-hello-origin";
import { isEmailConfigured } from "~/server/email/is-email-configured";
import { AccountPanelSlot } from "./account-panel-slot";

/** In the root layout, so that the panel survives the change of page beneath it. */
export function AccountPanelHost() {
  return (
    <AccountPanelSlot
      canResetPassword={isEmailConfigured()}
      helloOrigin={getHelloOrigin()}
    />
  );
}

import { env } from "~/env";

/** What the email with the link says. Without a name: anyone can sign up with one. */
export function getResetEmail(link: string) {
  const site = new URL(env.NEXT_PUBLIC_APP_URL).host;
  const why =
    "Someone asked for a new password for the EthioClaw account with this email address.";
  const limits =
    "The link works once, for 1 hour. If this wasn't you, ignore this email. Your password stays the same.";

  return {
    subject: "Choose a new EthioClaw password",
    text: `${why}\n\nChoose a new password:\n${link}\n\n${limits}\n\nEthioClaw\n${site}\n`,
    html: `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>Choose a new EthioClaw password</title>
<style>
:root { color-scheme: light dark; }
@media (prefers-color-scheme: dark) {
  .button { background: #ffffff !important; color: #111111 !important; }
}
</style>
</head>
<body style="margin:0;padding:24px 20px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;font-size:16px;line-height:1.5">
<div style="max-width:480px">
<p style="margin:0 0 20px">${why}</p>
<p style="margin:0 0 20px"><a class="button" href="${link}" style="display:inline-block;padding:12px 20px;border:1px solid #808080;border-radius:12px;background:#111111;color:#ffffff;font-weight:600;text-decoration:none">Choose a new password</a></p>
<p style="margin:0 0 20px">${limits}</p>
<p style="margin:0 0 20px;font-size:14px">If the button doesn't work, open this address:<br><a href="${link}" style="color:inherit;word-break:break-all">${link}</a></p>
<p style="margin:0;font-size:14px">EthioClaw<br>${site}</p>
</div>
</body>
</html>
`,
  };
}

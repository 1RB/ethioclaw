import { toNextJsHandler } from "better-auth/next-js";
import { env } from "~/env";
import { auth } from "~/server/auth";

const handler = toNextJsHandler(auth);

export const { POST } = handler;

/** Someone who comes back from hello sees this answer as a page. */
export async function GET(request: Request): Promise<Response> {
  const response = await handler.GET(request);
  const isReturn = new URL(request.url).pathname.includes("/oauth2/callback/");
  if (!isReturn || response.status < 500) return response;
  return Response.redirect(
    new URL("/login?error=hello_failed", env.NEXT_PUBLIC_APP_URL),
  );
}

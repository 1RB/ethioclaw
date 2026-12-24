import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";

export const dynamic = "force-static";

const LAYOUT = "/(authenticated)/dashboard/layout";
const buildManifest = z.object({ pages: z.record(z.array(z.string())) });

/**
 * The scripts of the conversation, for `warmConversation`. Written once, at the
 * end of the build, since only the build knows their names. Without a build
 * there are none, and then they load when they are needed.
 */
export async function GET() {
  try {
    const file = join(process.cwd(), ".next", "app-build-manifest.json");
    const { pages } = buildManifest.parse(
      JSON.parse(await readFile(file, "utf8")),
    );
    const scripts = (pages[LAYOUT] ?? []).filter((name) =>
      name.endsWith(".js"),
    );
    return NextResponse.json(scripts.map((name) => `/_next/${name}`));
  } catch {
    return NextResponse.json([]);
  }
}

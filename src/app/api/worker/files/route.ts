import { NextResponse } from "next/server";
import { authorizeCron } from "~/app/api/cron/trustclaw/authorize";
import { env } from "~/env";
import { FileError } from "~/server/files/file-error";
import { drawImage } from "~/server/files/making/draw-image";
import { transcribe } from "~/server/files/reading/transcribe";
import { getStorageUrl } from "~/server/files/storage/get-storage-url";
import { workerFilesInput, type WorkerFilesInput } from "./route.schema";

async function answer(input: WorkerFilesInput) {
  switch (input.action) {
    case "sign":
      return { url: await getStorageUrl(input.request) };
    case "transcribe":
      return transcribe(input.instanceId, input.fileId);
    case "draw":
      return {
        image: (await drawImage(input.prompt))?.toString("base64") ?? null,
      };
  }
}

/** For the worker, which holds no key for the bucket or for Workers AI. */
export async function POST(request: Request) {
  const refusal = authorizeCron(request);
  if (refusal) return refusal;
  if (env.IS_WORKER === "true") {
    return NextResponse.json({ error: "Not from here" }, { status: 404 });
  }
  const parsed = workerFilesInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }
  try {
    return NextResponse.json(await answer(parsed.data));
  } catch (error) {
    if (error instanceof FileError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    throw error;
  }
}

export const maxDuration = 300;

import { zodSchema } from "ai";
import type { Tool } from "ai";
import { FileError } from "~/server/files/file-error";
import { makeDocx } from "~/server/files/making/make-docx";
import { canMakePdf, makePdf } from "~/server/files/making/make-pdf";
import { makeXlsx } from "~/server/files/making/make-xlsx";
import { getExtension } from "~/server/files/media-type";
import { saveFile } from "~/server/files/save-file";
import { createFileInput, type CreateFileInput } from "./create-file.schema";
import {
  orNotSent,
  toSentFile,
  type NotSent,
  type SentFile,
} from "./sent-file";

/** Excel takes a file without it for one in an old script. */
const BOM = "\ufeff";

/** What isn't text, so that writing text into it would only look like one. */
const BINARY = new Set(
  "png jpg jpeg gif webp heic bmp ico tif tiff mp3 m4a wav ogg opus mp4 mov avi webm zip gz tar rar 7z doc xls ppt pptx odt ods odp epub exe dll apk dmg jar".split(
    " ",
  ),
);

async function make(
  instanceId: string,
  { name, text = "", sheets }: CreateFileInput,
): Promise<Buffer> {
  const extension = getExtension(name);
  if (!extension) {
    throw new FileError("The name needs an ending, such as .txt or .docx.");
  }
  if (extension === "xlsx") {
    if (!sheets) throw new FileError("An xlsx needs `sheets`.");
    return makeXlsx(sheets);
  }
  if (BINARY.has(extension)) {
    throw new FileError(
      `A .${extension} can't be made here. Offer another type, such as docx, xlsx, pdf, csv or html.`,
    );
  }
  if (!text.trim()) throw new FileError("There is no `text` to put in it.");
  switch (extension) {
    case "docx":
      return makeDocx(text);
    case "pdf":
      return makePdf(instanceId, text);
    case "csv":
      return Buffer.from(text.startsWith(BOM) ? text : BOM + text);
    default:
      return Buffer.from(text);
  }
}

export function createCreateFileTool(
  instanceId: string,
): Tool<CreateFileInput, SentFile | NotSent> {
  return {
    description: [
      "Make a file and give it to the user: docx, xlsx, csv, txt, md, json, html, code",
      canMakePdf()
        ? ' and pdf. For a pdf, write a finished HTML page with its own CSS for paper. It can\'t load anything or run scripts, but `<img src="stored:FILE_ID">` shows a stored picture'
        : ". A pdf can't be made here",
    ].join(""),
    inputSchema: zodSchema(createFileInput),
    execute: (input) =>
      orNotSent(async () =>
        toSentFile(
          await saveFile(instanceId, {
            name: input.name,
            bytes: await make(instanceId, input),
            origin: "assistant",
          }),
        ),
      ),
  };
}

import {
  File,
  FileArchive,
  FileCode,
  FileImage,
  FileMusic,
  FileSpreadsheet,
  FileText,
  FileVideo,
  type LucideIcon,
  Presentation,
} from "lucide-react";
import { getExtension } from "~/server/files/media-type";

const MAX_LABEL = 5;

const ICONS: Array<[RegExp, LucideIcon]> = [
  [/^image\//, FileImage],
  [/^audio\//, FileMusic],
  [/^video\//, FileVideo],
  [/spreadsheet|ms-excel|csv|tab-separated/, FileSpreadsheet],
  [/presentation|powerpoint/, Presentation],
  // Before the next two: their types speak of xml and zip as well
  [/pdf|msword|wordprocessing|rtf|opendocument\.text|epub/, FileText],
  [/zip|gzip|x-tar|x-7z|rar/, FileArchive],
  [/json|html|css|javascript|typescript|xml|yaml|x-python|x-sh/, FileCode],
  [/^text\//, FileText],
];

/** The picture and the short word for a kind of file, such as "PDF". */
export function getFileKind({
  name,
  mediaType,
}: {
  name: string;
  mediaType: string;
}): { icon: LucideIcon; label: string } {
  const icon = ICONS.find(([type]) => type.test(mediaType))?.[1] ?? File;
  const extension = getExtension(name);
  return {
    icon,
    label:
      extension && extension.length <= MAX_LABEL
        ? extension.toUpperCase()
        : "File",
  };
}

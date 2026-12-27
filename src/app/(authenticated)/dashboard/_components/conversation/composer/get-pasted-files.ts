/**
 * The files of a paste, if it is about files. Office apps put a picture of the
 * text on the clipboard next to the text, and that isn't one.
 */
export function getPastedFiles(data: DataTransfer): File[] {
  const files = [...data.files];
  const text = data.getData("text/plain").trim();
  // A file that was copied comes with its name as the text
  const areFiles =
    text === "" ||
    files.some(
      ({ name, type }) => !type.startsWith("image/") || text.includes(name),
    );
  return areFiles ? files : [];
}

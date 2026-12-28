/** Slow is fine. This long without a single byte is a dead connection. */
const STALL_MS = 60_000;

interface SendBytes {
  method: "PUT" | "POST";
  url: string;
  headers: Record<string, string>;
  body: Blob;
  /** From 0 to 1. */
  onProgress: (progress: number) => void;
  signal: AbortSignal;
}

/** Sends a file. Not with `fetch`, which can't tell how far it is. */
export function sendBytes({
  method,
  url,
  headers,
  body,
  onProgress,
  signal,
}: SendBytes): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    let stall: ReturnType<typeof setTimeout> | undefined;
    const abort = () => request.abort();
    const keepAlive = () => {
      clearTimeout(stall);
      stall = setTimeout(abort, STALL_MS);
    };
    const end = (error?: Error) => {
      clearTimeout(stall);
      signal.removeEventListener("abort", abort);
      if (error) reject(error);
      else resolve();
    };
    request.upload.onprogress = ({ loaded, total }) => {
      keepAlive();
      onProgress(total > 0 ? loaded / total : 0);
    };
    request.onload = () => {
      const isDone = request.status >= 200 && request.status < 300;
      end(isDone ? undefined : new Error(`Upload failed: ${request.status}`));
    };
    request.onerror = () => end(new Error("Upload failed"));
    request.onabort = () => end(new Error("Upload stopped"));
    request.open(method, url);
    for (const [name, value] of Object.entries(headers)) {
      request.setRequestHeader(name, value);
    }
    if (signal.aborted) return end(new Error("Upload stopped"));
    signal.addEventListener("abort", abort);
    keepAlive();
    request.send(body);
  });
}

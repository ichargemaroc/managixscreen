const DOWNLOAD_TIMEOUT_MS = 120000;

/** Fixed codes are safe to show on a TV and to acknowledge to the dashboard. */
export class MediaDownloadError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = "MediaDownloadError";
  }
}

export function syncFailureCode(error: unknown): string {
  return error instanceof MediaDownloadError ? error.code : "SYNC_LOCAL_FAILED";
}

export function syncFailureMessage(error: unknown): string {
  return `Synchronisation interrompue ; contenu local conservé. (${syncFailureCode(error)})`;
}

function responseError(status: number): MediaDownloadError {
  return new MediaDownloadError(`MEDIA_HTTP_${Number.isInteger(status) ? status : "UNKNOWN"}`);
}

function validateBlob(blob: Blob): Blob {
  if (!blob.size) throw new MediaDownloadError("MEDIA_EMPTY");
  return blob;
}

async function webDownload(url: string): Promise<Blob> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw responseError(response.status);
    return validateBlob(await response.blob());
  } finally {
    clearTimeout(timer);
  }
}

function base64Blob(data: string, contentType: string): Blob {
  let binary: string;
  try {
    binary = atob(data);
  } catch {
    throw new MediaDownloadError("MEDIA_NATIVE_INVALID");
  }
  // Chunks avoid allocating one additional full-size typed array for large videos.
  const parts: Uint8Array<ArrayBuffer>[] = [];
  for (let offset = 0; offset < binary.length; offset += 8192) {
    const chunk = binary.slice(offset, offset + 8192);
    const bytes = new Uint8Array(new ArrayBuffer(chunk.length));
    for (let index = 0; index < chunk.length; index += 1) bytes[index] = chunk.charCodeAt(index);
    parts.push(bytes);
  }
  return validateBlob(new Blob(parts, { type: contentType }));
}

async function nativeDownload(url: string): Promise<Blob> {
  const { CapacitorHttp } = await import("@capacitor/core");
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const response = await Promise.race([
      CapacitorHttp.get({
        url,
        responseType: "blob",
        connectTimeout: 15000,
        readTimeout: 30000,
      }),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new MediaDownloadError("MEDIA_NATIVE_TIMEOUT")), DOWNLOAD_TIMEOUT_MS);
      }),
    ]);
    if (response.status < 200 || response.status >= 300) throw responseError(response.status);
    if (response.data instanceof Blob) return validateBlob(response.data);
    if (typeof response.data !== "string") throw new MediaDownloadError("MEDIA_NATIVE_INVALID");
    const contentType = Object.entries(response.headers).find(([name]) => name.toLowerCase() === "content-type")?.[1] ?? "application/octet-stream";
    return base64Blob(response.data, contentType);
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Android WebViews can reach the ScreenFlow API while failing storage downloads.
 * Keep normal browser streaming first, then retry only network failures natively.
 */
export async function downloadMediaBlob(url: string): Promise<Blob> {
  const { Capacitor } = await import("@capacitor/core");
  if (!Capacitor.isNativePlatform()) return webDownload(url);
  try {
    return await webDownload(url);
  } catch (error) {
    // HTTP and empty responses are authoritative; retrying them natively cannot repair a signed URL.
    if (error instanceof MediaDownloadError) throw error;
    try {
      return await nativeDownload(url);
    } catch (nativeError) {
      if (nativeError instanceof MediaDownloadError && nativeError.code.startsWith("MEDIA_HTTP_")) throw nativeError;
      if (nativeError instanceof MediaDownloadError && ["MEDIA_EMPTY", "MEDIA_NATIVE_INVALID", "MEDIA_NATIVE_TIMEOUT"].includes(nativeError.code)) throw nativeError;
      throw new MediaDownloadError("MEDIA_NETWORK");
    }
  }
}

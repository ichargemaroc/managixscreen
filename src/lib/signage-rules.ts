export function screenStatus(status: string, lastSeen: string | null, now = Date.now()): "online" | "offline" | "pending" {
  if (!lastSeen) return "pending";
  const seen = Date.parse(lastSeen);
  return status === "online" && Number.isFinite(seen) && seen <= now && now - seen < 120_000 ? "online" : "offline";
}

export function mediaMimeType(mime: string, filename = ""): string {
  const normalized = mime.split(";")[0]?.trim().toLowerCase() ?? "";
  // Some file pickers omit video MIME types or report a generic binary file.
  // Never override an explicit incompatible type based on the filename alone.
  if (!normalized || normalized === "application/octet-stream") {
    if (/\.mp4$/i.test(filename)) return "video/mp4";
    if (/\.mov$/i.test(filename)) return "video/quicktime";
    if (/\.webm$/i.test(filename)) return "video/webm";
    if (/\.m4v$/i.test(filename)) return "video/x-m4v";
    if (/\.(ogg|ogv)$/i.test(filename)) return "video/ogg";
  }
  return normalized;
}

export function mediaKind(mime: string, filename = ""): "image" | "video" | null {
  mime = mediaMimeType(mime, filename);
  if (mime.startsWith("image/")) return "image";
  if (["video/mp4", "video/webm", "video/quicktime", "video/x-m4v", "video/ogg"].includes(mime)) return "video";
  return null;
}

// Keep user filenames in media.name, never in the storage object key.
export function mediaStorageFilename(filename: string, id: string) {
  const extension = filename.split(".").pop()?.toLowerCase();
  return extension && /^[a-z0-9]{1,10}$/.test(extension) && filename.includes(".")
    ? `${id}.${extension}`
    : id;
}
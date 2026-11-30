/** Live TV streams (HLS playlists) are played by a video element, never opened as web pages. */
export function cleanStreamUrl(input: string): string {
  return input.replace(/[\u200B-\u200D\u2060\uFEFF]/g, '').trim();
}
export function isLiveStreamUrl(input: string): boolean {
  try { const url = new URL(cleanStreamUrl(input)); return ['https:', 'http:'].includes(url.protocol) && /\.m3u8$/i.test(url.pathname); } catch { return false; }
}

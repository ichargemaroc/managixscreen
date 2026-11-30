/** Live TV streams (HLS playlists) are played by a video element, never opened as web pages. */
export function isLiveStreamUrl(input: string): boolean {
  try { return /\.m3u8$/i.test(new URL(input.trim()).pathname); } catch { return false; }
}

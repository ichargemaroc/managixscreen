import { describe, expect, it } from 'vitest';
import { cleanStreamUrl, isLiveStreamUrl } from '@/lib/live-stream';

describe('isLiveStreamUrl', () => {
  it('detects HLS playlists', () => {
    expect(isLiveStreamUrl('https://artesimulcast.akamaized.net/hls/live/2031003/artelive_fr/index.m3u8')).toBe(true);
    expect(isLiveStreamUrl('https://cdn.example.com/live.M3U8?token=1')).toBe(true);
  });
  it('keeps ordinary pages as web pages', () => {
    expect(isLiveStreamUrl('https://exemple.fr/page')).toBe(false);
    expect(isLiveStreamUrl('https://exemple.fr/?f=a.m3u8')).toBe(false);
    expect(isLiveStreamUrl('pas une url')).toBe(false);
  });
  it('recognizes pasted HLS links with invisible formatting characters', () => {
    const url = 'https://artesimulcast.akamaized.net/hls/live/2031003/artelive_fr/index.m3u8';
    expect(isLiveStreamUrl(`${url}\u2060`)).toBe(true);
    expect(cleanStreamUrl(` ${url}\u200B `)).toBe(url);
    expect(isLiveStreamUrl('ftp://example.com/live.m3u8')).toBe(false);
  });
});

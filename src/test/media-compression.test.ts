import { describe, expect, it } from 'vitest';
import { compressedFilename, MEDIA_COMPRESSION } from '@/lib/media-compression';

describe('media compression before import', () => {
  it('uses TV-compatible compressed output formats', () => {
    expect(MEDIA_COMPRESSION.image.mime).toBe('image/webp');
    expect(MEDIA_COMPRESSION.video.mime).toBe('video/mp4');
    expect(MEDIA_COMPRESSION.audio.mime).toBe('audio/mpeg');
  });

  it('bounds images and videos while preserving the original display name separately', () => {
    expect(MEDIA_COMPRESSION.image.maxDimension).toBe(2560);
    expect(MEDIA_COMPRESSION.video.maxDimension).toBe(1920);
    expect(compressedFilename('Été à Casablanca.JPG', 'webp')).toBe('Été à Casablanca.webp');
  });

  it('uses moderate audio bitrates for video sound and music', () => {
    expect(MEDIA_COMPRESSION.video.audioBitrate).toBe('128k');
    expect(MEDIA_COMPRESSION.audio.bitrate).toBe('128k');
  });
});

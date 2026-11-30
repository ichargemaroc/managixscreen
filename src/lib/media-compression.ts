import type { FFmpeg } from '@ffmpeg/ffmpeg';

export type CompressibleMediaType = 'image' | 'video' | 'audio';

export const MEDIA_COMPRESSION = {
  image: { extension: 'webp', mime: 'image/webp', maxBytes: 2 * 1024 * 1024, maxDimension: 2560, quality: 0.82 },
  video: { extension: 'mp4', mime: 'video/mp4', maxDimension: 1920, crf: 28, audioBitrate: '128k' },
  audio: { extension: 'mp3', mime: 'audio/mpeg', bitrate: '128k', sampleRate: 44100 },
} as const;

export function compressedFilename(originalName: string, extension: string) {
  const base = originalName.replace(/\.[^.]+$/, '').trim() || 'media';
  return `${base}.${extension}`;
}

let ffmpegPromise: Promise<FFmpeg> | null = null;
let conversionQueue: Promise<void> = Promise.resolve();

async function loadFFmpeg() {
  if (!ffmpegPromise) {
    ffmpegPromise = (async () => {
      const [{ FFmpeg: FFmpegClass }, { default: coreURL }, { default: wasmURL }] = await Promise.all([
        import('@ffmpeg/ffmpeg'),
        import('@ffmpeg/core?url'),
        import('@ffmpeg/core/wasm?url'),
      ]);
      const ffmpeg = new FFmpegClass();
      await ffmpeg.load({ coreURL, wasmURL });
      return ffmpeg;
    })().catch((error) => {
      ffmpegPromise = null;
      throw error;
    });
  }
  return ffmpegPromise;
}

function serializeConversion<T>(job: () => Promise<T>): Promise<T> {
  const result = conversionQueue.then(job, job);
  conversionQueue = result.then(() => undefined, () => undefined);
  return result;
}

async function readOutput(ffmpeg: FFmpeg, path: string) {
  const data = await ffmpeg.readFile(path);
  if (typeof data === 'string' || !data.byteLength) throw new Error('EMPTY_COMPRESSION_OUTPUT');
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  return copy.buffer;
}

async function transcode(file: File, type: 'video' | 'audio') {
  return serializeConversion(async () => {
    const [ffmpeg, { fetchFile }] = await Promise.all([loadFFmpeg(), import('@ffmpeg/util')]);
    const id = crypto.randomUUID();
    const input = `input-${id}`;
    const output = `output-${id}.${MEDIA_COMPRESSION[type].extension}`;
    try {
      await ffmpeg.writeFile(input, await fetchFile(file));
      const args = type === 'video'
        ? [
            '-i', input,
            '-vf', `scale=w='min(iw,${MEDIA_COMPRESSION.video.maxDimension})':h='min(ih,${MEDIA_COMPRESSION.video.maxDimension})':force_original_aspect_ratio=decrease:force_divisible_by=2`,
            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(MEDIA_COMPRESSION.video.crf),
            '-profile:v', 'high', '-pix_fmt', 'yuv420p',
            '-c:a', 'aac', '-b:a', MEDIA_COMPRESSION.video.audioBitrate,
            '-movflags', '+faststart', output,
          ]
        : [
            '-i', input, '-vn', '-map_metadata', '0',
            '-c:a', 'libmp3lame', '-b:a', MEDIA_COMPRESSION.audio.bitrate,
            '-ar', String(MEDIA_COMPRESSION.audio.sampleRate), output,
          ];
      if (await ffmpeg.exec(args) !== 0) throw new Error('COMPRESSION_FAILED');
      return new File([await readOutput(ffmpeg, output)], compressedFilename(file.name, MEDIA_COMPRESSION[type].extension), {
        type: MEDIA_COMPRESSION[type].mime,
        lastModified: file.lastModified,
      });
    } finally {
      await Promise.all([
        ffmpeg.deleteFile(input).catch(() => false),
        ffmpeg.deleteFile(output).catch(() => false),
      ]);
    }
  });
}

async function compressImage(file: File) {
  const { default: imageCompression } = await import('browser-image-compression');
  const compressed = await imageCompression(file, {
    maxSizeMB: MEDIA_COMPRESSION.image.maxBytes / (1024 * 1024),
    maxWidthOrHeight: MEDIA_COMPRESSION.image.maxDimension,
    initialQuality: MEDIA_COMPRESSION.image.quality,
    fileType: MEDIA_COMPRESSION.image.mime,
    useWebWorker: true,
  });
  return new File([compressed], compressedFilename(file.name, MEDIA_COMPRESSION.image.extension), {
    type: MEDIA_COMPRESSION.image.mime,
    lastModified: file.lastModified,
  });
}

/** Runs before every library upload; the original file never leaves the device. */
export async function compressMediaFile(file: File, type: CompressibleMediaType) {
  try {
    const compressed = type === 'image' ? await compressImage(file) : await transcode(file, type);
    if (!compressed.size) throw new Error('EMPTY_COMPRESSION_OUTPUT');
    return { file: compressed, originalName: file.name };
  } catch {
    const label = type === 'image' ? 'photo' : type === 'video' ? 'vidéo' : 'musique';
    throw new Error(`La compression de la ${label} « ${file.name} » a échoué. Essayez un fichier plus petit ou un autre format.`);
  }
}

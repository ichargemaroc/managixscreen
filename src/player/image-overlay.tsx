import { useEffect, useState } from 'react';
import { FixedImage } from '@/components/fixed-image';
import { cachedMedia } from './cache';
import { overlayItem, type Content } from './protocol';

export function PlayerImageOverlay({ content, native }: { content: Content; native: boolean }) {
  const [source, setSource] = useState('');
  const item = overlayItem(content);
  useEffect(() => {
    let live = true; let url = ''; setSource('');
    if (item) void cachedMedia(content, item).then(blob => {
      if (!live || !blob) return;
      url = URL.createObjectURL(blob); setSource(url);
    }).catch(() => {});
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [item?.media.id, item?.media.size]);
  return content.image_overlay ? <FixedImage url={source} settings={content.image_overlay.settings} native={native} rotation={content.display_rotation ?? 0} /> : null;
}
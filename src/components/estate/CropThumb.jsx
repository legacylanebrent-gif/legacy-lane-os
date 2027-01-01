import React, { useEffect, useRef } from 'react';

/** Small preview of one boxed area of a photo. */
export default function CropThumb({ url, box }) {
  const ref = useRef(null);

  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      const canvas = ref.current;
      if (!canvas) return;
      const area = box || { x: 0, y: 0, w: 1, h: 1 };
      const width = area.w * image.naturalWidth;
      const height = area.h * image.naturalHeight;
      const scale = 128 / Math.max(width, height);
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      canvas.getContext('2d').drawImage(image, area.x * image.naturalWidth, area.y * image.naturalHeight, width, height, 0, 0, canvas.width, canvas.height);
    };
    image.src = url;
  }, [url, box?.x, box?.y, box?.w, box?.h]);

  return <canvas ref={ref} className="w-16 h-16 object-contain rounded bg-slate-100" />;
}
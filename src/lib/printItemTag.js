// 2" x 3-1/8" label (50 x 80 mm), drawn at twice the printer's resolution.
const W = 800;
const H = 1280;

export const isPhone = () => window.matchMedia('(pointer: coarse)').matches;

function wrap(ctx, text, maxWidth, maxLines) {
  const lines = [''];
  for (const word of String(text || '').split(/\s+/)) {
    const next = `${lines[lines.length - 1]} ${word}`.trim();
    if (ctx.measureText(next).width <= maxWidth || !lines[lines.length - 1]) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] += '…';
  }
  return lines;
}

export async function drawLabel({ qr, title, price, note }) {
  const img = new Image();
  img.src = qr;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 60, 40, 680, 680);
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';
  ctx.font = 'bold 60px Arial';
  wrap(ctx, title, W - 100, 3).forEach((line, i) => ctx.fillText(line, W / 2, 810 + i * 74, W - 100));
  if (price > 0) {
    ctx.font = 'bold 140px Arial';
    ctx.fillText(`$${Number(price).toFixed(2)}`, W / 2, 1150, W - 100);
  }
  if (note) {
    ctx.font = '36px Arial';
    ctx.fillText(note, W / 2, 1240, W - 100);
  }
  return canvas;
}

export async function labelFile(canvas, name) {
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  return new File([blob], `${name}.png`, { type: 'image/png' });
}

/** Opens the phone's share sheet for the label images, or downloads them. */
export async function shareLabelFiles(files) {
  if (navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  files.forEach(file => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
  });
}

/** Call before any await so the pop-up blocker allows it. */
export function openPrintWindow() {
  const w = window.open('', '_blank');
  if (!w) window.alert('Allow pop-ups to print labels.');
  return w;
}

/** Prints one label per page at label size. */
export function writeLabelPages(w, canvases) {
  w.document.write(`<!DOCTYPE html><html><head><title>Item labels</title><style>
    @page { size: 50mm 80mm; margin: 0; }
    body { margin: 0; }
    img { display: block; width: 50mm; height: 80mm; break-after: page; }
    img:last-child { break-after: auto; }
  </style></head><body onload="window.print()">${canvases.map(c => `<img src="${c.toDataURL()}" />`).join('')}</body></html>`);
  w.document.close();
}

/** Phones get a label image for the label printer's app; computers print at label size. */
export default async function printItemTag(tag) {
  const w = isPhone() ? null : openPrintWindow();
  if (!isPhone() && !w) return;
  const canvas = await drawLabel(tag);
  if (w) writeLabelPages(w, [canvas]);
  else await shareLabelFiles([await labelFile(canvas, 'item-label-2x3')]);
}
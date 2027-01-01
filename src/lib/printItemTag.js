// 2" x 3-1/8" label (50 x 80 mm), drawn at twice the printer's resolution.
const W = 800;
const H = 1280;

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

async function drawLabel({ qr, title, price }) {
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
  ctx.drawImage(img, 60, 60, 680, 680);
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';
  ctx.font = 'bold 60px Arial';
  wrap(ctx, title, W - 100, 3).forEach((line, i) => ctx.fillText(line, W / 2, 840 + i * 74, W - 100));
  if (price > 0) {
    ctx.font = 'bold 140px Arial';
    ctx.fillText(`$${Number(price).toFixed(2)}`, W / 2, 1190, W - 100);
  }
  return canvas;
}

/** Phones get a label image for the label printer's app; computers print at label size. */
export default async function printItemTag(tag) {
  const phone = window.matchMedia('(pointer: coarse)').matches;
  // Opened before any await so the pop-up blocker allows it.
  const w = phone ? null : window.open('', '_blank');
  if (!phone && !w) {
    window.alert('Allow pop-ups to print this tag.');
    return;
  }
  const canvas = await drawLabel(tag);

  if (w) {
    w.document.write(`<!DOCTYPE html><html><head><title>Item label</title><style>
      @page { size: 50mm 80mm; margin: 0; }
      body { margin: 0; }
      img { display: block; width: 50mm; height: 80mm; }
    </style></head><body><img src="${canvas.toDataURL()}" onload="window.print()" /></body></html>`);
    w.document.close();
    return;
  }

  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  const file = new File([blob], 'item-label-2x3.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  link.click();
}
const escapeHtml = s => String(s || '').replace(/[&<>"']/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Prints one item tag: QR code, title and original price. */
export default function printItemTag({ qr, title, price }) {
  const w = window.open('', '_blank');
  if (!w) {
    window.alert('Allow pop-ups to print this tag.');
    return;
  }
  w.document.write(`<!DOCTYPE html><html><head><title>${escapeHtml(title)}</title><style>
    body { font-family: Arial, sans-serif; text-align: center; margin: 0; padding: 8mm; }
    img { width: 40mm; height: 40mm; }
    .title { font-size: 14px; font-weight: bold; margin: 2mm auto; max-width: 60mm; }
    .price { font-size: 20px; font-weight: bold; }
  </style></head><body onload="window.print()">
    <img src="${qr}" alt="QR code" />
    <div class="title">${escapeHtml(title)}</div>
    ${price > 0 ? `<div class="price">$${Number(price).toFixed(2)}</div>` : ''}
  </body></html>`);
  w.document.close();
}
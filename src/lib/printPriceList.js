const escape = value => String(value ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Prints the pricing list from a hidden frame, once its pictures have loaded. */
export function printPriceList(rows, saleName) {
  // Browsers suggest the page title as the PDF file name.
  const fileName = saleName || 'Pricing list';
  const pageTitle = document.title;
  const body = rows.map(({ photo, number, indent, price }) => `
    <tr>
      <td>${number}</td>
      <td style="padding-left:${indent ? 28 : 6}px"><img src="${escape(photo.thumbnail_url || photo.url)}"></td>
      <td style="padding-left:${indent ? 16 : 6}px">${escape(photo.name || 'Untitled item')}</td>
      <td>${price > 0 ? `$${escape(price)}` : ''}</td>
    </tr>`).join('');

  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
  document.body.appendChild(frame);
  frame.contentWindow.onafterprint = () => {
    document.title = pageTitle;
    frame.remove();
  };
  const doc = frame.contentDocument;
  doc.open();
  doc.write(`<!doctype html><html><head><title>${escape(fileName)}</title><style>
    body{font-family:Arial,sans-serif;font-size:12px}
    table{width:100%;border-collapse:collapse}
    th,td{border-bottom:1px solid #ccc;padding:4px 6px;text-align:left}
    tr{page-break-inside:avoid}
    img{width:48px;height:48px;object-fit:cover}
  </style></head><body><h2>Pricing list</h2>
  <table><thead><tr><th>#</th><th>Photo</th><th>Item</th><th>Price</th></tr></thead><tbody>${body}</tbody></table>
  </body></html>`);
  doc.close();

  const loaded = [...doc.images].map(img => img.complete || new Promise(done => { img.onload = done; img.onerror = done; }));
  Promise.all(loaded).then(() => {
    document.title = fileName;
    frame.contentWindow.focus();
    frame.contentWindow.print();
  });
}
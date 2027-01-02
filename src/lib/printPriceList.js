const escape = value => String(value ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Prints the pricing list from its own tab, once its pictures have loaded. */
export function printPriceList(rows, saleName) {
  // The PDF file name comes from the title of the top window, so a frame inside this page won't do.
  const fileName = saleName ? `${saleName} - Price List` : 'Price List';
  const body = rows.map(({ photo, number, indent, price }) => `
    <tr>
      <td>${number}</td>
      <td style="padding-left:${indent ? 28 : 6}px"><img src="${escape(photo.thumbnail_url || photo.url)}"></td>
      <td style="padding-left:${indent ? 16 : 6}px">${escape(photo.name || 'Untitled item')}</td>
      <td>${price > 0 ? `$${escape(price)}` : ''}</td>
    </tr>`).join('');

  const tab = window.open('', '_blank');
  if (!tab) {
    window.alert('Allow pop-ups for this site to print the pricing list.');
    return;
  }
  tab.onafterprint = () => tab.close();
  const doc = tab.document;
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
    tab.focus();
    tab.print();
  });
}
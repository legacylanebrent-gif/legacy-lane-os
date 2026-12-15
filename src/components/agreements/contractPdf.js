import { jsPDF } from 'jspdf';

// STANDARD CONTRACT PDF. Prints the frozen contract wording of that version —
// never live records — so a reprinted copy matches what was signed.

export function downloadContractPdf(contract) {
  const s = contract.snapshot || {};
  const body = s.contract_text || '';
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const M = 56;
  const W = 483;
  const BOTTOM = 780;
  let y = 0;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(`ESTATE SALE CONTRACT — version ${contract.version}`, M, 52);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `${contract.finalized_at ? `Finalized ${new Date(contract.finalized_at).toLocaleDateString()}` : 'Draft'}${contract.accepted_at ? ` · Signed ${new Date(contract.accepted_at).toLocaleDateString()}${contract.accepted_by ? ` by ${contract.accepted_by}` : ''}` : ''}`,
    M, 68,
  );
  y = 92;

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);

  body.split('\n').forEach((para) => {
    if (!para.trim()) { y += 7; return; }
    doc.splitTextToSize(para, W).forEach((line) => {
      if (y > BOTTOM) { doc.addPage(); y = 56; }
      doc.text(line, M, y);
      y += 13;
    });
  });

  const client = (s.client?.name || '').replace(/\s+/g, '_');
  doc.save(`contract-v${contract.version}${client ? `-${client}` : ''}.pdf`);
}
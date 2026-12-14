import { toCanvas } from 'html-to-image';
import { jsPDF } from 'jspdf';

export async function renderReportPdf(pages: HTMLElement[]) {
  if (!pages.length) throw new Error('Report nemá žádné stránky.');
  await document.fonts.ready;
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  for (const [index, page] of pages.entries()) {
    const overflow = Array.from(page.querySelectorAll('.free-content-box')).some(
      box => box.scrollHeight > box.clientHeight + 3 || box.scrollWidth > box.clientWidth + 3,
    );
    if (overflow) throw new Error(`Na straně ${index + 1} přesahuje obsah blok. Před exportem jej zvětšete.`);
    // Offscreen pages are made visible for the capture.
    const previous = page.style.visibility;
    page.style.visibility = 'visible';
    try {
      const canvas = await toCanvas(page, {
        backgroundColor: '#fff',
        pixelRatio: 2,
        style: { boxShadow: 'none' },
        filter: node => !node.classList?.contains('no-print') && !node.classList?.contains('recharts-tooltip-wrapper'),
      });
      if (index) pdf.addPage();
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 210, 297);
    } finally {
      page.style.visibility = previous;
    }
  }
  return pdf;
}

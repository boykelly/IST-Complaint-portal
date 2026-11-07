import { jsPDF } from 'jspdf';
import { Complaint, InstitutionalSettings } from '../types.ts';
import { ATU_CREST_BASE64 } from './atuLogoData.ts';

export function generateOfficialComplaintPDF(params: {
  complaint: Complaint;
  settings: InstitutionalSettings;
  includeTrackingCode?: boolean; // Only true for student receipt
  trackingCode?: string;
}) {
  const { complaint, settings, includeTrackingCode, trackingCode } = params;
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  // Header Box / Institutional Heading
  doc.setFillColor(0, 33, 71); // #002147 Navy
  doc.rect(margin, y, contentWidth, 24, 'F');

  // Official ATU Crest Shield Emblem
  try {
    doc.addImage(ATU_CREST_BASE64, 'PNG', margin + 3.5, y + 2.5, 19, 19);
  } catch {
    // Ignore if canvas/image decoding isn't available
  }

  // Gold accent bar
  doc.setFillColor(212, 175, 55); // #D4AF37 Gold
  doc.rect(margin, y + 24, contentWidth, 1.5, 'F');

  const textCenterX = margin + 24 + (contentWidth - 24) / 2;

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.text(
    settings.institution_name || 'ACCRA TECHNICAL UNIVERSITY',
    textCenterX,
    y + 8,
    { align: 'center' }
  );

  doc.setFontSize(9.5);
  doc.setTextColor(253, 230, 138); // amber-200
  doc.text(
    settings.department_name || 'INFORMATION SYSTEMS AND TECHNOLOGY DEPARTMENT',
    textCenterX,
    y + 14,
    { align: 'center' }
  );

  doc.setFontSize(8.5);
  doc.setTextColor(226, 232, 240);
  doc.text("STUDENT'S COMPLAINT FORM", textCenterX, y + 20, { align: 'center' });

  y += 32;

  // Reference and Date Strip
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentWidth, 14, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('Complaint Reference No:', margin + 4, y + 6);
  doc.setFontSize(11);
  doc.setTextColor(0, 33, 71);
  doc.text(complaint.reference, margin + 48, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Date Filed: ${new Date(complaint.createdAt).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })}`,
    contentWidth + margin - 4,
    y + 6,
    { align: 'right' }
  );

  doc.setFont('helvetica', 'bold');
  doc.text('Status:', margin + 4, y + 11);
  doc.setFont('helvetica', 'normal');
  doc.text(complaint.status, margin + 20, y + 11);

  if (includeTrackingCode && trackingCode) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(180, 83, 9); // amber-700
    doc.text(`Tracking Code: ${trackingCode}`, contentWidth + margin - 4, y + 11, {
      align: 'right',
    });
  }

  y += 18;

  // Section A Heading
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentWidth, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('SECTION A — TO BE COMPLETED BY STUDENT', margin + 3, y + 5);

  y += 10;

  // 2-column Student Info Table
  const drawRow = (
    label1: string,
    val1: string,
    label2?: string,
    val2?: string,
    rowH = 7
  ) => {
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + rowH, margin + contentWidth, y + rowH);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(label1, margin + 2, y + 5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(val1 || '—', margin + 36, y + 5);

    if (label2) {
      const mid = margin + contentWidth / 2;
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(71, 85, 105);
      doc.text(label2, mid + 2, y + 5);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      doc.text(val2 || '—', mid + 34, y + 5);
    }
    y += rowH;
  };

  drawRow('1. Name of Student:', complaint.studentName, '2. Index Number:', complaint.indexNumber);
  drawRow('3. Phone Number:', complaint.phoneNumber, '4. Email Address:', complaint.email || '—');
  drawRow('5. Programme:', complaint.programme || '—', '6. Department:', complaint.department || 'Information Systems');
  drawRow('7. Course Code:', complaint.courseCode || 'N/A', '8. Course Title:', complaint.courseTitle || 'N/A');
  drawRow('9. Academic Level:', complaint.academicYearLevel, '10. Semester:', complaint.semester);

  y += 4;

  // Nature of Complaint Checkbox Block
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentWidth, 18, 1, 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Nature of Complaint (Checkboxes):', margin + 3, y + 5);

  const natureKeys = complaint.natures ? complaint.natures.map((n) => n.key) : [];
  const hasContAss = natureKeys.includes('CONT_ASS');
  const hasMidSem = natureKeys.includes('MIDSEM');
  const hasEndSem = natureKeys.includes('END_OF_SEM');
  const hasOthers = natureKeys.includes('OTHERS') || complaint.isOthersSelected;

  const drawCheckbox = (label: string, checked: boolean, xPos: number, yPos: number) => {
    doc.setDrawColor(71, 85, 105);
    doc.rect(xPos, yPos, 3.5, 3.5);
    if (checked) {
      doc.setFillColor(0, 33, 71);
      doc.rect(xPos + 0.7, yPos + 0.7, 2.1, 2.1, 'F');
    }
    doc.setFont('helvetica', checked ? 'bold' : 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(15, 23, 42);
    doc.text(label, xPos + 5, yPos + 2.8);
  };

  drawCheckbox('[ CONT. ASS. ] Continuous Assessment', hasContAss, margin + 4, y + 8.5);
  drawCheckbox('[ MIDSEM. ] Mid-Semester Exam', hasMidSem, margin + 64, y + 8.5);
  drawCheckbox('[ END OF SEM. ] End of Semester', hasEndSem, margin + 120, y + 8.5);

  drawCheckbox('[ OTHERS ] Other type of complaint', hasOthers, margin + 4, y + 14);
  if (hasOthers && complaint.othersSpecification) {
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Specified: "${complaint.othersSpecification}"`,
      margin + 64,
      y + 14 + 2.5
    );
  }

  y += 22;

  // Statement of Complaint Box
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentWidth, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Statement of Complaint:', margin + 3, y + 4.5);

  y += 8;

  // Multiline statement text
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);

  const splitText = doc.splitTextToSize(complaint.statement, contentWidth - 6);
  const textHeight = splitText.length * 4.2;

  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, y, contentWidth, Math.max(textHeight + 6, 26));
  doc.text(splitText, margin + 3, y + 5);

  y += Math.max(textHeight + 10, 30);

  // Section B / Official Department Processing Space
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentWidth, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('SECTION B — FOR OFFICIAL DEPARTMENTAL USE ONLY', margin + 3, y + 4.5);

  y += 8;

  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, y, contentWidth, 24);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Reviewing Officer Remarks / Resolution Action Taken:', margin + 3, y + 5);

  doc.line(margin + 3, y + 17, margin + 55, y + 17);
  doc.text('Head of Department / Secretary Signature', margin + 3, y + 21);

  doc.line(margin + contentWidth - 45, y + 17, margin + contentWidth - 3, y + 17);
  doc.text('Departmental Date Stamp', margin + contentWidth - 45, y + 21);

  // Footer note
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Official Record — Accra Technical University | IST Complaint Portal | Reference: ${complaint.reference}`,
    pageWidth / 2,
    285,
    { align: 'center' }
  );

  return doc;
}

export function printComplaintDocument(params: {
  complaint: Complaint;
  settings: InstitutionalSettings;
  trackingCode?: string;
}) {
  const doc = generateOfficialComplaintPDF(params);
  doc.autoPrint();
  const blobUrl = doc.output('bloburl');
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.bottom = '0';
  iframe.style.right = '0';
  iframe.src = blobUrl.toString();
  document.body.appendChild(iframe);
}

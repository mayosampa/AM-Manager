import { Player } from '../types';
import { DailyPlan, PlannedExercise } from '../components/TrainingPlanner';
import {
  drawPdfContinuationHeader,
  drawPdfFooter,
  drawPdfHeader,
  drawPdfKpiStrip,
  drawPdfStatusPill,
  drawSectionBanner,
  ensureSpace,
  hideCellTextForPill,
  preparePdfHeaderAssets,
  sanitizePdfText,
  type PdfKpiItem,
} from './pdfHeaderHelper';
import {
  PDF_COLORS,
  PDF_FOOTER_SPACE,
  PDF_MARGIN_X,
  PDF_PILL_PALETTE,
  getCompactTableStyles,
  pruneEmptyColumns,
  sanitizePdfRow,
  sanitizePdfRows,
  type PdfPillTone,
  type PrunableColumnDef,
} from './pdfTheme';
import {
  getEffectiveSessionPhases,
  getPhaseTheme,
  renderExerciseBoardDiagramDataUrl,
  summarizeExerciseMaterial,
  summarizeSessionMaterial,
} from '../features/planner/domain/sessionPlanUtils';

export function buildAttendanceWhatsappText(params: {
  dayHeader: string;
  rosterPlayers: Player[];
  absentIds: string[];
}): string {
  const { dayHeader, rosterPlayers, absentIds } = params;
  const absentSet = new Set(absentIds || []);
  const attendees = rosterPlayers.filter(p => !absentSet.has(p.id));
  const absentees = rosterPlayers.filter(p => absentSet.has(p.id));

  const attendeesStr = attendees.length > 0 ? attendees.map(p => p.name).join(', ') : 'Ninguno';
  const absenteesStr = absentees.length > 0 ? absentees.map(p => p.name).join(', ') : 'Ninguno';

  return [
    `📅 Entrenamiento - ${dayHeader}`,
    `✅ ASISTENTES (${attendees.length}): ${attendeesStr}`,
    `❌ AUSENTES (${absentees.length}): ${absenteesStr}`,
  ].join('\n');
}

export function buildFullSessionWhatsappText(params: {
  dayHeader: string;
  teamName: string;
  dayPlan: DailyPlan;
  rosterPlayers: Player[];
}): string {
  const { dayHeader, teamName, dayPlan, rosterPlayers } = params;
  const dynamicPhases = getEffectiveSessionPhases(dayPlan);
  const exercises = dynamicPhases.flatMap(p => p.exercises);
  const totalMinutes = exercises.reduce((acc, ex) => acc + (ex.duration || 0), 0);
  const absentSet = new Set(dayPlan.absentPlayers || []);
  const attendeesCount = rosterPlayers.filter(p => !absentSet.has(p.id)).length;
  const lines: string[] = [
    `⚽ *HOJA DE SESIÓN — ${teamName.toUpperCase()}*`,
    `📅 ${dayHeader}${dayPlan.sessionTitle ? ` · ${dayPlan.sessionTitle}` : ''}`,
    `⏱️ Duración: ${totalMinutes} min | ⚡ Intensidad: ${dayPlan.intensity || 'Media'} | 👥 Efectivos: ${attendeesCount}/${rosterPlayers.length}`,
  ];
  if (dayPlan.primaryObjective) lines.push(`🎯 Obj. Principal: ${dayPlan.primaryObjective}`);
  if (dayPlan.secondaryObjective) lines.push(`🎯 Obj. Secundario: ${dayPlan.secondaryObjective}`);
  const mat = dayPlan.material || summarizeSessionMaterial(exercises);
  if (mat) lines.push(`🧰 Material: ${mat}`);

  dynamicPhases.forEach((phase, phaseIdx) => {
    const phaseEx = phase.exercises || [];
    const phaseMin = phaseEx.reduce((acc, ex) => acc + (ex.duration || 0), 0);
    lines.push('', `*🔹 Fase ${phaseIdx + 1}: ${phase.title}* (${phaseMin} min)`);
    if (phaseEx.length === 0) {
      lines.push(`   (Sin tareas asignadas)`);
      return;
    }
    phaseEx.forEach((ex, idx) => {
      const meta = [
        `${ex.duration || 0}'`,
        ex.dimensions ? `Espacio: ${ex.dimensions}` : '',
        ex.playersCount ? `Jug: ${ex.playersCount}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
      lines.push(`${idx + 1}. *${ex.title}* (${meta})`);
      if (ex.objective) lines.push(`   ↳ Obj: ${ex.objective}`);
      if (ex.notes) lines.push(`   ↳ ${ex.notes}`);
    });
  });

  if (dayPlan.notes) {
    lines.push('', `📝 *Observaciones:* ${dayPlan.notes}`);
  }
  return lines.join('\n');
}

export async function exportSessionSheetPDF(params: {
  dayHeader: string;
  dateKey: string;
  teamName: string;
  teamShieldUrl?: string;
  dayPlan: DailyPlan;
  rosterPlayers: Player[];
  mapCategory: (cat: string) => string;
}): Promise<void> {
  const [{ default: jsPDF }, autoTableModule, assets] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    preparePdfHeaderAssets(params.teamShieldUrl, params.teamName),
  ]);
  const autoTable = (autoTableModule as any).default || autoTableModule;

  const { dayHeader, dateKey, teamName, dayPlan, rosterPlayers, mapCategory } = params;
  const dynamicPhases = getEffectiveSessionPhases(dayPlan);
  const exercises: PlannedExercise[] = dynamicPhases.flatMap(p => p.exercises);
  const absentSet = new Set(dayPlan.absentPlayers || []);
  const attendees = rosterPlayers.filter(p => !absentSet.has(p.id));
  const absentees = rosterPlayers.filter(p => absentSet.has(p.id));
  const totalMinutes = exercises.reduce((acc, ex) => acc + (ex.duration || 0), 0);
  const effectiveMaterial = (dayPlan.material || '').trim() || summarizeSessionMaterial(exercises);
  const intensity = dayPlan.intensity || 'Media';
  const sessionTitle = (dayPlan.sessionTitle || '').trim() || `Sesión de Entrenamiento · ${dayHeader}`;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const innerW = pageWidth - PDF_MARGIN_X * 2;

  let cursorY = drawPdfHeader(doc, {
    teamName,
    teamShield: assets.teamShield,
    amLogoDataUrl: assets.amLogoDataUrl,
    reportTitle: `HOJA DE SESIÓN · ${dayHeader.toUpperCase()}`,
    subtitle: `${sessionTitle} · Intensidad ${intensity}`,
    dateStr: dateKey,
    heightMm: 25,
  });

  const kpis: PdfKpiItem[] = [
    { label: 'Duración Total', value: `${totalMinutes} min`, tone: 'emerald' },
    { label: 'Nº Tareas', value: `${exercises.length} (${dynamicPhases.length} fases)`, tone: 'neutral' },
    { label: 'Asistentes', value: `${attendees.length} / ${rosterPlayers.length}`, tone: 'blue' },
    { label: 'Ausentes / Bajas', value: String(absentees.length), tone: absentees.length > 0 ? 'amber' : 'neutral' },
  ];
  cursorY = drawPdfKpiStrip(doc, cursorY, kpis);

  const metaCols: PrunableColumnDef[] = [
    { key: 'primary', header: 'Objetivo Principal', halign: 'left' },
    { key: 'secondary', header: 'Objetivo Secundario', halign: 'left' },
    { key: 'material', header: 'Material', width: 46, halign: 'left' },
    { key: 'intensity', header: 'Intensidad', width: 24, halign: 'center' },
  ];
  const prunedMeta = pruneEmptyColumns(
    metaCols,
    [[
      dayPlan.primaryObjective?.trim() || 'Consolidar principios tácticos del microciclo semanal.',
      dayPlan.secondaryObjective?.trim() || '',
      effectiveMaterial || '',
      intensity,
    ]],
    { alwaysKeep: ['primary', 'intensity'], tableWidthMm: innerW }
  );
  const intColIdx = prunedMeta.columnIndexByKey.intensity;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, bottom: PDF_FOOTER_SPACE },
    ...getCompactTableStyles({ variant: 'subtle', fontSize: 7.9, headFontSize: 7.5, cellPadding: { top: 1.6, right: 2.2, bottom: 1.6, left: 2.2 } }),
    head: [prunedMeta.head],
    body: prunedMeta.body,
    columnStyles: prunedMeta.columnStyles,
    willDrawCell: (data: any) => {
      if (data.section === 'body' && data.column.index === intColIdx) hideCellTextForPill(data);
    },
    didDrawCell: (data: any) => {
      if (data.section === 'body' && data.column.index === intColIdx) {
        const txt = String(data.cell.__pillOriginalText || data.cell.raw || 'Media');
        const tone: PdfPillTone = /alta/i.test(txt) ? 'rose' : /baja/i.test(txt) ? 'emerald' : 'amber';
        drawPdfStatusPill(doc, data.cell, txt, tone);
      }
    },
  });

  cursorY = ((doc as any).lastAutoTable?.finalY || cursorY + 14) + 2.5;

  const attCols: PrunableColumnDef[] = [
    { key: 'present', header: `Asistentes (${attendees.length})`, halign: 'left' },
    { key: 'absent', header: `Ausentes (${absentees.length})`, width: 64, halign: 'left' },
  ];
  const prunedAtt = pruneEmptyColumns(
    attCols,
    [[
      attendees.length > 0 ? attendees.map(p => `${p.number ? `#${p.number} ` : ''}${p.name}`).join(', ') : 'Ninguno',
      absentees.length > 0 ? absentees.map(p => `${p.number ? `#${p.number} ` : ''}${p.name}`).join(', ') : '',
    ]],
    { alwaysKeep: ['present'], tableWidthMm: innerW }
  );

  autoTable(doc, {
    startY: cursorY,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, bottom: PDF_FOOTER_SPACE },
    ...getCompactTableStyles({ variant: 'subtle', fontSize: 7.7, headFontSize: 7.4, cellPadding: { top: 1.5, right: 2.2, bottom: 1.5, left: 2.2 } }),
    head: [prunedAtt.head],
    body: prunedAtt.body,
    columnStyles: prunedAtt.columnStyles,
  });

  cursorY = ((doc as any).lastAutoTable?.finalY || cursorY + 14) + 5;

  for (let pIdx = 0; pIdx < dynamicPhases.length; pIdx++) {
    const phase = dynamicPhases[pIdx];
    const phaseExercises = phase.exercises || [];
    const phaseMinutes = phaseExercises.reduce((acc, ex) => acc + (ex.duration || 0), 0);
    const theme = getPhaseTheme(phase.colorAccent);

    cursorY = ensureSpace(doc, cursorY, 32, { title: 'HOJA DE SESIÓN', teamName });

    const [r, g, b] = theme.pdfColor;
    doc.setFillColor(r, g, b);
    doc.roundedRect(PDF_MARGIN_X, cursorY, innerW, 6.2, 1.3, 1.3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...PDF_COLORS.WHITE);
    doc.text(sanitizePdfText(phase.title.toUpperCase()), PDF_MARGIN_X + 3, cursorY + 4.3);
    doc.setFontSize(7.6);
    doc.text(
      sanitizePdfText(`${phaseExercises.length} ${phaseExercises.length === 1 ? 'tarea' : 'tareas'} · ${phaseMinutes} min`),
      pageWidth - PDF_MARGIN_X - 3,
      cursorY + 4.3,
      { align: 'right' }
    );
    cursorY += 8;

    if (phaseExercises.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(...PDF_COLORS.SLATE_500);
      doc.text('Sin tareas asignadas en esta fase.', PDF_MARGIN_X + 3, cursorY + 2.5);
      cursorY += 6;
      continue;
    }

    for (let idx = 0; idx < phaseExercises.length; idx++) {
      const ex = phaseExercises[idx];
      const diagramDataUrl = renderExerciseBoardDiagramDataUrl(ex);
      const exMat = summarizeExerciseMaterial(ex);
      const descText = sanitizePdfText((ex.notes || '').trim() || 'Sin consignas adicionales registradas.');
      const objText = sanitizePdfText((ex.objective || '').trim());

      const textColWidth = diagramDataUrl ? innerW - 54 : innerW - 8;
      const wrappedDesc = doc.splitTextToSize(descText, textColWidth);
      const wrappedObj = objText ? doc.splitTextToSize(`Objetivo: ${objText}`, textColWidth) : [];
      const minCardH = diagramDataUrl ? 34 : 21;
      const cardH = Math.max(minCardH, 16 + (wrappedDesc.length + wrappedObj.length) * 3.5);

      cursorY = ensureSpace(doc, cursorY, cardH + 2, { title: 'HOJA DE SESIÓN', teamName });

      doc.setFillColor(...PDF_COLORS.SLATE_50);
      doc.setDrawColor(...PDF_COLORS.SLATE_200);
      doc.setLineWidth(0.25);
      doc.roundedRect(PDF_MARGIN_X, cursorY, innerW, cardH, 1.8, 1.8, 'FD');

      let textX = PDF_MARGIN_X + 3.5;
      if (diagramDataUrl) {
        try {
          doc.addImage(diagramDataUrl, 'PNG', PDF_MARGIN_X + 2.5, cursorY + 2.5, 45, 29);
          textX = PDF_MARGIN_X + 51;
        } catch {
          textX = PDF_MARGIN_X + 3.5;
        }
      }

      const catLabel = sanitizePdfText(mapCategory(ex.category || 'Otros'));
      const durLabel = `${ex.duration || 0} min`;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      const durW = doc.getTextWidth(durLabel) + 4.5;
      const catW = doc.getTextWidth(catLabel) + 4.5;
      const rightEdge = pageWidth - PDF_MARGIN_X - 2.5;

      // Pill Duración (slate) y Categoría (emerald) alineadas a la derecha
      doc.setFillColor(...PDF_PILL_PALETTE.slate.bg);
      doc.setDrawColor(...PDF_PILL_PALETTE.slate.border);
      doc.roundedRect(rightEdge - durW, cursorY + 2.5, durW, 4.4, 2.2, 2.2, 'FD');
      doc.setTextColor(...PDF_PILL_PALETTE.slate.text);
      doc.text(durLabel, rightEdge - durW / 2, cursorY + 5.4, { align: 'center' });

      const catX = rightEdge - durW - 1.5 - catW;
      doc.setFillColor(...PDF_PILL_PALETTE.emerald.bg);
      doc.setDrawColor(...PDF_PILL_PALETTE.emerald.border);
      doc.roundedRect(catX, cursorY + 2.5, catW, 4.4, 2.2, 2.2, 'FD');
      doc.setTextColor(...PDF_PILL_PALETTE.emerald.text);
      doc.text(catLabel, catX + catW / 2, cursorY + 5.4, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      doc.setTextColor(...PDF_COLORS.SLATE_900);
      const titleMaxW = Math.max(40, catX - textX - 2);
      const titleLine = doc.splitTextToSize(sanitizePdfText(`${idx + 1}. ${ex.title || 'Tarea de Entrenamiento'}`), titleMaxW)[0];
      doc.text(titleLine, textX, cursorY + 5.8);

      const extraMeta = sanitizePdfText(
        [
          ex.dimensions ? `Espacio: ${ex.dimensions}` : '',
          ex.playersCount ? `Jugadores: ${ex.playersCount}` : '',
          ex.time ? `Hora: ${ex.time}` : '',
          exMat ? `Material: ${exMat}` : '',
        ]
          .filter(Boolean)
          .join(' · ')
      );

      let innerY = cursorY + 10.0;
      if (extraMeta) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.4);
        doc.setTextColor(...PDF_COLORS.SLATE_500);
        const wrappedExtra = doc.splitTextToSize(extraMeta, pageWidth - PDF_MARGIN_X - 3 - textX);
        doc.text(wrappedExtra, textX, innerY);
        innerY += wrappedExtra.length * 3.2 + 1;
      }

      if (wrappedObj.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.8);
        doc.setTextColor(...PDF_COLORS.BRAND_EMERALD);
        doc.text(wrappedObj, textX, innerY);
        innerY += wrappedObj.length * 3.4 + 0.8;
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.9);
      doc.setTextColor(...PDF_COLORS.SLATE_700);
      doc.text(wrappedDesc, textX, innerY);

      cursorY += cardH + 2.6;
    }
    cursorY += 1.5;
  }

  if (dayPlan.notes && dayPlan.notes.trim()) {
    cursorY = drawSectionBanner(doc, cursorY, 'Observaciones y Consignas Generales', pageWidth, PDF_MARGIN_X, {
      variant: 'slate',
      minContentAfterMm: 16,
      continuationTitle: 'HOJA DE SESIÓN',
      teamName,
    });
    autoTable(doc, {
      startY: cursorY,
      margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, bottom: PDF_FOOTER_SPACE },
      ...getCompactTableStyles({ variant: 'subtle', fontSize: 8.1, cellPadding: { top: 2.0, right: 2.5, bottom: 2.0, left: 2.5 } }),
      body: sanitizePdfRows([[dayPlan.notes.trim()]]),
    });
  }

  drawPdfFooter(doc, teamName);
  doc.save(`Hoja_Sesion_${dateKey}.pdf`);
}

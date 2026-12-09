import { Player } from '../types';
import { DailyPlan, PlannedExercise } from '../components/TrainingPlanner';
import {
  drawPdfContinuationHeader,
  drawPdfFooter,
  drawPdfHeader,
  preparePdfHeaderAssets,
  sanitizePdfText,
} from './pdfHeaderHelper';
import {
  PDF_COLORS,
  PDF_FOOTER_SPACE,
  PDF_MARGIN_X,
  getPrimaryTableStyles,
  getSubtleTableStyles,
  sanitizePdfRow,
  sanitizePdfRows,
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
  const pageHeight = doc.internal.pageSize.getHeight();
  const innerW = pageWidth - PDF_MARGIN_X * 2;

  let cursorY = drawPdfHeader(doc, {
    teamName,
    teamShield: assets.teamShield,
    amLogoDataUrl: assets.amLogoDataUrl,
    reportTitle: `HOJA DE SESIÓN · ${dayHeader.toUpperCase()}`,
    subtitle: `${sessionTitle} · ${totalMinutes} min · ${exercises.length} tareas · Intensidad ${intensity}`,
    dateStr: dateKey,
  });

  autoTable(doc, {
    startY: cursorY,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, bottom: PDF_FOOTER_SPACE },
    head: [sanitizePdfRow(['Título / Microciclo', 'Duración Total', 'Intensidad / RPE', 'Asistencia Prevista'])],
    body: sanitizePdfRows([[
      sessionTitle,
      `${totalMinutes} min (${exercises.length} tareas · ${dynamicPhases.length} fases)`,
      intensity,
      `${attendees.length} / ${rosterPlayers.length} jugadores (${absentees.length} bajas)`,
    ]]),
    ...getSubtleTableStyles({ fontSize: 8.5, cellPadding: 3 }),
  });

  cursorY = ((doc as any).lastAutoTable?.finalY || cursorY + 18) + 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, bottom: PDF_FOOTER_SPACE },
    head: [sanitizePdfRow(['Objetivo Principal', 'Objetivo Secundario', 'Material Total Necesario'])],
    body: sanitizePdfRows([[
      dayPlan.primaryObjective?.trim() || 'Consolidar principios tácticos del microciclo semanal.',
      dayPlan.secondaryObjective?.trim() || 'Activación condicional, ritmo de circulación y balón parado.',
      effectiveMaterial,
    ]]),
    ...getPrimaryTableStyles({ fontSize: 8.5, cellPadding: 3 }),
    columnStyles: {
      0: { cellWidth: 62 },
      1: { cellWidth: 62 },
      2: { cellWidth: 62 },
    },
  });

  cursorY = ((doc as any).lastAutoTable?.finalY || cursorY + 18) + 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, bottom: PDF_FOOTER_SPACE },
    head: [sanitizePdfRow([`Jugadores Asistentes (${attendees.length})`, `Ausentes / Bajas (${absentees.length})`])],
    body: sanitizePdfRows([[
      attendees.length > 0 ? attendees.map(p => `${p.number ? `#${p.number} ` : ''}${p.name}`).join(', ') : 'Ninguno',
      absentees.length > 0 ? absentees.map(p => `${p.number ? `#${p.number} ` : ''}${p.name}`).join(', ') : 'Sin bajas registradas',
    ]]),
    ...getSubtleTableStyles({ fontSize: 8, cellPadding: 3 }),
    columnStyles: {
      0: { cellWidth: 120 },
      1: { cellWidth: 66 },
    },
  });

  cursorY = ((doc as any).lastAutoTable?.finalY || cursorY + 18) + 7;

  for (let pIdx = 0; pIdx < dynamicPhases.length; pIdx++) {
    const phase = dynamicPhases[pIdx];
    const phaseExercises = phase.exercises || [];
    const phaseMinutes = phaseExercises.reduce((acc, ex) => acc + (ex.duration || 0), 0);
    const theme = getPhaseTheme(phase.colorAccent);

    if (cursorY + 30 > pageHeight - PDF_FOOTER_SPACE) {
      doc.addPage();
      cursorY = drawPdfContinuationHeader(doc, 'HOJA DE SESIÓN', teamName);
    }

    const [r, g, b] = theme.pdfColor;
    doc.setFillColor(r, g, b);
    doc.roundedRect(PDF_MARGIN_X, cursorY, innerW, 7.5, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...PDF_COLORS.WHITE);
    doc.text(sanitizePdfText(phase.title.toUpperCase()), PDF_MARGIN_X + 3, cursorY + 5.1);
    doc.setFontSize(8.5);
    doc.text(
      sanitizePdfText(`${phaseExercises.length} ${phaseExercises.length === 1 ? 'tarea' : 'tareas'} · ${phaseMinutes} min`),
      pageWidth - PDF_MARGIN_X - 3,
      cursorY + 5.1,
      { align: 'right' }
    );
    cursorY += 10;

    if (phaseExercises.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(...PDF_COLORS.SLATE_500);
      doc.text('Sin tareas asignadas en esta fase.', PDF_MARGIN_X + 3, cursorY + 3);
      cursorY += 8;
      continue;
    }

    for (let idx = 0; idx < phaseExercises.length; idx++) {
      const ex = phaseExercises[idx];
      const diagramDataUrl = renderExerciseBoardDiagramDataUrl(ex);
      const exMat = summarizeExerciseMaterial(ex);
      const descText = sanitizePdfText((ex.notes || '').trim() || 'Sin consignas adicionales registradas.');
      const objText = sanitizePdfText((ex.objective || '').trim());

      const textColWidth = diagramDataUrl ? innerW - 60 : innerW - 8;
      const wrappedDesc = doc.splitTextToSize(descText, textColWidth);
      const wrappedObj = objText ? doc.splitTextToSize(`Objetivo: ${objText}`, textColWidth) : [];
      const textLinesCount = wrappedDesc.length + wrappedObj.length;
      const minCardH = diagramDataUrl ? 40 : 24;
      const cardH = Math.max(minCardH, 18 + textLinesCount * 3.8);

      if (cursorY + cardH > pageHeight - PDF_FOOTER_SPACE) {
        doc.addPage();
        cursorY = drawPdfContinuationHeader(doc, 'HOJA DE SESIÓN', teamName);
      }

      doc.setFillColor(...PDF_COLORS.SLATE_50);
      doc.setDrawColor(...PDF_COLORS.SLATE_200);
      doc.setLineWidth(0.3);
      doc.roundedRect(PDF_MARGIN_X, cursorY, innerW, cardH, 2, 2, 'FD');

      let textX = PDF_MARGIN_X + 4;
      if (diagramDataUrl) {
        try {
          doc.addImage(diagramDataUrl, 'PNG', PDF_MARGIN_X + 3, cursorY + 3, 52, 34);
          textX = PDF_MARGIN_X + 59;
        } catch {
          textX = PDF_MARGIN_X + 4;
        }
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...PDF_COLORS.SLATE_900);
      doc.text(sanitizePdfText(`${idx + 1}. ${ex.title || 'Tarea de Entrenamiento'}`), textX, cursorY + 6.5);

      const pills = sanitizePdfText(
        [
          `Categoría: ${mapCategory(ex.category || 'Otros')}`,
          `Duración: ${ex.duration || 0} min`,
          ex.dimensions ? `Espacio: ${ex.dimensions}` : '',
          ex.playersCount ? `Jugadores: ${ex.playersCount}` : '',
          ex.time ? `Hora: ${ex.time}` : '',
          exMat ? `Material: ${exMat}` : '',
        ]
          .filter(Boolean)
          .join(' · ')
      );

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(...PDF_COLORS.SLATE_500);
      const wrappedPills = doc.splitTextToSize(pills, pageWidth - PDF_MARGIN_X - 3 - textX);
      doc.text(wrappedPills, textX, cursorY + 11.2);

      let innerY = cursorY + 11.2 + wrappedPills.length * 3.5 + 1.5;

      if (wrappedObj.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.2);
        doc.setTextColor(...PDF_COLORS.BRAND_EMERALD);
        doc.text(wrappedObj, textX, innerY);
        innerY += wrappedObj.length * 3.7 + 1;
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(...PDF_COLORS.SLATE_700);
      doc.text(wrappedDesc, textX, innerY);

      cursorY += cardH + 3.5;
    }
    cursorY += 2;
  }

  if (dayPlan.notes && dayPlan.notes.trim()) {
    if (cursorY + 26 > pageHeight - PDF_FOOTER_SPACE) {
      doc.addPage();
      cursorY = drawPdfContinuationHeader(doc, 'HOJA DE SESIÓN', teamName);
    }
    autoTable(doc, {
      startY: cursorY + 2,
      margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, bottom: PDF_FOOTER_SPACE },
      head: [sanitizePdfRow(['Observaciones y Consignas Generales del Cuerpo Técnico'])],
      body: sanitizePdfRows([[dayPlan.notes.trim()]]),
      ...getSubtleTableStyles({ fontSize: 8.5, cellPadding: 3.5 }),
    });
  }

  drawPdfFooter(doc, teamName);
  doc.save(`Hoja_Sesion_${dateKey}.pdf`);
}

import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { Player } from '../types';
import { TeamSettings } from '../context/TeamContext';
import { DailyPlan } from '../components/TrainingPlanner';
import { isActiveRoster } from '../features/squad/domain/availability';
import {
  drawPdfContinuationHeader,
  drawPdfFooter,
  drawPdfHeader,
  drawPdfKpiStrip,
  drawPdfStatusPill,
  drawSectionBanner,
  hideCellTextForPill,
  preparePdfHeaderAssets,
  type PdfKpiItem,
} from './pdfHeaderHelper';
import {
  PDF_FOOTER_SPACE,
  PDF_MARGIN_X,
  getCompactTableStyles,
  pruneEmptyColumns,
  type PdfPillTone,
  type PrunableColumnDef,
} from './pdfTheme';

export type AttendanceReportMode = 'weekly' | 'monthly' | 'general';

export interface PlayerSessionStatus {
  dateString: string;
  formattedDate: string;
  dayOfWeek: string;
  status: 'present' | 'absent';
}

export interface PlayerAttendanceRecord {
  player: Player;
  totalSessions: number;
  presentCount: number;
  absentCount: number;
  attendancePercentage: number;
  sessionDatesDetail: PlayerSessionStatus[];
}

export interface EvaluatedSessionDate {
  dateString: string;
  formattedDate: string;
  dayOfWeek: string;
  dayNumber: string;
}

export interface AttendanceReportData {
  mode: AttendanceReportMode;
  dateRangeLabel: string;
  referenceDate: Date;
  totalEvaluatedSessions: number;
  evaluatedDates: EvaluatedSessionDate[];
  playerRecords: PlayerAttendanceRecord[];
  averageAttendancePercentage: number;
  perfectAttendanceCount: number;
}

export function calculateAttendanceReport(
  players: Player[],
  seasonPlan: Record<string, DailyPlan>,
  mode: AttendanceReportMode,
  referenceDate: Date,
  teamId?: string
): AttendanceReportData {
  const activePlayers = (players || []).filter(isActiveRoster);

  let startInterval: Date | null = null;
  let endInterval: Date | null = null;
  let dateRangeLabel = '';

  if (mode === 'weekly') {
    startInterval = startOfWeek(referenceDate, { weekStartsOn: 1 });
    endInterval = endOfWeek(referenceDate, { weekStartsOn: 1 });
    dateRangeLabel = `Semana del ${format(startInterval, "d 'de' MMMM", { locale: es })} al ${format(endInterval, "d 'de' MMMM yyyy", { locale: es })}`;
  } else if (mode === 'monthly') {
    startInterval = startOfMonth(referenceDate);
    endInterval = endOfMonth(referenceDate);
    dateRangeLabel = format(referenceDate, "MMMM 'de' yyyy", { locale: es }).replace(/^\w/, c => c.toUpperCase());
  } else {
    dateRangeLabel = 'Temporada Completa (Historial General)';
  }

  const planEntries = Object.entries(seasonPlan || {});
  const evaluatedDatesMap = new Map<string, DailyPlan>();

  for (const [dateKey, dayPlan] of planEntries) {
    if (!dayPlan) continue;
    if (teamId && dayPlan.teamId && dayPlan.teamId !== teamId) continue;
    if (dayPlan.isMatchDay || dayPlan.type === 'match') continue;
    if (dayPlan.isRestDay || dayPlan.type === 'rest') continue;

    const isTraining = dayPlan.type === 'training' ||
      (Array.isArray(dayPlan.plannedExercises) && dayPlan.plannedExercises.length > 0) ||
      (Array.isArray(dayPlan.attendedPlayers) && dayPlan.attendedPlayers.length > 0) ||
      (Array.isArray(dayPlan.absentPlayers) && dayPlan.absentPlayers.length > 0);

    if (!isTraining) continue;

    let parsed: Date;
    try {
      parsed = parseISO(dateKey);
      if (isNaN(parsed.getTime())) continue;
    } catch {
      continue;
    }

    if (startInterval && endInterval) {
      if (!isWithinInterval(parsed, { start: startInterval, end: endInterval })) {
        continue;
      }
    }

    evaluatedDatesMap.set(dateKey, dayPlan);
  }

  const sortedDateKeys = Array.from(evaluatedDatesMap.keys()).sort((a, b) => a.localeCompare(b));

  const evaluatedDates: EvaluatedSessionDate[] = sortedDateKeys.map(dateKey => {
    const d = parseISO(dateKey);
    return {
      dateString: dateKey,
      formattedDate: format(d, 'd/MM', { locale: es }),
      dayOfWeek: format(d, 'EEE', { locale: es }).replace('.', '').toUpperCase(),
      dayNumber: format(d, 'd', { locale: es }),
    };
  });

  const totalEvaluatedSessions = evaluatedDates.length;

  const playerRecords: PlayerAttendanceRecord[] = activePlayers.map(player => {
    let presentCount = 0;
    let absentCount = 0;
    const sessionDatesDetail: PlayerSessionStatus[] = [];

    for (const sessionDate of evaluatedDates) {
      const dayPlan = evaluatedDatesMap.get(sessionDate.dateString)!;
      let isPresent = true;

      if (Array.isArray(dayPlan.attendedPlayers)) {
        isPresent = dayPlan.attendedPlayers.includes(player.id);
      } else if (Array.isArray(dayPlan.absentPlayers)) {
        isPresent = !dayPlan.absentPlayers.includes(player.id);
      }

      if (isPresent) presentCount++;
      else absentCount++;

      sessionDatesDetail.push({
        dateString: sessionDate.dateString,
        formattedDate: sessionDate.formattedDate,
        dayOfWeek: sessionDate.dayOfWeek,
        status: isPresent ? 'present' : 'absent',
      });
    }

    const attendancePercentage = totalEvaluatedSessions > 0
      ? Math.round((presentCount / totalEvaluatedSessions) * 100)
      : 100;

    return {
      player,
      totalSessions: totalEvaluatedSessions,
      presentCount,
      absentCount,
      attendancePercentage,
      sessionDatesDetail,
    };
  });

  playerRecords.sort((a, b) => {
    if (b.attendancePercentage !== a.attendancePercentage) {
      return b.attendancePercentage - a.attendancePercentage;
    }
    const numA = parseInt(String(a.player.number || '999'), 10);
    const numB = parseInt(String(b.player.number || '999'), 10);
    if (!isNaN(numA) && !isNaN(numB) && numA !== numB) return numA - numB;
    return a.player.name.localeCompare(b.player.name);
  });

  const totalPercentages = playerRecords.reduce((acc, p) => acc + p.attendancePercentage, 0);
  const averageAttendancePercentage = playerRecords.length > 0
    ? Math.round(totalPercentages / playerRecords.length)
    : 0;

  const perfectAttendanceCount = playerRecords.filter(p => p.attendancePercentage === 100 && totalEvaluatedSessions > 0).length;

  return {
    mode,
    dateRangeLabel,
    referenceDate,
    totalEvaluatedSessions,
    evaluatedDates,
    playerRecords,
    averageAttendancePercentage,
    perfectAttendanceCount,
  };
}

/**
 * Generates an official A4 Landscape attendance report in PDF format using light editorial design.
 */
export async function exportAttendanceReportPdf(
  reportData: AttendanceReportData,
  activeTeamName: string,
  teamSettings?: TeamSettings
): Promise<void> {
  const [{ default: jsPDF }, autoTableModule, assets] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    preparePdfHeaderAssets(teamSettings?.crestUrl, activeTeamName),
  ]);
  const autoTable = (autoTableModule as any).default || autoTableModule;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const modeTitle = reportData.mode === 'weekly' ? 'SEMANAL' : reportData.mode === 'monthly' ? 'MENSUAL' : 'GENERAL DE TEMPORADA';

  let y = drawPdfHeader(doc, {
    teamName: activeTeamName,
    teamShield: assets.teamShield,
    amLogoDataUrl: assets.amLogoDataUrl,
    reportTitle: `INFORME DE ASISTENCIA · ${modeTitle}`,
    subtitle: `Registro de sesiones y asistencia de plantilla`,
    heightMm: 25,
  });

  const avgPct = reportData.averageAttendancePercentage;
  const kpis: PdfKpiItem[] = [
    { label: 'Sesiones Evaluadas', value: String(reportData.totalEvaluatedSessions), tone: 'neutral' },
    { label: '% Asistencia Media', value: `${avgPct}%`, tone: avgPct >= 80 ? 'emerald' : avgPct >= 50 ? 'amber' : 'rose' },
    { label: '100% Asistencia', value: `${reportData.perfectAttendanceCount} jug.`, tone: 'emerald' },
    { label: 'Periodo Analizado', value: reportData.dateRangeLabel, tone: 'blue' },
  ];
  y = drawPdfKpiStrip(doc, y, kpis);

  y = drawSectionBanner(doc, y, 'Desglose de Asistencia por Jugador', pageW, PDF_MARGIN_X, {
    rightText: `${reportData.playerRecords.length} jugadores`,
    variant: 'emerald',
    minContentAfterMm: 22,
    continuationTitle: `INFORME DE ASISTENCIA (${reportData.dateRangeLabel})`,
    teamName: activeTeamName,
  });

  const includeDateCols = reportData.evaluatedDates.length > 0 && reportData.evaluatedDates.length <= 14;
  const hasAnyReinforcement = reportData.playerRecords.some(rec =>
    Boolean(rec.player.originOrLicense && /juvenil|\bjuv\b|filial/i.test(rec.player.originOrLicense))
  );

  const columns: PrunableColumnDef[] = [
    { key: 'number', header: 'Dor.', width: 13, halign: 'center', fontStyle: 'bold' },
    { key: 'name', header: 'Jugador', halign: 'left', fontStyle: 'bold' },
    { key: 'position', header: 'Pos.', width: 18, halign: 'center' },
    { key: 'license', header: 'Ficha', width: 22, halign: 'center' },
    { key: 'attended', header: 'Asist.', width: 18, halign: 'center' },
    { key: 'absent', header: 'Faltas', width: 15, halign: 'center' },
    { key: 'pct', header: '% Asist.', width: 21, halign: 'center' },
    ...(includeDateCols
      ? reportData.evaluatedDates.map(d => ({
          key: `date_${d.dateString}`,
          header: `${d.dayOfWeek} ${d.dayNumber}`,
          width: 11.5,
          halign: 'center' as const,
        }))
      : []),
  ];

  const rawRows = reportData.playerRecords.map(rec => {
    const isJuv = Boolean(rec.player.originOrLicense && /juvenil|\bjuv\b|filial/i.test(rec.player.originOrLicense));
    const row: Array<string | number> = [
      rec.player.number !== undefined ? `#${rec.player.number}` : '-',
      rec.player.name,
      rec.player.position || '-',
      hasAnyReinforcement && isJuv ? 'Refuerzo' : '-',
      `${rec.presentCount} / ${rec.totalSessions}`,
      String(rec.absentCount),
      `${rec.attendancePercentage}%`,
    ];
    if (includeDateCols) {
      for (const d of reportData.evaluatedDates) {
        const sessionDetail = rec.sessionDatesDetail.find(s => s.dateString === d.dateString);
        row.push(sessionDetail?.status === 'present' ? 'SI' : 'NO');
      }
    }
    return row;
  });

  const pruned = pruneEmptyColumns(columns, rawRows, {
    alwaysKeep: ['number', 'name', 'attended', 'absent', 'pct'],
    tableWidthMm: pageW - PDF_MARGIN_X * 2,
  });

  const nameColIdx = pruned.columnIndexByKey.name ?? 1;
  const licenseColIdx = pruned.columnIndexByKey.license;
  const pctColIdx = pruned.columnIndexByKey.pct;
  const dateColIndices = new Set<number>(
    includeDateCols
      ? reportData.evaluatedDates
          .map(d => pruned.columnIndexByKey[`date_${d.dateString}`])
          .filter(i => i !== undefined)
      : []
  );

  autoTable(doc, {
    startY: y,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, top: 16, bottom: PDF_FOOTER_SPACE },
    showHead: 'everyPage',
    ...getCompactTableStyles({ fontSize: 7.7, headFontSize: 7.4, cellPadding: { top: 1.5, right: 1.8, bottom: 1.5, left: 1.8 } }),
    head: [pruned.head],
    body: pruned.body,
    columnStyles: pruned.columnStyles,
    willDrawPage: (data: any) => {
      if (data.pageNumber > 1) {
        drawPdfContinuationHeader(doc, `INFORME DE ASISTENCIA (${reportData.dateRangeLabel})`, activeTeamName);
      }
    },
    didParseCell: (data: any) => {
      if (data.section === 'head') {
        data.cell.styles.halign = data.column.index === nameColIdx ? 'left' : 'center';
      }
    },
    willDrawCell: (data: any) => {
      if (data.section !== 'body') return;
      if (
        data.column.index === pctColIdx ||
        (licenseColIdx !== undefined && data.column.index === licenseColIdx) ||
        dateColIndices.has(data.column.index)
      ) {
        hideCellTextForPill(data);
      }
    },
    didDrawCell: (data: any) => {
      if (data.section !== 'body') return;
      if (data.column.index === pctColIdx) {
        const txt = String(data.cell.__pillOriginalText || data.cell.raw || '0%');
        const val = parseInt(txt.replace('%', ''), 10);
        const tone: PdfPillTone = !isNaN(val) ? (val >= 80 ? 'emerald' : val >= 50 ? 'amber' : 'rose') : 'slate';
        drawPdfStatusPill(doc, data.cell, txt, tone);
      } else if (licenseColIdx !== undefined && data.column.index === licenseColIdx) {
        const txt = String(data.cell.__pillOriginalText || data.cell.raw || '-');
        drawPdfStatusPill(doc, data.cell, txt, txt === 'Refuerzo' ? 'blue' : 'slate');
      } else if (dateColIndices.has(data.column.index)) {
        const txt = String(data.cell.__pillOriginalText || data.cell.raw || '-');
        const tone: PdfPillTone = txt === 'SI' ? 'emerald' : txt === 'NO' ? 'rose' : 'slate';
        drawPdfStatusPill(doc, data.cell, txt, tone);
      }
    },
  });

  drawPdfFooter(doc, activeTeamName);
  const dateSlug = format(reportData.referenceDate, 'yyyy-MM-dd');
  doc.save(`informe-asistencia-${reportData.mode}-${dateSlug}.pdf`);
}

export async function exportAttendanceReportExcel(
  reportData: AttendanceReportData,
  _activeTeamName: string
): Promise<void> {
  const XLSX = await import('xlsx');

  const rows = reportData.playerRecords.map(rec => {
    const rowObj: Record<string, string | number> = {
      Dorsal: rec.player.number !== undefined ? rec.player.number : '-',
      Jugador: rec.player.name,
      Posición: rec.player.position || 'Jugador',
      Asistencias: rec.presentCount,
      'Sesiones Totales': rec.totalSessions,
      Faltas: rec.absentCount,
      '% Asistencia': `${rec.attendancePercentage}%`,
    };

    for (const d of reportData.evaluatedDates) {
      const sessionDetail = rec.sessionDatesDetail.find(s => s.dateString === d.dateString);
      const colName = `${d.dayOfWeek} ${d.dayNumber}`;
      rowObj[colName] = sessionDetail?.status === 'present' ? 'SÍ' : 'NO';
    }

    return rowObj;
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Control Asistencia');

  const dateSlug = format(reportData.referenceDate, 'yyyy-MM-dd');
  XLSX.writeFile(workbook, `informe-asistencia-${reportData.mode}-${dateSlug}.xlsx`);
}

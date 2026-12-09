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
  preparePdfHeaderAssets,
} from './pdfHeaderHelper';
import {
  PDF_COLORS,
  PDF_FOOTER_SPACE,
  PDF_MARGIN_X,
  getPrimaryTableStyles,
  sanitizePdfRow,
  sanitizePdfRows,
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
  const modeTitle = reportData.mode === 'weekly' ? 'SEMANAL' : reportData.mode === 'monthly' ? 'MENSUAL' : 'GENERAL DE TEMPORADA';

  const startY = drawPdfHeader(doc, {
    teamName: activeTeamName,
    teamShield: assets.teamShield,
    amLogoDataUrl: assets.amLogoDataUrl,
    reportTitle: `INFORME DE ASISTENCIA - ${modeTitle}`,
    subtitle: `Periodo: ${reportData.dateRangeLabel} · Sesiones: ${reportData.totalEvaluatedSessions} · Asistencia Media: ${reportData.averageAttendancePercentage}% · Plenos (100%): ${reportData.perfectAttendanceCount}`,
  });

  const tableHeaders: string[] = ['Dorsal', 'Jugador', 'Posición', 'Asistencias', 'Faltas', '% Asist.'];
  const includeDateCols = reportData.evaluatedDates.length > 0 && reportData.evaluatedDates.length <= 14;
  if (includeDateCols) {
    for (const d of reportData.evaluatedDates) {
      tableHeaders.push(`${d.dayOfWeek} ${d.dayNumber}`);
    }
  }

  const tableRows = reportData.playerRecords.map(rec => {
    const row: Array<string | number> = [
      rec.player.number !== undefined ? `#${rec.player.number}` : '-',
      rec.player.name,
      rec.player.position || 'Jugador',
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

  const baseStyles = getPrimaryTableStyles({ fontSize: 8, cellPadding: 2.2 });

  autoTable(doc, {
    startY,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, top: 18, bottom: PDF_FOOTER_SPACE },
    head: [sanitizePdfRow(tableHeaders)],
    body: sanitizePdfRows(tableRows),
    ...baseStyles,
    headStyles: {
      ...baseStyles.headStyles,
      halign: 'center',
    },
    willDrawPage: (data: any) => {
      if (data.pageNumber > 1) {
        drawPdfContinuationHeader(doc, `INFORME DE ASISTENCIA (${reportData.dateRangeLabel})`, activeTeamName);
      }
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 16, fontStyle: 'bold' },
      1: { halign: 'left', fontStyle: 'bold' },
      2: { halign: 'center', cellWidth: 26 },
      3: { halign: 'center', cellWidth: 24 },
      4: { halign: 'center', cellWidth: 18 },
      5: { halign: 'center', cellWidth: 22, fontStyle: 'bold' },
    },
    didParseCell: (data: any) => {
      if (data.section === 'body' && data.column.index === 5) {
        const val = parseInt(String(data.cell.raw || '').replace('%', ''), 10);
        if (!isNaN(val)) {
          data.cell.styles.textColor = val >= 80 ? PDF_COLORS.SUCCESS : val >= 50 ? PDF_COLORS.WARNING : PDF_COLORS.DANGER;
        }
      }
      if (data.section === 'body' && includeDateCols && data.column.index >= 6) {
        data.cell.styles.halign = 'center';
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fontSize = 8;
        if (data.cell.raw === 'SI') {
          data.cell.styles.textColor = PDF_COLORS.SUCCESS;
        } else if (data.cell.raw === 'NO') {
          data.cell.styles.textColor = PDF_COLORS.DANGER;
        }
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

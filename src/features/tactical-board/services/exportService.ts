/**
 * exportService.ts
 *
 * Pure async service functions for exporting the tactical board.
 * Both functions use dynamic imports so they only load when called,
 * keeping the initial bundle size unchanged.
 */

import { BoardToken, SavedScene, Team } from '../../../types';
import { ExerciseDTO } from '../../../infrastructure/database/db';
import {
  drawPdfContinuationHeader,
  drawPdfFooter,
  drawPdfHeader,
  drawPdfKpiStrip,
  preparePdfHeaderAssets,
  sanitizePdfText,
  type PdfKpiItem,
} from '../../../services/pdfHeaderHelper';
import { PDF_COLORS, PDF_FOOTER_SPACE } from '../../../services/pdfTheme';
import { cacheService } from '../../../services/cacheService';
import { renderTacticalThumbnail } from '../../../services/tacticalThumbnail';
import { resolveExercisePitchType } from '../utils/pitchGeometry';

export interface BoardPdfOptions {
  title?: string;
  category?: string;
  duration?: number;
  modality?: string;
  notes?: string;
  tokens?: BoardToken[];
}

/** Shared filter: exclude UI overlay elements from all captures */
const captureFilter = (node: Node): boolean => {
  if (node instanceof HTMLElement && node.dataset.exportExclude === 'true') {
    return false;
  }
  if (node instanceof SVGElement && node.getAttribute('data-export-exclude') === 'true') {
    return false;
  }
  return true;
};

const summarizeBoardTokens = (tokens: BoardToken[] = []): string => {
  if (!tokens || tokens.length === 0) return '';
  const counts: Record<string, number> = {};
  for (const t of tokens) {
    if (t.type === 'text') continue;
    counts[t.type] = (counts[t.type] || 0) + 1;
  }
  const labels: Record<string, string> = {
    player: 'Jugadores',
    ball: 'Balones',
    cone: 'Conos',
    'flat-cone': 'Chinos',
    pole: 'Picas',
    'pole-ground': 'Picas suelo',
    goal: 'Porterías',
    ladder: 'Escaleras',
    ring: 'Aros',
    'hurdle-high': 'Vallas altas',
    'hurdle-low': 'Vallas bajas',
    dummy: 'Siluetas',
    'medicine-ball': 'Balones med.',
    bench: 'Bancos',
    dumbbell: 'Mancuernas',
  };
  return Object.entries(counts)
    .filter(([, count]) => count > 0)
    .map(([type, count]) => `${labels[type] || type}: ${count}`)
    .join('   •   ');
};

/**
 * Captures the tactical board DOM element as a high-resolution PNG
 * and embeds it into an A4 landscape PDF along with exercise metadata and notes.
 */
export async function exportBoardToPDF(
  boardEl: HTMLElement,
  titleOrOptions: string | BoardPdfOptions = 'Pizarra Táctica'
): Promise<void> {
  const { toPng } = await import('html-to-image');
  const { jsPDF } = await import('jspdf');

  const opts: BoardPdfOptions =
    typeof titleOrOptions === 'string'
      ? { title: titleOrOptions }
      : titleOrOptions;

  const title = (opts.title || '').trim() || 'Pizarra Táctica';
  const notes = (opts.notes || '').trim();
  const category = (opts.category || '').trim();
  const duration = opts.duration && opts.duration > 0 ? `${opts.duration} min` : '';
  const modality = opts.modality && opts.modality !== 'Universal' ? opts.modality : (opts.modality === 'Universal' ? 'Universal' : '');
  const materialSummary = summarizeBoardTokens(opts.tokens);

  const dataUrl = await toPng(boardEl, {
    cacheBust: true,
    pixelRatio: 2,
    filter: captureFilter,
  });

  const img = new Image();
  img.src = dataUrl;
  await new Promise<void>((res) => { img.onload = () => res(); });

  const PAGE_W = 297;
  const PAGE_H = 210;
  const MARGIN = 12;

  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  const metaParts = [
    category ? `Categoría: ${category}` : '',
    duration ? `Duración: ${duration}` : '',
    modality ? `Modalidad: ${modality}` : '',
  ].filter(Boolean);

  const cachedTeamName = cacheService.get<Team[]>('teams', [])[0]?.name || 'Equipo';
  const assets = await preparePdfHeaderAssets(undefined, cachedTeamName);

  const headerBottom = drawPdfHeader(pdf, {
    teamName: cachedTeamName,
    teamShield: assets.teamShield,
    amLogoDataUrl: assets.amLogoDataUrl,
    reportTitle: `FICHA DE EJERCICIO · ${title}`,
    subtitle: metaParts.length > 0 ? metaParts.join(' · ') : 'Ficha Técnica de Ejercicio Táctico',
    heightMm: 24,
  });

  const playerTokensCount = (opts.tokens || []).filter(t => t.type === 'player').length;
  const kpis: PdfKpiItem[] = [
    ...(category ? [{ label: 'Categoría', value: category, tone: 'emerald' as const }] : []),
    ...(duration ? [{ label: 'Duración', value: duration, tone: 'blue' as const }] : []),
    ...(playerTokensCount > 0 ? [{ label: 'Jugadores en Pizarra', value: String(playerTokensCount), tone: 'neutral' as const }] : []),
    ...(modality ? [{ label: 'Formato', value: modality, tone: 'neutral' as const }] : []),
  ];
  const contentTop = kpis.length > 0 ? drawPdfKpiStrip(pdf, headerBottom, kpis) : headerBottom;

  const contentH = PAGE_H - contentTop - PDF_FOOTER_SPACE;
  const imgAspect = img.width / img.height;

  if (notes) {
    const GAP = 6;
    const NOTES_W = 92;
    const LEFT_W = PAGE_W - MARGIN * 2 - NOTES_W - GAP;
    const MATERIAL_BOX_H = materialSummary ? 14 : 0;
    const PITCH_MAX_H = contentH - (MATERIAL_BOX_H > 0 ? MATERIAL_BOX_H + 4 : 0);

    let drawW: number, drawH: number;
    if (imgAspect > LEFT_W / PITCH_MAX_H) {
      drawW = LEFT_W;
      drawH = LEFT_W / imgAspect;
    } else {
      drawH = PITCH_MAX_H;
      drawW = PITCH_MAX_H * imgAspect;
    }

    const pitchX = MARGIN + (LEFT_W - drawW) / 2;
    const pitchY = contentTop + (PITCH_MAX_H - drawH) / 2;

    pdf.setDrawColor(...PDF_COLORS.SLATE_200);
    pdf.setLineWidth(0.4);
    pdf.roundedRect(pitchX - 0.8, pitchY - 0.8, drawW + 1.6, drawH + 1.6, 2, 2, 'S');
    pdf.addImage(dataUrl, 'PNG', pitchX, pitchY, drawW, drawH);

    if (materialSummary) {
      const matY = contentTop + PITCH_MAX_H + 4;
      pdf.setFillColor(...PDF_COLORS.SLATE_50);
      pdf.setDrawColor(...PDF_COLORS.SLATE_200);
      pdf.roundedRect(MARGIN, matY, LEFT_W, MATERIAL_BOX_H, 2, 2, 'FD');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7.5);
      pdf.setTextColor(...PDF_COLORS.BRAND_EMERALD);
      pdf.text('MATERIAL Y JUGADORES EN PIZARRA:', MARGIN + 4, matY + 5.2);

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(...PDF_COLORS.SLATE_700);
      const matLines = pdf.splitTextToSize(sanitizePdfText(materialSummary), LEFT_W - 8);
      pdf.text(matLines.slice(0, 2), MARGIN + 4, matY + 10.2);
    }

    const notesX = MARGIN + LEFT_W + GAP;
    const notesY = contentTop;
    const notesCardH = contentH;

    const drawNotesCardShell = (topY: number, boxH: number, isContinuation = false) => {
      pdf.setFillColor(...PDF_COLORS.WHITE);
      pdf.setDrawColor(...PDF_COLORS.SLATE_200);
      pdf.setLineWidth(0.4);
      pdf.roundedRect(notesX, topY, NOTES_W, boxH, 2.5, 2.5, 'FD');

      pdf.setFillColor(...PDF_COLORS.SLATE_100);
      pdf.roundedRect(notesX, topY, NOTES_W, 10, 2.5, 2.5, 'F');
      pdf.rect(notesX, topY + 5, NOTES_W, 5, 'F');
      pdf.setDrawColor(...PDF_COLORS.SLATE_200);
      pdf.line(notesX, topY + 10, notesX + NOTES_W, topY + 10);

      pdf.setFillColor(...PDF_COLORS.BRAND_EMERALD);
      pdf.circle(notesX + 5, topY + 5, 1.4, 'F');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8.5);
      pdf.setTextColor(...PDF_COLORS.SLATE_900);
      pdf.text(
        isContinuation ? 'EXPLICACIÓN Y NOTAS (CONT.)' : 'EXPLICACIÓN Y NOTAS DEL EJERCICIO',
        notesX + 9,
        topY + 6.2
      );
    };

    drawNotesCardShell(notesY, notesCardH, false);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(...PDF_COLORS.SLATE_700);

    const textPadX = 4.5;
    const lineHeight = 4.5;
    const wrappedLines: string[] = pdf.splitTextToSize(sanitizePdfText(notes), NOTES_W - textPadX * 2);

    let cursorY = notesY + 15.5;
    const maxBottomY = notesY + notesCardH - 5;

    for (let i = 0; i < wrappedLines.length; i++) {
      if (cursorY + lineHeight > maxBottomY) {
        pdf.addPage('a4', 'landscape');
        const fullBoxY = drawPdfContinuationHeader(pdf, `${title} - Notas del Ejercicio`, cachedTeamName);
        const fullBoxH = PAGE_H - fullBoxY - PDF_FOOTER_SPACE;
        pdf.setFillColor(...PDF_COLORS.SLATE_50);
        pdf.setDrawColor(...PDF_COLORS.SLATE_200);
        pdf.roundedRect(MARGIN, fullBoxY, PAGE_W - MARGIN * 2, fullBoxH, 2.5, 2.5, 'FD');

        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(9.5);
        pdf.setTextColor(...PDF_COLORS.SLATE_700);

        const remainingText = wrappedLines.slice(i).join(' ');
        const wideLines = pdf.splitTextToSize(remainingText, PAGE_W - MARGIN * 2 - 12);
        pdf.text(wideLines, MARGIN + 6, fullBoxY + 8);
        break;
      }

      const line = wrappedLines[i];
      if (/^(•|-|\*)?\s*[A-ZÁÉÍÓÚÑ0-9\s/]{3,28}:/.test(line.trim())) {
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(...PDF_COLORS.SLATE_900);
      } else {
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(...PDF_COLORS.SLATE_700);
      }
      pdf.text(line, notesX + textPadX, cursorY);
      cursorY += lineHeight;
    }
  } else {
    const availW = PAGE_W - MARGIN * 2;
    const matH = materialSummary ? 11 : 0;
    const availH = contentH - (matH > 0 ? matH + 3 : 0);

    let drawW: number, drawH: number;
    if (imgAspect > availW / availH) {
      drawW = availW;
      drawH = availW / imgAspect;
    } else {
      drawH = availH;
      drawW = availH * imgAspect;
    }

    const offsetX = MARGIN + (availW - drawW) / 2;
    const offsetY = contentTop + (availH - drawH) / 2;

    pdf.addImage(dataUrl, 'PNG', offsetX, offsetY, drawW, drawH);

    if (materialSummary) {
      const matY = contentTop + availH + 3;
      pdf.setFillColor(...PDF_COLORS.SLATE_50);
      pdf.setDrawColor(...PDF_COLORS.SLATE_200);
      pdf.roundedRect(MARGIN, matY, availW, matH, 2, 2, 'FD');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8);
      pdf.setTextColor(...PDF_COLORS.SLATE_700);
      pdf.text(sanitizePdfText(`Material y Jugadores: ${materialSummary}`), MARGIN + 4, matY + 7);
    }
  }

  drawPdfFooter(pdf, cachedTeamName);
  const safeSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúñ]+/gi, '-')
    .replace(/^-+|-+$/g, '') || 'pizarra-tactica';

  pdf.save(`${safeSlug}-${Date.now()}.pdf`);
}

/**
 * Generates and downloads a landscape A4 PDF directly from an ExerciseDTO
 * (without needing the live TacticalBoard DOM element mounted).
 */
export async function exportExerciseToPDF(exercise: ExerciseDTO): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const firstState = exercise.scenes?.[0]?.state || exercise.frames?.[0]?.state || exercise.boardState;
  const pitchType = resolveExercisePitchType(exercise);
  const renderW = 960;
  const renderH = pitchType === 'half' ? 741 : 620;
  const dataUrl = renderTacticalThumbnail(firstState, {
    width: renderW,
    height: renderH,
    mimeType: 'image/png',
    quality: 0.92,
  });

  if (!dataUrl) {
    throw new Error('El ejercicio no contiene diagrama táctico para exportar a PDF.');
  }

  const title = (exercise.title || '').trim() || 'Ejercicio Táctico';
  const duration = exercise.duration || exercise.durationMin;
  const formatLabel = exercise.format || (exercise.modality && exercise.modality !== 'Universal' ? exercise.modality : 'Universal');
  const category = (exercise.category || '').trim();

  const sections: string[] = [];
  if (exercise.dimensions) sections.push(`ESPACIO: ${exercise.dimensions}`);
  if (exercise.playersCount) sections.push(`JUGADORES: ${exercise.playersCount}`);
  if (exercise.materials && exercise.materials.length > 0) {
    sections.push(`MATERIAL:\n• ${exercise.materials.join(', ')}`);
  }
  if (exercise.objectives && exercise.objectives.length > 0) {
    sections.push(`OBJETIVOS:\n${exercise.objectives.map(o => `• ${o}`).join('\n')}`);
  }
  if (exercise.description) {
    sections.push(`DESARROLLO:\n${exercise.description}`);
  }
  if (exercise.coachingPoints && exercise.coachingPoints.length > 0) {
    sections.push(`CONSIGNAS TÁCTICAS:\n${exercise.coachingPoints.map(c => `• ${c}`).join('\n')}`);
  }

  const notesText = sections.length > 0 ? sections.join('\n\n') : (exercise.notes || '').trim();
  const materialSummary = summarizeBoardTokens(firstState?.tokens || []);

  const PAGE_W = 297;
  const PAGE_H = 210;
  const MARGIN = 12;

  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const metaParts = [
    category ? `Categoría: ${category}` : '',
    duration ? `Duración: ${duration} min` : '',
    formatLabel ? `Formato: ${formatLabel}` : '',
    exercise.authorName ? `Autor: ${exercise.authorName}` : '',
  ].filter(Boolean);

  const cachedTeamName = cacheService.get<Team[]>('teams', [])[0]?.name || 'AM Manager';
  const assets = await preparePdfHeaderAssets(undefined, cachedTeamName);

  const headerBottom = drawPdfHeader(pdf, {
    teamName: cachedTeamName,
    teamShield: assets.teamShield,
    amLogoDataUrl: assets.amLogoDataUrl,
    reportTitle: `FICHA DE EJERCICIO · ${title}`,
    subtitle: metaParts.join(' · '),
    heightMm: 24,
  });

  const exPlayerTokens = (firstState?.tokens || []).filter(t => t.type === 'player').length;
  const playersKpi = exercise.playersCount || (exPlayerTokens > 0 ? String(exPlayerTokens) : '');
  const spaceOrFormat = [exercise.dimensions, formatLabel !== 'Universal' ? formatLabel : ''].filter(Boolean).join(' · ');
  const kpis: PdfKpiItem[] = [
    ...(category ? [{ label: 'Categoría', value: category, tone: 'emerald' as const }] : []),
    ...(duration ? [{ label: 'Duración', value: `${duration} min`, tone: 'blue' as const }] : []),
    ...(playersKpi ? [{ label: 'Jugadores', value: playersKpi, tone: 'neutral' as const }] : []),
    ...(spaceOrFormat ? [{ label: 'Espacio / Formato', value: spaceOrFormat, tone: 'neutral' as const }] : []),
  ];
  const contentTop = kpis.length > 0 ? drawPdfKpiStrip(pdf, headerBottom, kpis) : headerBottom;

  const contentH = PAGE_H - contentTop - PDF_FOOTER_SPACE;
  const imgAspect = renderW / renderH;

  if (notesText) {
    const GAP = 6;
    const NOTES_W = 96;
    const LEFT_W = PAGE_W - MARGIN * 2 - NOTES_W - GAP;
    const MATERIAL_BOX_H = materialSummary ? 14 : 0;
    const PITCH_MAX_H = contentH - (MATERIAL_BOX_H > 0 ? MATERIAL_BOX_H + 4 : 0);

    let drawW = LEFT_W;
    let drawH = LEFT_W / imgAspect;
    if (drawH > PITCH_MAX_H) {
      drawH = PITCH_MAX_H;
      drawW = PITCH_MAX_H * imgAspect;
    }

    const pitchX = MARGIN + (LEFT_W - drawW) / 2;
    const pitchY = contentTop + (PITCH_MAX_H - drawH) / 2;

    pdf.setDrawColor(...PDF_COLORS.SLATE_200);
    pdf.setLineWidth(0.4);
    pdf.roundedRect(pitchX - 0.8, pitchY - 0.8, drawW + 1.6, drawH + 1.6, 2, 2, 'S');
    pdf.addImage(dataUrl, 'PNG', pitchX, pitchY, drawW, drawH);

    if (materialSummary) {
      const matY = contentTop + PITCH_MAX_H + 4;
      pdf.setFillColor(...PDF_COLORS.SLATE_50);
      pdf.setDrawColor(...PDF_COLORS.SLATE_200);
      pdf.roundedRect(MARGIN, matY, LEFT_W, MATERIAL_BOX_H, 2, 2, 'FD');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7.5);
      pdf.setTextColor(...PDF_COLORS.BRAND_EMERALD);
      pdf.text('MATERIAL Y ELEMENTOS EN PIZARRA:', MARGIN + 4, matY + 5.2);

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(...PDF_COLORS.SLATE_700);
      const matLines = pdf.splitTextToSize(sanitizePdfText(materialSummary), LEFT_W - 8);
      pdf.text(matLines.slice(0, 2), MARGIN + 4, matY + 10.2);
    }

    const notesX = MARGIN + LEFT_W + GAP;
    const notesY = contentTop;
    const notesCardH = contentH;

    pdf.setFillColor(...PDF_COLORS.WHITE);
    pdf.setDrawColor(...PDF_COLORS.SLATE_200);
    pdf.setLineWidth(0.4);
    pdf.roundedRect(notesX, notesY, NOTES_W, notesCardH, 2.5, 2.5, 'FD');

    pdf.setFillColor(...PDF_COLORS.SLATE_100);
    pdf.roundedRect(notesX, notesY, NOTES_W, 10, 2.5, 2.5, 'F');
    pdf.rect(notesX, notesY + 5, NOTES_W, 5, 'F');
    pdf.setDrawColor(...PDF_COLORS.SLATE_200);
    pdf.line(notesX, notesY + 10, notesX + NOTES_W, notesY + 10);
    pdf.setFillColor(...PDF_COLORS.BRAND_EMERALD);
    pdf.circle(notesX + 5, notesY + 5, 1.4, 'F');

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    pdf.setTextColor(...PDF_COLORS.SLATE_900);
    pdf.text('DESCRIPCIÓN Y CONSIGNAS', notesX + 9, notesY + 6.2);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.8);
    pdf.setTextColor(...PDF_COLORS.SLATE_700);

    const textPadX = 4.5;
    const lineHeight = 4.3;
    const wrappedLines: string[] = pdf.splitTextToSize(sanitizePdfText(notesText), NOTES_W - textPadX * 2);
    let cursorY = notesY + 15.5;
    const maxBottomY = notesY + notesCardH - 4.5;

    for (let i = 0; i < wrappedLines.length; i++) {
      if (cursorY + lineHeight > maxBottomY) {
        pdf.addPage('a4', 'landscape');
        const fullBoxY = drawPdfContinuationHeader(pdf, `${title} - Consignas y Desarrollo`, cachedTeamName);
        const fullBoxH = PAGE_H - fullBoxY - PDF_FOOTER_SPACE;
        pdf.setFillColor(...PDF_COLORS.SLATE_50);
        pdf.setDrawColor(...PDF_COLORS.SLATE_200);
        pdf.roundedRect(MARGIN, fullBoxY, PAGE_W - MARGIN * 2, fullBoxH, 2.5, 2.5, 'FD');

        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(9.5);
        pdf.setTextColor(...PDF_COLORS.SLATE_700);
        const wideLines = pdf.splitTextToSize(wrappedLines.slice(i).join(' '), PAGE_W - MARGIN * 2 - 12);
        pdf.text(wideLines, MARGIN + 6, fullBoxY + 8);
        break;
      }
      const line = wrappedLines[i];
      if (/^(•|-|\*)?\s*[A-ZÁÉÍÓÚÑ0-9\s/]{3,28}:/.test(line.trim())) {
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(...PDF_COLORS.SLATE_900);
      } else {
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(...PDF_COLORS.SLATE_700);
      }
      pdf.text(line, notesX + textPadX, cursorY);
      cursorY += lineHeight;
    }
  } else {
    const availW = PAGE_W - MARGIN * 2;
    let drawW = availW;
    let drawH = availW / imgAspect;
    if (drawH > contentH) {
      drawH = contentH;
      drawW = contentH * imgAspect;
    }
    pdf.addImage(dataUrl, 'PNG', MARGIN + (availW - drawW) / 2, contentTop + (contentH - drawH) / 2, drawW, drawH);
  }

  drawPdfFooter(pdf, cachedTeamName);
  const safeSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúñ]+/gi, '-')
    .replace(/^-+|-+$/g, '') || 'ejercicio-tactico';

  pdf.save(`${safeSlug}-${Date.now()}.pdf`);
}

/**
 * Records the board animation as a WebM video using native MediaRecorder + Canvas APIs.
 * Frames are held for `holdDurationMs` then cross-faded over `transitionDurationMs`.
 */
export async function exportAnimationToVideo(
  boardEl: HTMLElement,
  scenes: SavedScene[],
  loadSceneFn: (scene: SavedScene) => void,
  holdDurationMs = 1000,
  onProgress?: (progress: number) => void,
  onBeforeCapture?: () => Promise<void>,
  transitionMs = 500
): Promise<void> {
  if (scenes.length < 2) {
    throw new Error('Se necesitan al menos 2 fotogramas para exportar un vídeo.');
  }

  const { toPng } = await import('html-to-image');

  const W = boardEl.offsetWidth * 2;
  const H = boardEl.offsetHeight * 2;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 });
  const chunks: Blob[] = [];

  recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
  const recordingStopped = new Promise<void>((res) => { recorder.onstop = () => res(); });

  const loadImg = (url: string): Promise<HTMLImageElement> =>
    new Promise((res) => {
      const img = new Image();
      img.onload = () => res(img);
      img.src = url;
    });

  const crossFade = (imgA: HTMLImageElement, imgB: HTMLImageElement, ms: number): Promise<void> =>
    new Promise((resolve) => {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min((now - start) / ms, 1);
        ctx.globalAlpha = 1;
        ctx.drawImage(imgA, 0, 0, W, H);
        ctx.globalAlpha = t;
        ctx.drawImage(imgB, 0, 0, W, H);
        ctx.globalAlpha = 1;
        if (t < 1) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });

  const hold = (img: HTMLImageElement, ms: number): Promise<void> =>
    new Promise((resolve) => {
      ctx.globalAlpha = 1;
      ctx.drawImage(img, 0, 0, W, H);
      setTimeout(resolve, ms);
    });

  recorder.start();

  const frameImgs: HTMLImageElement[] = [];

  for (let i = 0; i < scenes.length; i++) {
    loadSceneFn(scenes[i]);
    await new Promise<void>((res) => setTimeout(res, 80));

    if (onBeforeCapture) await onBeforeCapture();
    await new Promise<void>((res) => setTimeout(res, 40));

    const dataUrl = await toPng(boardEl, {
      cacheBust: true,
      pixelRatio: 2,
      filter: captureFilter,
    });
    frameImgs.push(await loadImg(dataUrl));
    onProgress?.((i + 1) / scenes.length * 0.5);
  }

  for (let i = 0; i < frameImgs.length; i++) {
    const img = frameImgs[i];
    const next = frameImgs[i + 1];

    await hold(img, holdDurationMs);

    if (next) {
      await crossFade(img, next, transitionMs);
    } else {
      await hold(img, holdDurationMs);
    }

    onProgress?.(0.5 + (i + 1) / frameImgs.length * 0.5);
  }

  recorder.stop();
  await recordingStopped;

  const blob = new Blob(chunks, { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `animacion-tactica-${Date.now()}.webm`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

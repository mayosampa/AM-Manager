import type { PitchType } from '../../../types';

/**
 * Normaliza cualquier modalidad/formato heredado (`'f11'`, `'f7'`, `'Universal'`, `'full_11'`, `undefined`, etc.)
 * a los dos modos canónicos de geometría de campo: `'full'` o `'half'`.
 */
export function normalizePitchType(raw: unknown): PitchType {
  return String(raw || '').toLowerCase() === 'half' ? 'half' : 'full';
}

export function resolveExercisePitchType(source: unknown): PitchType {
  if (!source || typeof source !== 'object') return 'full';
  const obj = source as Record<string, any>;
  if (obj.boardState?.pitchType) return normalizePitchType(obj.boardState.pitchType);
  if (Array.isArray(obj.scenes) && obj.scenes[0]?.state?.pitchType) {
    return normalizePitchType(obj.scenes[0].state.pitchType);
  }
  if (Array.isArray(obj.frames) && obj.frames[0]?.state?.pitchType) {
    return normalizePitchType(obj.frames[0].state.pitchType);
  }
  return normalizePitchType(obj.pitchType);
}

export function getPitchAspectRatio(pitchType: PitchType = 'full'): number {
  return pitchType === 'half' ? 68 / 52.5 : 105 / 68;
}

/**
 * Renderiza el césped y las líneas reglamentarias en Canvas 2D para miniaturas, PDF y vídeo `.mp4`,
 * compartiendo la misma geometría para `'full'` (105x68) y `'half'` (68x52.5 con portería arriba).
 */
export function drawCanvasPitch(
  ctx: CanvasRenderingContext2D,
  fx: number,
  fy: number,
  fw: number,
  fh: number,
  pitchType: PitchType = 'full'
): void {
  if (pitchType === 'half') {
    const stripes = 8;
    const stripeH = fh / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#14532d' : '#166534';
      ctx.fillRect(fx, fy + i * stripeH, fw, stripeH + 0.6);
    }

    const padX = Math.max(4, fw * 0.01);
    const padTop = Math.max(8, fh * 0.03);
    const padBottom = Math.max(4, fh * 0.012);
    const left = fx + padX;
    const top = fy + padTop;
    const pw = fw - padX * 2;
    const ph = fh - padTop - padBottom;
    const midX = left + pw / 2;
    const bottomY = top + ph;

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.84)';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
    ctx.lineWidth = Math.max(1.4, fw / 300);

    // Contorno exterior medio campo (línea de fondo arriba, bandas y línea de medio campo abajo)
    ctx.strokeRect(left, top, pw, ph);

    // Portería centrada arriba
    const goalW = pw * (7.32 / 68);
    const goalH = Math.max(5, padTop * 0.82);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(midX - goalW / 2, top - goalH, goalW, goalH);
    ctx.strokeRect(midX - goalW / 2, top - goalH, goalW, goalH);
    ctx.restore();

    // Arcos de córner superiores
    const cornerR = Math.max(4, pw * (1 / 68));
    ctx.beginPath();
    ctx.arc(left, top, cornerR, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(left + pw, top, cornerR, Math.PI / 2, Math.PI);
    ctx.stroke();

    // Área grande (40.32m x 16.5m) y área pequeña (18.32m x 5.5m)
    const boxW = pw * (40.32 / 68);
    const boxH = ph * (16.5 / 52.5);
    ctx.strokeRect(midX - boxW / 2, top, boxW, boxH);

    const gbW = pw * (18.32 / 68);
    const gbH = ph * (5.5 / 52.5);
    ctx.strokeRect(midX - gbW / 2, top, gbW, gbH);

    // Punto de penalti y semicírculo del área
    const spotY = top + ph * (11 / 52.5);
    const arcR = pw * (9.15 / 68);
    ctx.beginPath();
    ctx.arc(midX, spotY, Math.max(1.8, fw / 190), 0, Math.PI * 2);
    ctx.fill();

    const dyArc = top + boxH - spotY;
    const halfAngle = Math.acos(Math.min(0.995, Math.max(0, dyArc / arcR)));
    ctx.beginPath();
    ctx.arc(midX, spotY, arcR, Math.PI / 2 - halfAngle, Math.PI / 2 + halfAngle);
    ctx.stroke();

    // Línea de medio campo abajo con punto central y semicírculo superior
    ctx.beginPath();
    ctx.arc(midX, bottomY, Math.max(2, fw / 170), 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(midX, bottomY, arcR, Math.PI, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
    return;
  }

  // Modo Campo Completo ('full' 105:68) con márgenes compactos
  const stripes = 12;
  const stripeW = fw / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#14532d' : '#166534';
    ctx.fillRect(fx + i * stripeW, fy, stripeW + 0.6, fh);
  }

  const pad = Math.max(4, Math.round(fw * 0.015));
  const left = fx + pad;
  const top = fy + pad;
  const pw = fw - pad * 2;
  const ph = fh - pad * 2;
  const midX = left + pw / 2;
  const midY = top + ph / 2;

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.lineWidth = Math.max(1.3, fw / 300);

  ctx.strokeRect(left, top, pw, ph);
  ctx.beginPath();
  ctx.moveTo(midX, top);
  ctx.lineTo(midX, top + ph);
  ctx.stroke();

  const centerR = ph * 0.16;
  ctx.beginPath();
  ctx.arc(midX, midY, centerR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(midX, midY, Math.max(2, fw / 170), 0, Math.PI * 2);
  ctx.fill();

  const penW = pw * 0.157;
  const penH = ph * 0.59;
  const penY = top + (ph - penH) / 2;
  ctx.strokeRect(left, penY, penW, penH);
  ctx.strokeRect(left + pw - penW, penY, penW, penH);

  const gbW = pw * 0.052;
  const gbH = ph * 0.27;
  const gbY = top + (ph - gbH) / 2;
  ctx.strokeRect(left, gbY, gbW, gbH);
  ctx.strokeRect(left + pw - gbW, gbY, gbW, gbH);

  const penSpotOffset = pw * 0.105;
  const leftSpotX = left + penSpotOffset;
  const rightSpotX = left + pw - penSpotOffset;
  const dArc = left + penW - leftSpotX;
  const arcAngle = Math.acos(Math.min(0.99, Math.max(-0.99, dArc / centerR)));

  ctx.beginPath();
  ctx.arc(leftSpotX, midY, Math.max(1.6, fw / 190), 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(leftSpotX, midY, centerR, -arcAngle, arcAngle);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(rightSpotX, midY, Math.max(1.6, fw / 190), 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(rightSpotX, midY, centerR, Math.PI - arcAngle, Math.PI + arcAngle);
  ctx.stroke();

  const goalH = ph * 0.14;
  const goalY = top + (ph - goalH) / 2;
  const goalD = Math.max(4, pad * 0.72);
  ctx.strokeRect(left - goalD, goalY, goalD, goalH);
  ctx.strokeRect(left + pw, goalY, goalD, goalH);

  ctx.restore();
}

import type { PitchType } from '../../../types';

interface PitchLinesProps {
  pitchType?: PitchType;
}

export function PitchLines({ pitchType = 'full' }: PitchLinesProps) {
  if (pitchType === 'half') {
    return (
      <svg
        viewBox="0 0 68 52.5"
        className="absolute inset-0 w-full h-full pointer-events-none"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id="grass-stripes-half" width="68" height="13.125" patternUnits="userSpaceOnUse">
            <rect width="68" height="6.5625" fill="#15803d" />
            <rect y="6.5625" width="68" height="6.5625" fill="#16a34a" />
          </pattern>
        </defs>

        <rect width="68" height="52.5" fill="url(#grass-stripes-half)" />

        {/* Medio campo real ampliado con portería centrada arriba */}
        <g stroke="rgba(255,255,255,0.82)" strokeWidth="0.38" fill="none">
          {/* Portería centrada arriba */}
          <rect x="30.405" y="0.25" width="7.19" height="1.35" strokeWidth="0.42" fill="rgba(255,255,255,0.22)" />

          {/* Línea de fondo superior, bandas laterales y línea de medio campo inferior */}
          <rect x="0.6" y="1.6" width="66.8" height="50.3" />

          {/* Arcos de córner superiores */}
          <path d="M 1.6 1.6 A 1 1 0 0 1 0.6 2.6" />
          <path d="M 67.4 2.6 A 1 1 0 0 1 66.4 1.6" />

          {/* Área grande (40.32m x 16.5m) y área pequeña (18.32m x 5.5m) */}
          <rect x="14.195" y="1.6" width="39.61" height="15.81" />
          <rect x="25" y="1.6" width="18" height="5.27" />

          {/* Punto de penalti y semicírculo inferior del área */}
          <circle cx="34" cy="12.14" r="0.38" fill="rgba(255,255,255,0.85)" />
          <path d="M 41.28 17.41 A 8.99 8.99 0 0 1 26.72 17.41" />

          {/* Punto central y semicírculo central arriba de la línea de medio campo */}
          <circle cx="34" cy="51.9" r="0.38" fill="rgba(255,255,255,0.85)" />
          <path d="M 25.01 51.9 A 8.99 8.99 0 0 1 42.99 51.9" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 105 68"
      className="absolute inset-0 w-full h-full pointer-events-none"
      preserveAspectRatio="none"
    >
      <defs>
        <pattern id="grass-stripes" width="10.5" height="68" patternUnits="userSpaceOnUse">
          <rect width="5.25" height="68" fill="#15803d" />
          <rect x="5.25" width="5.25" height="68" fill="#16a34a" />
        </pattern>
      </defs>

      <rect width="105" height="68" fill="url(#grass-stripes)" />

      {/* Campo completo con márgenes exteriores mínimos */}
      <g stroke="rgba(255,255,255,0.78)" strokeWidth="0.45" fill="none">
        <rect x="0.8" y="0.6" width="103.4" height="66.8" />
        <path d="M 0.8 1.6 A 1 1 0 0 0 1.8 0.6" />
        <path d="M 103.2 0.6 A 1 1 0 0 0 104.2 1.6" />
        <path d="M 104.2 66.4 A 1 1 0 0 0 103.2 67.4" />
        <path d="M 1.8 67.4 A 1 1 0 0 0 0.8 66.4" />

        <line x1="52.5" y1="0.6" x2="52.5" y2="67.4" />
        <circle cx="52.5" cy="34" r="9.15" />
        <circle cx="52.5" cy="34" r="0.45" fill="rgba(255,255,255,0.78)" />

        <rect x="0.8" y="13.85" width="16.3" height="40.3" />
        <rect x="0.8" y="24.84" width="5.4" height="18.32" />
        <rect x="0.12" y="30.34" width="0.68" height="7.32" strokeWidth="0.45" fill="rgba(255,255,255,0.22)" />
        <path d="M 17.1 25.68 A 9.15 9.15 0 0 1 17.1 42.32" />
        <circle cx="11.65" cy="34" r="0.45" fill="rgba(255,255,255,0.78)" />

        <rect x="87.9" y="13.85" width="16.3" height="40.3" />
        <rect x="98.8" y="24.84" width="5.4" height="18.32" />
        <rect x="104.2" y="30.34" width="0.68" height="7.32" strokeWidth="0.45" fill="rgba(255,255,255,0.22)" />
        <path d="M 87.9 25.68 A 9.15 9.15 0 0 0 87.9 42.32" />
        <circle cx="93.35" cy="34" r="0.45" fill="rgba(255,255,255,0.78)" />
      </g>
    </svg>
  );
}

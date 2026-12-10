import { Goal, Grid, LayoutDashboard, LayoutPanelTop, Type, X } from 'lucide-react';

export const CUSTOM_PLAYER_COLORS = [
  { color: '#EF4444', name: 'Rojo' },
  { color: '#3B82F6', name: 'Azul' },
  { color: '#EAB308', name: 'Amarillo' },
  { color: '#10B981', name: 'Verde' },
  { color: '#F97316', name: 'Naranja' },
  { color: '#8B5CF6', name: 'Morado' },
  { color: '#18181B', name: 'Negro' },
  { color: '#F8FAFC', name: 'Blanco' },
];

export const ZONE_OVERLAYS = [
  { id: 'none', label: 'Sin Zonas', icon: X },
  { id: 'thirds', label: 'Tercios', icon: LayoutPanelTop },
  { id: 'quarters', label: 'Cuartos', icon: LayoutPanelTop },
  { id: '5-lanes', label: '5 Carriles', icon: LayoutDashboard },
  { id: 'position-play', label: 'Posición', icon: Grid },
  { id: 'zone-14', label: 'Zona 14', icon: Goal },
] as const;

export const MATERIAL_ITEMS = [
  {
    type: 'cone', label: 'Cono',
    icon: (
      <svg width="24" height="24" viewBox="0 0 100 100" fill="none">
        <polygon points="10,80 50,68 90,80 50,92" fill="#9a3412" stroke="#7c2d12" strokeWidth="3" />
        <path d="M 24 78 L 44 14 C 46 10, 54 10, 56 14 L 76 78 Q 50 86 24 78 Z" fill="#f97316" stroke="#ea580c" strokeWidth="2" />
        <path d="M 34 46 Q 50 50 66 46 L 63 36 Q 50 40 37 36 Z" fill="rgba(255,255,255,0.45)" />
        <ellipse cx="50" cy="14" rx="6" ry="2.5" fill="#7c2d12" />
      </svg>
    ),
  },
  {
    type: 'flat-cone', label: 'Chino',
    icon: (
      <svg width="24" height="24" viewBox="0 0 100 100" fill="none">
        <ellipse cx="50" cy="64" rx="42" ry="20" fill="#c2410c" />
        <path d="M 8,64 L 28,36 C 34,30 66,30 72,36 L 92,64 C 80,78 20,78 8,64 Z" fill="#f97316" stroke="#fdba74" strokeWidth="2" />
        <ellipse cx="50" cy="36" rx="18" ry="8" fill="#7c2d12" stroke="#fdba74" strokeWidth="2" />
        <ellipse cx="50" cy="37" rx="10" ry="4" fill="#09090b" />
      </svg>
    ),
  },
  {
    type: 'pole', label: 'Pica',
    icon: (
      <svg width="24" height="24" viewBox="0 0 40 48" fill="none">
        <ellipse cx="20" cy="43" rx="10" ry="4" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
        <rect x="19" y="38" width="2" height="5" fill="#94a3b8" />
        <rect x="17.5" y="4" width="5" height="35" rx="2.5" fill="#facc15" stroke="#ca8a04" strokeWidth="1" />
        <rect x="17.2" y="3" width="5.6" height="4" rx="1.5" fill="#ef4444" />
      </svg>
    ),
  },
  {
    type: 'pole-ground', label: 'Pica Suelo',
    icon: (
      <svg width="24" height="24" viewBox="0 0 56 24" fill="none">
        <rect x="5" y="9" width="46" height="6" rx="3" fill="#facc15" stroke="#ca8a04" strokeWidth="1.2" />
        <rect x="2" y="8" width="6" height="8" rx="2" fill="#ef4444" />
        <rect x="48" y="8" width="6" height="8" rx="2" fill="#334155" />
      </svg>
    ),
  },
  {
    type: 'goal', label: 'Portería',
    icon: (
      <svg width="26" height="22" viewBox="0 0 64 44" fill="none">
        <path d="M 8 36 L 14 10 L 50 10 L 56 36" fill="rgba(15,23,42,0.06)" stroke="#94a3b8" strokeWidth="2" />
        <path d="M 6 38 L 6 14 L 58 14 L 58 38" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    type: 'ladder', label: 'Escalera',
    icon: (
      <svg width="24" height="24" viewBox="0 0 40 48" fill="none">
        <rect x="8" y="3" width="3.5" height="42" rx="1" fill="#475569" />
        <rect x="28.5" y="3" width="3.5" height="42" rx="1" fill="#475569" />
        {[8, 16, 24, 32, 40].map(y => <rect key={y} x="9" y={y - 2} width="22" height="3.5" rx="1" fill="#facc15" />)}
      </svg>
    ),
  },
  {
    type: 'ring', label: 'Aro',
    icon: (
      <svg width="24" height="24" viewBox="0 0 40 40" fill="none">
        <circle cx="20" cy="20" r="14" stroke="#2563eb" strokeWidth="5" />
        <circle cx="20" cy="20" r="14" stroke="#60a5fa" strokeWidth="2.5" />
      </svg>
    ),
  },
  {
    type: 'hurdle-high', label: 'V. Alta',
    icon: (
      <svg width="24" height="24" viewBox="0 0 48 36" fill="none">
        <path d="M 4 32 L 10 26 L 16 31 M 44 32 L 38 26 L 32 31" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
        <path d="M 10 28 L 10 7 C 10 4.5, 12 3, 15 3 L 33 3 C 36 3, 38 4.5, 38 7 L 38 28" stroke="#f43f5e" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    type: 'hurdle-low', label: 'V. Baja',
    icon: (
      <svg width="24" height="24" viewBox="0 0 48 36" fill="none">
        <path d="M 4 30 L 10 25 L 16 29 M 44 30 L 38 25 L 32 29" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
        <path d="M 10 27 L 10 16 C 10 13.5, 12 12, 15 12 L 33 12 C 36 12, 38 13.5, 38 16 L 38 27" stroke="#fb923c" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    type: 'dummy', label: 'Silueta',
    icon: (
      <svg width="24" height="24" viewBox="0 0 100 110" fill="none">
        <ellipse cx="50" cy="98" rx="32" ry="7" fill="#334155" />
        <path d="M 28 84 L 24 44 C 24 34, 30 30, 39 29 L 39 25 C 34 23, 33 12, 40 7 C 45 3, 55 3, 60 7 C 67 12, 66 23, 61 25 L 61 29 C 70 30, 76 34, 76 44 L 72 84 Z" fill="#ef4444" stroke="#fca5a5" strokeWidth="3" />
      </svg>
    ),
  },
  {
    type: 'ball', label: 'Balón',
    icon: (
      <svg width="22" height="22" viewBox="0 0 100 100" fill="none">
        <circle cx="50" cy="50" r="44" fill="#f8fafc" stroke="#334155" strokeWidth="5" />
        <polygon points="50,26 72,42 64,68 36,68 28,42" fill="#0f172a" />
      </svg>
    ),
  },
  {
    type: 'medicine-ball', label: 'Med. Ball',
    icon: (
      <svg width="22" height="22" viewBox="0 0 100 100" fill="none">
        <circle cx="50" cy="50" r="44" fill="#1e293b" stroke="#64748b" strokeWidth="4" />
        <path d="M 18 24 Q 50 42 82 24 M 18 76 Q 50 58 82 76" stroke="#f97316" strokeWidth="4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    type: 'bench', label: 'Banco',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="8" width="20" height="5" rx="1" />
        <path d="M5 13v5M19 13v5M5 16h14" />
      </svg>
    ),
  },
  {
    type: 'dumbbell', label: 'Mancuerna',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 5v14M18 5v14M2 8v8M22 8v8M6 12h12" />
      </svg>
    ),
  },
  { type: 'text', label: 'Cuadro Texto', icon: <Type className="w-5 h-5 text-amber-600" /> },
] as const;

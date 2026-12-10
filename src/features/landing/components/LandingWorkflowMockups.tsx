import React from 'react';
import { ArrowRight, CheckCircle2, FileText, Play, Repeat, ShieldAlert, Trophy } from 'lucide-react';

export type WorkflowPillarId = 'board' | 'sessions' | 'live' | 'stats';

export const BoardPreviewMockup: React.FC = () => (
  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
      <div className="flex items-center gap-1 bg-white border border-slate-200 p-0.5 rounded-md font-semibold">
        <span className="px-2 py-0.5 rounded text-slate-500">Campo Completo</span>
        <span className="px-2 py-0.5 rounded bg-[#059669] text-white">Medio Campo</span>
      </div>
      <span className="font-mono text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
        Fotograma 3 / 4
      </span>
    </div>

    <svg viewBox="0 0 400 225" className="w-full rounded-lg border border-slate-300 bg-[#15803d] shadow-xs">
      <rect x="14" y="14" width="372" height="197" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1.6" />
      <rect x="116" y="14" width="168" height="58" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" />
      <rect x="158" y="14" width="84" height="22" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" />
      <path d="M 164 211 A 36 36 0 0 1 236 211" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.4" />
      <polygon points="105,120 99,131 111,131" fill="#F97316" />
      <polygon points="295,120 289,131 301,131" fill="#F97316" />
      <path d="M 118 162 Q 152 118 205 104" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeDasharray="5 4" />
      <path d="M 205 104 L 274 78" fill="none" stroke="#FDE047" strokeWidth="2.4" />
      {[
        { x: 118, y: 162, c: '#059669', num: '4', name: 'J. Morales' },
        { x: 205, y: 104, c: '#059669', num: '8', name: 'D. Navarro' },
        { x: 274, y: 78, c: '#059669', num: '9', name: 'A. Ríos' },
        { x: 222, y: 58, c: '#EF4444', num: '5', name: 'Rival' },
      ].map(tok => (
        <g key={tok.num}>
          <circle cx={tok.x} cy={tok.y} r="12" fill={tok.c} stroke="#FFFFFF" strokeWidth="1.8" />
          <text x={tok.x} y={tok.y + 3.5} textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="bold" fontFamily="sans-serif">{tok.num}</text>
          <text x={tok.x} y={tok.y + 22} textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="600" fontFamily="sans-serif">{tok.name}</text>
        </g>
      ))}
    </svg>

    <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
      <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
        <Play className="w-3.5 h-3.5 text-[#059669]" /> Conos, picas, lápiz táctil y animación
      </span>
      <span className="px-2.5 py-1 rounded-md bg-[#059669] text-white font-semibold">
        Exportar Vídeo .mp4
      </span>
    </div>
  </div>
);

export const SessionsPreviewMockup: React.FC = () => (
  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
      <div>
        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#059669]">C.D. Miramar · MD-3</div>
        <div className="text-[14px] font-bold text-slate-900">Sesión de Miércoles · 70 min</div>
      </div>
      <div className="flex items-center gap-1.5 text-[11px] font-semibold">
        <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 tabular-nums">18/20 presentes</span>
        <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">Mi Club</span>
      </div>
    </div>

    <div className="space-y-2 text-[12px]">
      {[
        { phase: 'Calentamiento', task: 'Rondo de activación 6 vs 2', min: "15'", cat: 'Posesión' },
        { phase: 'Parte Principal', task: 'Superioridad por bandas en Medio Campo', min: "25'", cat: 'Transiciones' },
        { phase: 'Vuelta / Competición', task: 'Partido condicionado 8 vs 8 con comodines', min: "30'", cat: 'Partidos' },
      ].map(item => (
        <div key={item.phase} className="bg-white border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10.5px] font-semibold text-slate-400 uppercase">{item.phase}</div>
            <div className="font-semibold text-slate-900 truncate">{item.task}</div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10.5px] font-semibold">{item.cat}</span>
            <span className="font-mono font-bold text-[#059669] tabular-nums">{item.min}</span>
          </div>
        </div>
      ))}
    </div>

    <div className="flex items-center justify-between pt-1 text-[11.5px]">
      <span className="text-slate-600 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" /> Clonado independiente entre fechas</span>
      <span className="inline-flex items-center gap-1 font-semibold text-slate-800"><FileText className="w-3.5 h-3.5 text-[#059669]" /> Hoja de Sesión PDF</span>
    </div>
  </div>
);

export const LiveMatchPreviewMockup: React.FC = () => (
  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
    <div className="bg-white border border-slate-200 rounded-lg p-3 flex items-center justify-between gap-2">
      <div className="text-[12.5px] font-bold text-slate-900 truncate">C.D. Miramar</div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="px-2.5 py-1 rounded bg-slate-900 text-white font-mono font-bold text-[15px] tabular-nums">2 - 1</span>
        <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[#059669] font-mono text-[11px] font-bold tabular-nums">74&apos;</span>
      </div>
      <div className="text-[12.5px] font-bold text-slate-700 truncate text-right">Atlético Ronda</div>
    </div>

    <div className="grid grid-cols-3 gap-2 text-[11.5px] font-semibold">
      <span className="h-8 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center gap-1"><Trophy className="w-3.5 h-3.5" /> + Gol</span>
      <span className="h-8 rounded-md bg-blue-50 border border-blue-200 text-blue-800 flex items-center justify-center gap-1"><Repeat className="w-3.5 h-3.5" /> Cambio</span>
      <span className="h-8 rounded-md bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center gap-1"><ShieldAlert className="w-3.5 h-3.5" /> Tarjeta</span>
    </div>

    <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100 text-[11.5px]">
      {[
        { min: "68'", label: 'Cambio', detail: 'Sale M. Castillo · Entra S. Ortega', pill: 'bg-blue-50 text-blue-700' },
        { min: "61'", label: 'Gol', detail: '#9 A. Ríos (Asist. #8 D. Navarro)', pill: 'bg-emerald-50 text-[#059669]' },
        { min: "34'", label: 'Amarilla', detail: '#4 J. Morales (Ciclo: 3/5)', pill: 'bg-amber-50 text-amber-800' },
      ].map(ev => (
        <div key={ev.min} className="px-3 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono font-bold text-slate-500 tabular-nums">{ev.min}</span>
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${ev.pill}`}>{ev.label}</span>
            <span className="text-slate-700 truncate">{ev.detail}</span>
          </div>
          <ArrowRight className="w-3 h-3 text-slate-300 shrink-0" />
        </div>
      ))}
    </div>
  </div>
);

export const StatsPreviewMockup: React.FC = () => (
  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
    <div className="flex items-center justify-between text-[11.5px]">
      <span className="font-bold text-slate-900">Impacto Automático (/ 90&apos;) · U.D. Sierra Norte</span>
      <span className="text-emerald-700 font-semibold">Calculado del acta</span>
    </div>

    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <table className="w-full text-left text-[11.5px] tabular-nums">
        <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
          <tr>
            <th className="px-2.5 py-2">Jugador</th>
            <th className="px-2 py-2 text-center">Min</th>
            <th className="px-2 py-2 text-center">G+A</th>
            <th className="px-2 py-2 text-center">Bal./90&apos;</th>
            <th className="px-2 py-2 text-center">On/Off</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {[
            { name: '#9 A. Ríos', min: "742'", ga: '9', bal: '+1.46', onOff: '+1.12', pos: true },
            { name: '#8 D. Navarro', min: "810'", ga: '6', bal: '+1.11', onOff: '+0.85', pos: true },
            { name: '#4 J. Morales', min: "695'", ga: '2', bal: '+0.65', onOff: '+0.42', pos: true },
            { name: '#6 M. Castillo', min: "540'", ga: '3', bal: '-0.17', onOff: '-0.25', pos: false },
          ].map(r => (
            <tr key={r.name}>
              <td className="px-2.5 py-2 font-semibold text-slate-900">{r.name}</td>
              <td className="px-2.5 py-2 text-center font-mono text-slate-600">{r.min}</td>
              <td className="px-2.5 py-2 text-center font-mono font-bold text-slate-800">{r.ga}</td>
              <td className="px-2.5 py-2 text-center">
                <span className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10.5px] ${r.pos ? 'bg-emerald-50 text-[#059669]' : 'bg-red-50 text-red-700'}`}>{r.bal}</span>
              </td>
              <td className="px-2.5 py-2 text-center">
                <span className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10.5px] ${r.pos ? 'bg-emerald-50 text-[#059669]' : 'bg-red-50 text-red-700'}`}>{r.onOff}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

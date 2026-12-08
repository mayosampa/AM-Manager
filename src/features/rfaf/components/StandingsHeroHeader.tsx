import React from 'react';
import { AlertTriangle, CheckCircle2, ClipboardPaste, Loader2, RefreshCw, Settings2, Trophy, X } from 'lucide-react';
import { FedStandingRow } from '../../../types';
import { getZoneMeta, StandingsZoneConfig } from '../services/leagueProjectionService';
import type { StandingsSyncBanner } from '../hooks/useStandingsHub';

interface StandingsHeroHeaderProps {
  compName: string;
  groupName: string;
  myClubName: string;
  lastUpdated?: string;
  syncing: boolean;
  toast: StandingsSyncBanner | null;
  myRow?: FedStandingRow;
  standingsCount: number;
  zones: StandingsZoneConfig;
  onQuickRefresh: () => void;
  onOpenConfig: () => void;
  onOpenManualPaste: () => void;
  onDismissToast: () => void;
}

export const StandingsHeroHeader: React.FC<StandingsHeroHeaderProps> = ({
  compName,
  groupName,
  myClubName,
  lastUpdated,
  syncing,
  toast,
  myRow,
  standingsCount,
  zones,
  onQuickRefresh,
  onOpenConfig,
  onOpenManualPaste,
  onDismissToast,
}) => {
  const myDg = myRow ? myRow.gf - myRow.gc : 0;

  return (
    <>
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5 text-[#059669]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[18px] sm:text-[20px] font-semibold text-slate-900 tracking-tight">
                {compName} · {groupName}
              </h1>
              {myClubName && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#059669] text-[11px] font-semibold">
                  {myClubName}
                </span>
              )}
            </div>
            <p className="text-[12px] text-slate-500 mt-1">
              {lastUpdated
                ? `Última actualización oficial: ${new Date(lastUpdated).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })}`
                : 'Pulsa «Actualizar Datos (1-Clic)» para sincronizar clasificación, desglose Casa/Fuera y calendario completo.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onQuickRefresh}
            disabled={syncing}
            className="h-9 px-4 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white font-semibold text-[12px] flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {syncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            <span>Actualizar Datos (1-Clic)</span>
          </button>
          <button
            type="button"
            onClick={onOpenConfig}
            className="h-9 px-3.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium text-[12px] flex items-center gap-1.5 cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5 text-slate-500" />
            <span>Configurar Vínculo</span>
          </button>
        </div>
      </div>

      {toast && (
        toast.tone === 'error' ? (
          <div
            role="alert"
            className="px-4 py-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-xs"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-semibold text-rose-800">{toast.message}</p>
                {(toast.upstreamStatus != null || toast.reason) && (
                  <p className="font-mono text-[11px] text-amber-800 mt-0.5 break-all">
                    Diagnóstico: HTTP {toast.upstreamStatus ?? '—'} · {toast.reason || 'sin detalle'}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <button
                type="button"
                onClick={onOpenManualPaste}
                className="h-8 px-3 rounded-md bg-white hover:bg-amber-100/60 border border-amber-300 text-amber-950 font-semibold text-[11.5px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ClipboardPaste className="w-3.5 h-3.5 text-rose-600" />
                <span>Pegar datos manualmente</span>
              </button>
              <button
                type="button"
                onClick={onDismissToast}
                aria-label="Cerrar aviso"
                className="p-1 rounded text-amber-700 hover:text-amber-950 hover:bg-amber-200/50 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[12px] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={onDismissToast}
              aria-label="Cerrar notificación"
              className="p-1 rounded text-emerald-700 hover:bg-emerald-100 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )
      )}

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          {
            label: 'Posición Actual',
            value: myRow ? `${myRow.posicion}º` : '—',
            sub: myRow ? getZoneMeta(myRow.posicion, standingsCount, zones).label : `De ${standingsCount || 16} clubes`,
            border: 'border-emerald-200',
            labelTone: 'text-[#059669]',
            valTone: 'text-[22px] font-bold text-slate-900',
          },
          {
            label: 'Puntos Totales',
            value: myRow ? myRow.puntos : '—',
            sub: myRow ? `${myRow.pj} partidos jugados` : 'PTS en liga',
            border: 'border-slate-200',
            labelTone: 'text-slate-500',
            valTone: 'text-[22px] font-bold text-[#059669]',
          },
          {
            label: 'Balance (V-E-D)',
            value: myRow ? `${myRow.pg}V · ${myRow.pe}E · ${myRow.pp}D` : '—',
            sub: 'Victorias · Empates · Derrotas',
            border: 'border-slate-200',
            labelTone: 'text-slate-500',
            valTone: 'text-[19px] font-semibold text-slate-900 mt-1',
          },
          {
            label: 'Goles (GF / GC)',
            value: myRow ? `${myRow.gf} : ${myRow.gc}` : '—',
            sub: 'A favor vs En contra',
            border: 'border-slate-200',
            labelTone: 'text-slate-500',
            valTone: 'text-[19px] font-semibold text-slate-900 mt-1',
          },
          {
            label: 'Diferencia Goles',
            value: myRow ? (myDg > 0 ? `+${myDg}` : myDg) : '—',
            sub: 'Balance goleador',
            border: 'border-slate-200 col-span-2 sm:col-span-1',
            labelTone: 'text-slate-500',
            valTone: `text-[22px] font-bold ${myDg > 0 ? 'text-[#059669]' : myDg < 0 ? 'text-red-600' : 'text-slate-900'}`,
          },
        ].map(kpi => (
          <div key={kpi.label} className={`bg-white border ${kpi.border} rounded-xl p-3.5 shadow-xs`}>
            <span className={`text-[10.5px] font-semibold uppercase tracking-wide ${kpi.labelTone}`}>
              {kpi.label}
            </span>
            <div className={`font-mono tabular-nums mt-0.5 ${kpi.valTone}`}>{kpi.value}</div>
            <span className="text-[11px] text-slate-500">{kpi.sub}</span>
          </div>
        ))}
      </div>
    </>
  );
};

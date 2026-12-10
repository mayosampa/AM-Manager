import React from 'react';
import { BarChart3, RotateCcw } from 'lucide-react';
import { useTeam } from '../../../context/TeamContext';
import {
  createRecommendedPerformanceStatsConfig,
  resolvePerformanceStatsConfig,
  STATS_CATALOG_GROUPS,
  STATS_CATALOG_ITEMS,
  type PerformanceColumnKey,
} from '../domain/statsCatalog';

interface StatsCatalogConfigPanelProps {
  compact?: boolean;
}

export const StatsCatalogConfigPanel: React.FC<StatsCatalogConfigPanelProps> = ({ compact = false }) => {
  const { teamSettings, statMetrics, updateTeamSettings, updateStatMetrics } = useTeam();
  const config = resolvePerformanceStatsConfig(teamSettings?.performanceStatsConfig, statMetrics);

  const commitConfig = (nextCols: Record<PerformanceColumnKey, boolean>, nextMin: number) => {
    void updateTeamSettings({
      performanceStatsConfig: { columns: nextCols, defaultImpactMinMinutes: nextMin },
    });
    void updateStatMetrics({
      minutes: nextCols.minutes || nextCols.minPerMatch,
      assists: nextCols.assists || nextCols.ga || nextCols.gaPer90,
      cleanSheets: nextCols.cleanSheets,
      cards: nextCols.yellows || nextCols.reds || nextCols.yellowCycle,
    });
  };

  const toggleColumn = (key: PerformanceColumnKey) => {
    const nextCols = { ...config.columns, [key]: !config.columns[key] };
    commitConfig(nextCols, config.defaultImpactMinMinutes);
  };

  const handleMinMinutesChange = (raw: string) => {
    const num = Number(raw);
    const safe = Number.isFinite(num) && num >= 0 && num <= 999 ? Math.round(num) : 90;
    commitConfig(config.columns, safe);
  };

  const handleResetRecommended = () => {
    const rec = createRecommendedPerformanceStatsConfig();
    commitConfig(rec.columns, rec.defaultImpactMinMinutes);
  };

  const enabledCount = STATS_CATALOG_ITEMS.filter(i => config.columns[i.key]).length;

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#059669]" />
          <div>
            <h2 className="text-[13px] font-bold text-slate-900">
              Estadísticas visibles en Rendimiento ({enabledCount}/{STATS_CATALOG_ITEMS.length})
            </h2>
            <p className="text-[11px] text-slate-500">
              Sincronizado con la tabla principal y las exportaciones de Rendimiento.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleResetRecommended}
          className="h-8 px-3 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#059669]" />
          <span>Restablecer recomendadas</span>
        </button>
      </div>

      <div className={compact ? 'p-4 space-y-4' : 'p-5 space-y-5'}>
        {STATS_CATALOG_GROUPS.map(group => {
          const items = STATS_CATALOG_ITEMS.filter(i => i.category === group.id);
          return (
            <div key={group.id} className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
                <div>
                  <h3 className="text-[12px] font-bold uppercase tracking-wider text-slate-700">{group.title}</h3>
                  {!compact && <p className="text-[11px] text-slate-500">{group.description}</p>}
                </div>
                {group.id === 'on_pitch_impact' && (
                  <label className="flex items-center gap-2 text-[11.5px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
                    <span>Mín. min por defecto:</span>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      step={15}
                      value={config.defaultImpactMinMinutes}
                      onChange={e => handleMinMinutesChange(e.target.value)}
                      className="w-16 h-6 px-1.5 rounded border border-slate-300 bg-white font-mono tabular-nums text-[12px] font-bold text-slate-900 text-right focus:border-[#059669] focus:outline-none"
                    />
                  </label>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {items.map(item => {
                  const enabled = Boolean(config.columns[item.key]);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() => toggleColumn(item.key)}
                      className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                        enabled
                          ? 'bg-emerald-50/60 border-emerald-200 text-slate-900'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                          <span className="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                            {item.shortLabel}
                          </span>
                          <span className="truncate">{item.label}</span>
                        </div>
                        {!compact && <p className="text-[10.5px] text-slate-500 truncate mt-0.5">{item.description}</p>}
                      </div>
                      <span
                        className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                          enabled ? 'bg-[#059669] justify-end' : 'bg-slate-300 justify-start'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

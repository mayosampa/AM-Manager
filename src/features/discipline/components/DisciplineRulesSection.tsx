import React from 'react';
import { ShieldAlert } from 'lucide-react';
import type { DisciplineRulesConfig } from '../../../types';
import { normalizeDisciplineRules } from '../domain/disciplineCalculator';

interface DisciplineRulesSectionProps {
  value?: DisciplineRulesConfig;
  onChange: (next: DisciplineRulesConfig) => void;
}

const MATCH_TYPE_OPTIONS: Array<'Liga' | 'Copa' | 'Torneo'> = ['Liga', 'Copa', 'Torneo'];

export const DisciplineRulesSection: React.FC<DisciplineRulesSectionProps> = ({ value, onChange }) => {
  const rules = normalizeDisciplineRules(value);

  const toggleMatchType = (type: 'Liga' | 'Copa' | 'Torneo') => {
    const exists = rules.countedMatchTypes.includes(type);
    const nextTypes = exists
      ? rules.countedMatchTypes.filter(t => t !== type)
      : [...rules.countedMatchTypes, type];
    onChange({
      ...rules,
      countedMatchTypes: nextTypes.length > 0 ? nextTypes : ['Liga'],
    });
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
      <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-600" />
          <h2 className="text-[13px] font-semibold text-slate-900">
            Ciclo de Tarjetas y Apercibidos (Control Interno)
          </h2>
        </div>
        <label className="inline-flex items-center gap-2 text-[12px] font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={rules.enabled}
            onChange={e => onChange({ ...rules, enabled: e.target.checked })}
            className="w-4 h-4 accent-[#059669] rounded border-slate-300 cursor-pointer"
          />
          <span>{rules.enabled ? 'Activo' : 'Desactivado'}</span>
        </label>
      </div>

      <div className="p-5 space-y-4">
        <p className="text-[12px] text-slate-600 leading-relaxed">
          Calcula automáticamente apercibidos y sanciones de ciclo usando exclusivamente los partidos guardados en tu equipo.
          Confirma siempre las sanciones oficiales con el acta arbitral o el Comité de Competición.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-[12px] font-medium text-slate-700 block mb-1.5">
              Límite de ciclo (amarillas para sanción)
            </label>
            <select
              value={rules.yellowCycleLimit}
              disabled={!rules.enabled}
              onChange={e => onChange({ ...rules, yellowCycleLimit: Number(e.target.value) || 5 })}
              className="w-full h-9 bg-white border border-slate-300 rounded-md px-3 text-[13px] font-mono tabular-nums text-slate-900 focus:border-[#059669] focus:outline-none disabled:opacity-50"
            >
              <option value={3}>3 amarillas (Apercibido con 2)</option>
              <option value={4}>4 amarillas (Apercibido con 3)</option>
              <option value={5}>5 amarillas (Estándar RFAF · Apercibido con 4)</option>
              <option value={10}>10 amarillas (Apercibido con 9)</option>
            </select>
          </div>

          <div>
            <label className="text-[12px] font-medium text-slate-700 block mb-1.5">
              Competiciones computables en el ciclo
            </label>
            <div className="flex flex-wrap gap-2">
              {MATCH_TYPE_OPTIONS.map(mt => {
                const active = rules.countedMatchTypes.includes(mt);
                return (
                  <button
                    key={mt}
                    type="button"
                    disabled={!rules.enabled}
                    onClick={() => toggleMatchType(mt)}
                    className={`h-9 px-3 rounded-md text-[12px] font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {mt}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

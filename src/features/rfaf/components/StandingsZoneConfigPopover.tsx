import React, { useEffect, useState } from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import {
  DEFAULT_STANDINGS_ZONES,
  normalizeZones,
  StandingsZoneConfig,
} from '../services/leagueProjectionService';

interface StandingsZoneConfigPopoverProps {
  zones: StandingsZoneConfig;
  onSave: (next: StandingsZoneConfig) => Promise<void> | void;
}

export const StandingsZoneConfigPopover: React.FC<StandingsZoneConfigPopoverProps> = ({
  zones,
  onSave,
}) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<StandingsZoneConfig>(() => normalizeZones(zones));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(normalizeZones(zones));
  }, [zones.directPromotion, zones.playoff, zones.relegation]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(normalizeZones(draft));
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setDraft(DEFAULT_STANDINGS_ZONES);
    setSaving(true);
    try {
      await onSave(DEFAULT_STANDINGS_ZONES);
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="h-8 px-3 rounded-lg bg-[#141414] hover:bg-[#1E1E1E] border border-[#2A2A2A] text-[#EDEDED] text-[11px] font-medium flex items-center gap-1.5 cursor-pointer"
        title="Configurar plazas de ascenso, playoff y descenso"
      >
        <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
        <span>Configurar Zonas</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-72 rounded-xl bg-white border border-slate-200 shadow-xl p-4 z-50 text-slate-900">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-[13px] font-semibold text-slate-900">
              Plazas de Clasificación
            </h4>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3 text-[12px]">
            <label className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-slate-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Ascenso directo
              </span>
              <input
                type="number"
                min={0}
                max={4}
                value={draft.directPromotion}
                onChange={e =>
                  setDraft(prev => ({
                    ...prev,
                    directPromotion: Math.max(0, Math.min(4, Number(e.target.value) || 0)),
                  }))
                }
                className="w-16 h-8 px-2 text-center font-mono tabular-nums rounded-md border border-slate-300 bg-slate-50 text-slate-900"
              />
            </label>

            <label className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-slate-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                Playoff ascenso
              </span>
              <input
                type="number"
                min={0}
                max={6}
                value={draft.playoff}
                onChange={e =>
                  setDraft(prev => ({
                    ...prev,
                    playoff: Math.max(0, Math.min(6, Number(e.target.value) || 0)),
                  }))
                }
                className="w-16 h-8 px-2 text-center font-mono tabular-nums rounded-md border border-slate-300 bg-slate-50 text-slate-900"
              />
            </label>

            <label className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-slate-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                Descenso directo
              </span>
              <input
                type="number"
                min={0}
                max={6}
                value={draft.relegation}
                onChange={e =>
                  setDraft(prev => ({
                    ...prev,
                    relegation: Math.max(0, Math.min(6, Number(e.target.value) || 0)),
                  }))
                }
                className="w-16 h-8 px-2 text-center font-mono tabular-nums rounded-md border border-slate-300 bg-slate-50 text-slate-900"
              />
            </label>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleReset}
              disabled={saving}
              className="h-8 px-2.5 rounded-md text-[11px] font-medium text-slate-600 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Por defecto
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="h-8 px-3.5 rounded-md bg-[#059669] hover:bg-emerald-700 text-white text-[12px] font-semibold cursor-pointer disabled:opacity-50"
            >
              Guardar zonas
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

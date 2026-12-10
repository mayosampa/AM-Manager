import React, { useEffect, useState } from 'react';
import { Check, Shield, Upload } from 'lucide-react';
import { useTeam } from '../../../context/TeamContext';
import { sanitizeImageSrc } from '../../../shared/utils/urlSanitizer';
import { SettingsMyTeamsCard } from './SettingsMyTeamsCard';

export const SettingsTeamTab: React.FC = () => {
  const { activeTeam, updateTeam, teamSettings } = useTeam();
  const [teamName, setTeamName] = useState(activeTeam?.name || '');
  const [modality, setModality] = useState<'F7' | 'F11'>(activeTeam?.modality || 'F11');
  const [homeStadium, setHomeStadium] = useState(activeTeam?.homeStadium || teamSettings?.homeStadium || '');
  const [crestUrl, setCrestUrl] = useState(activeTeam?.crestUrl || teamSettings?.crestUrl || '');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setTeamName(activeTeam?.name || '');
    setModality(activeTeam?.modality || 'F11');
    setHomeStadium(activeTeam?.homeStadium || teamSettings?.homeStadium || '');
    setCrestUrl(activeTeam?.crestUrl || teamSettings?.crestUrl || '');
  }, [activeTeam?.id, activeTeam?.name, activeTeam?.modality, activeTeam?.homeStadium, activeTeam?.crestUrl, teamSettings?.homeStadium, teamSettings?.crestUrl]);

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTeam) return;
    await updateTeam(activeTeam.id, {
      name: teamName.trim() || activeTeam.name,
      modality,
      homeStadium: homeStadium.trim(),
      crestUrl: crestUrl.trim(),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleUploadCrest = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setCrestUrl(String(ev.target?.result || ''));
    reader.readAsDataURL(file);
  };

  const safeCrest = sanitizeImageSrc(crestUrl);

  return (
    <div className="space-y-5">
      {activeTeam && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#059669]" />
              <h2 className="text-[13px] font-bold text-slate-900">Identidad del Equipo Activo</h2>
            </div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#059669]">
                <Check className="w-3.5 h-3.5" /> Cambios guardados
              </span>
            )}
          </div>

          <form onSubmit={handleSaveIdentity} className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-[12px] font-semibold text-slate-700 block mb-1.5">Nombre del equipo</label>
                <input
                  type="text"
                  value={teamName}
                  onChange={e => setTeamName(e.target.value)}
                  className="w-full h-9 bg-white border border-slate-300 rounded-lg px-3 text-[13px] text-slate-900 focus:border-[#059669] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[12px] font-semibold text-slate-700 block mb-1.5">Modalidad de competición</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['F11', 'F7'] as const).map(mod => (
                    <button
                      key={mod}
                      type="button"
                      onClick={() => setModality(mod)}
                      className={`h-9 rounded-lg border text-[12.5px] font-semibold transition-colors cursor-pointer ${
                        modality === mod ? 'bg-emerald-50 border-[#059669] text-[#059669]' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {mod === 'F11' ? 'Fútbol 11 (F11)' : 'Fútbol 7 (F7)'}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Ajusta automáticamente la duración de partido ({modality === 'F7' ? "60'" : "90'"}) y la alerta de plantilla corta ({modality === 'F7' ? '< 9' : '< 14'} disponibles).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="text-[12px] font-semibold text-slate-700 block mb-1.5">Campo / Instalación local</label>
                <input
                  type="text"
                  value={homeStadium}
                  onChange={e => setHomeStadium(e.target.value)}
                  placeholder="Ej. Municipal Nuestra Señora de Flores"
                  className="w-full h-9 bg-white border border-slate-300 rounded-lg px-3 text-[13px] text-slate-900 focus:border-[#059669] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[12px] font-semibold text-slate-700 block mb-1.5">Escudo oficial (app y PDFs)</label>
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                    {safeCrest ? <img src={safeCrest} alt="Escudo" className="w-7 h-7 object-contain" /> : <Shield className="w-4 h-4 text-slate-300" />}
                  </div>
                  <input
                    type="text"
                    value={crestUrl}
                    onChange={e => setCrestUrl(e.target.value)}
                    placeholder="https://... o sube una imagen"
                    className="flex-1 h-9 bg-white border border-slate-300 rounded-lg px-3 text-[12px] text-slate-900 focus:border-[#059669] focus:outline-none min-w-0"
                  />
                  <label className="h-9 px-3 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5 text-[#059669]" />
                    <span className="hidden sm:inline">Subir</span>
                    <input type="file" accept="image/*" onChange={handleUploadCrest} className="hidden" />
                  </label>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button type="submit" className="h-9 px-4 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[12.5px] font-semibold cursor-pointer">
                Guardar cambios del equipo
              </button>
            </div>
          </form>
        </section>
      )}

      <SettingsMyTeamsCard />
    </div>
  );
};

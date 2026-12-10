import React, { useState, useEffect, useMemo } from 'react';
import { Check, ChevronLeft, Loader2, Play, X } from 'lucide-react';
import { MatchRecord, Player } from '../types';
import { useTeam } from '../context/TeamContext';
import { db } from '../services/db';
import { sanitizeImageSrc } from '../shared/utils/urlSanitizer';
import { isActiveRoster } from '../features/squad/domain/availability';
import { resolveCallUpLabels, sanitizePlayerList } from '../features/match/domain/matchSanitizer';
import { downloadCallUpPdf } from '../features/squad/services/callUpPdf';
import { calculateTeamDiscipline } from '../features/discipline/domain/disciplineCalculator';
import { PreMatchDisciplineBanner } from '../features/discipline/components/PreMatchDisciplineBanner';
import { PreMatchCallUpGrid } from '../features/squad/components/PreMatchCallUpGrid';
import { PreMatchExportPanel } from '../features/squad/components/PreMatchExportPanel';

interface PreMatchProps {
  key?: React.Key;
  basePlayers: Player[];
  upcomingMatch: any;
  isAdHoc: boolean;
  onCancel: () => void;
  onStartLive: (squad: Player[]) => void;
  onSaveCallUp: (squadIds: string[]) => void | Promise<void>;
}

const DEFAULT_TEMPLATE = `🏆 CONVOCATORIA OFICIAL\n\n🆚 {{rival}}\n📅 {{fecha}}\n⏰ {{hora}}\n🏟️ {{campo}}\n\n📋 CONVOCADOS:\n{{convocados}}\n\n¡Vamos equipo! 💪`;

export function PreMatch({ basePlayers, upcomingMatch, isAdHoc, onCancel, onStartLive, onSaveCallUp }: PreMatchProps) {
  const { activeTeam, updateTeam, teamSettings } = useTeam();
  const crestUrl = sanitizeImageSrc(activeTeam?.crestUrl || teamSettings?.crestUrl) || undefined;
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [waTemplate, setWaTemplate] = useState(() =>
    typeof activeTeam?.whatsappTemplate === 'string' && activeTeam.whatsappTemplate.trim()
      ? activeTeam.whatsappTemplate
      : DEFAULT_TEMPLATE
  );
  const [isEditingWa, setIsEditingWa] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<'idle' | 'saved' | 'error'>('idle');

  useEffect(() => {
    if (!activeTeam?.id) return;
    db.getMatches(activeTeam.id).then(list => setMatches(Array.isArray(list) ? list : [])).catch(() => setMatches([]));
  }, [activeTeam?.id]);

  const safeBasePlayers = useMemo(
    () => sanitizePlayerList(basePlayers, Array.isArray(activeTeam?.players) ? activeTeam.players : basePlayers),
    [basePlayers, activeTeam?.players]
  );

  const eligibleRosterPlayers = useMemo(() => {
    if (!activeTeam || !Array.isArray(activeTeam.players)) return safeBasePlayers;
    return sanitizePlayerList(
      activeTeam.players.filter(p => Boolean(p && p.id) && isActiveRoster(p) && p.status !== 'injured' && p.status !== 'unavailable'),
      activeTeam.players
    );
  }, [activeTeam, safeBasePlayers]);

  const disciplineMap = useMemo(
    () => calculateTeamDiscipline(eligibleRosterPlayers, matches, teamSettings?.disciplineRules),
    [eligibleRosterPlayers, matches, teamSettings?.disciplineRules]
  );

  const suspendedList = useMemo(
    () => eligibleRosterPlayers.filter(p => Boolean(p.isSuspended) || disciplineMap[p.id]?.status === 'sancionado').map(player => ({ player, summary: disciplineMap[player.id] })),
    [eligibleRosterPlayers, disciplineMap]
  );

  const warnedList = useMemo(
    () => eligibleRosterPlayers.filter(p => !p.isSuspended && disciplineMap[p.id]?.status === 'apercibido').map(player => ({ player, summary: disciplineMap[player.id] })),
    [eligibleRosterPlayers, disciplineMap]
  );

  useEffect(() => {
    const suspendedIds = new Set<string>(suspendedList.map(s => s.player.id));
    const callableIds = new Set<string>(eligibleRosterPlayers.filter(p => !suspendedIds.has(p.id)).map(p => p.id));
    let callupIds: string[] = [];
    if (!isAdHoc && upcomingMatch && Array.isArray(upcomingMatch.calledUpPlayers)) {
      callupIds = upcomingMatch.calledUpPlayers.filter((id: unknown): id is string => typeof id === 'string');
    } else if (isAdHoc && Array.isArray(activeTeam?.activeCallUp) && activeTeam.activeCallUp.length > 0) {
      callupIds = activeTeam.activeCallUp.filter((id: unknown): id is string => typeof id === 'string');
    } else {
      callupIds = Array.from(callableIds);
    }
    setSelectedIds(new Set(callupIds.filter(id => callableIds.has(id))));
  }, [isAdHoc, upcomingMatch?.planKey, upcomingMatch?.date, activeTeam?.id, activeTeam?.activeCallUp, eligibleRosterPlayers, suspendedList]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const togglePlayer = (player: Player) => {
    if (!player?.id) return;
    const disc = disciplineMap[player.id];
    const isSuspended = Boolean(player.isSuspended) || disc?.status === 'sancionado';
    if (isSuspended && !selectedIds.has(player.id)) {
      const ok = window.confirm(
        `⚠️ AVISO DE ALINEACIÓN INDEBIDA: ${player.name} (#${player.number}) figura como SANCIONADO (${disc?.reasonLabel || 'sanción pendiente'}). Verifica con el acta/comité oficial antes de convocarlo.\n\n¿Deseas incluirlo igualmente en la convocatoria?`
      );
      if (!ok) return;
    }
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(player.id)) next.delete(player.id);
      else next.add(player.id);
      return next;
    });
  };

  const { rival, fecha, hora, campo } = resolveCallUpLabels(upcomingMatch, teamSettings?.homeStadium);

  const finalWaText = useMemo(() => {
    const safeTpl = typeof waTemplate === 'string' ? waTemplate : DEFAULT_TEMPLATE;
    const calledUp = eligibleRosterPlayers
      .filter(p => selectedIds.has(p.id))
      .map((p, i) => `${i + 1}. ${p.name || 'Jugador'} (${p.number ?? '-'})`)
      .join('\n');
    return safeTpl
      .replace('{{rival}}', rival)
      .replace('{{fecha}}', fecha)
      .replace('{{hora}}', hora)
      .replace('{{campo}}', campo)
      .replace('{{convocados}}', calledUp || 'Ninguno seleccionado');
  }, [eligibleRosterPlayers, selectedIds, waTemplate, rival, fecha, hora, campo]);

  const handlePdf = async () => {
    setIsGeneratingPdf(true);
    try {
      const unavailableCount = safeBasePlayers.filter(
        p => p.isActive !== false && (Boolean(p.isSuspended) || disciplineMap[p.id]?.status === 'sancionado' || p.status !== 'available')
      ).length;
      await downloadCallUpPdf({
        teamName: activeTeam?.name || 'Equipo', crestUrl, rival, fecha, hora, campo,
        players: eligibleRosterPlayers.filter(p => selectedIds.has(p.id)),
        unavailableCount,
        warnedPlayerIds: warnedList.map(w => w.player.id),
      });
    } finally { setIsGeneratingPdf(false); }
  };

  return (
    <div className="flex flex-col gap-5 max-w-6xl mx-auto w-full pb-20 relative">
      {saveFeedback === 'saved' && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-2.5 rounded-lg flex items-center gap-2 text-[12px] font-semibold shadow-sm">
          <Check className="w-4 h-4 text-[#059669]" /> Convocatoria guardada correctamente
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-5 rounded-xl border border-slate-200 relative shadow-xs">
        <button type="button" onClick={onCancel} className="absolute top-4 right-4 w-7 h-7 rounded-full bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-900 hidden sm:flex items-center justify-center cursor-pointer" title="Cerrar (Esc)">
          <X className="w-3.5 h-3.5" />
        </button>
        <div>
          <h1 className="text-[18px] font-bold text-slate-900 tracking-tight mb-0.5">{isAdHoc ? 'Convocatoria Rápida' : `Previa de Partido · vs ${rival}`}</h1>
          <p className="text-[12px] text-slate-500">Selecciona los jugadores citados y exporta la lista oficial en PDF o WhatsApp.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto sm:pr-8">
          <button type="button" onClick={onCancel} className="h-9 bg-white text-slate-700 border border-slate-200 font-medium px-3.5 rounded-lg hover:bg-slate-50 flex items-center justify-center gap-1.5 text-[12px] cursor-pointer">
            <ChevronLeft className="w-4 h-4 text-slate-500" /> Volver
          </button>
          {!isAdHoc && (
            <button type="button" onClick={async () => {
              setIsSaving(true); setSaveFeedback('idle');
              try { await Promise.resolve(onSaveCallUp([...selectedIds])); setSaveFeedback('saved'); setTimeout(() => setSaveFeedback('idle'), 3000); }
              catch { setSaveFeedback('error'); } finally { setIsSaving(false); }
            }} disabled={isSaving} className="h-9 bg-white text-slate-800 border border-slate-200 font-semibold px-3.5 rounded-lg hover:bg-slate-50 flex items-center justify-center gap-1.5 text-[12px] cursor-pointer">
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>Guardar Convocatoria</span>}
            </button>
          )}
          <button type="button" onClick={async () => {
            try { await Promise.resolve(onSaveCallUp([...selectedIds])); } catch { /* ignore */ }
            onStartLive(eligibleRosterPlayers.filter(p => selectedIds.has(p.id)));
          }} className="h-9 bg-[#059669] hover:bg-[#047857] text-white font-semibold px-4 rounded-lg flex items-center justify-center gap-1.5 text-[12px] cursor-pointer">
            <Play className="w-3.5 h-3.5 fill-current" /> Ir al Directo
          </button>
        </div>
      </div>

      <PreMatchDisciplineBanner suspendedPlayers={suspendedList} warnedPlayers={warnedList} selectedIds={selectedIds} onAttemptCallUpSuspended={togglePlayer} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <PreMatchCallUpGrid players={eligibleRosterPlayers} selectedIds={selectedIds} disciplineMap={disciplineMap} onTogglePlayer={togglePlayer} />
        <PreMatchExportPanel
          waTemplate={waTemplate} finalWaText={finalWaText} isEditingWa={isEditingWa} isGeneratingPdf={isGeneratingPdf}
          onChangeTemplate={setWaTemplate} onStartEditWa={() => setIsEditingWa(true)}
          onSaveTemplate={async () => { setIsEditingWa(false); if (activeTeam) await updateTeam(activeTeam.id, { whatsappTemplate: waTemplate }); }}
          onWhatsApp={() => window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(finalWaText)}`, '_blank', 'noopener,noreferrer')}
          onPdf={() => void handlePdf()}
        />
      </div>
    </div>
  );
}

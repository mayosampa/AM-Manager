import React, { useEffect, useState } from 'react';
import type { PlayerEvaluation } from '../../../types';

interface PlayerEvaluationsAndNotesProps {
  playerId: string;
  initialNotes: string;
  evaluations?: PlayerEvaluation[];
  onAddEvaluation: (id: string, rating: number, notes: string) => void;
  onUpdateNotes: (id: string, notes: string) => void;
}

export const PlayerEvaluationsAndNotes: React.FC<PlayerEvaluationsAndNotesProps> = ({
  playerId,
  initialNotes,
  evaluations = [],
  onAddEvaluation,
  onUpdateNotes,
}) => {
  const [notesDraft, setNotesDraft] = useState(initialNotes || '');

  useEffect(() => {
    setNotesDraft(initialNotes || '');
  }, [playerId, initialNotes]);

  return (
    <>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">Evaluaciones Individuales</h3>
        <button
          type="button"
          onClick={() => {
            const rating = window.prompt('Puntuación (1-10):', '7');
            const notes = window.prompt('Extracto / Evaluación:', 'Buen partido');
            if (rating && notes) onAddEvaluation(playerId, Number(rating), notes);
          }}
          className="h-6 px-2 rounded bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold cursor-pointer"
        >
          + Añadir Nota
        </button>
      </div>
      <div className="flex flex-col gap-2 mb-5 max-h-[160px] overflow-y-auto custom-scrollbar">
        {evaluations.length === 0 ? (
          <p className="text-[12px] text-slate-400 py-2">Sin evaluaciones registradas.</p>
        ) : (
          evaluations.map((ev, i) => (
            <div key={i} className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
              <div className="flex justify-between items-center text-[11px]">
                <span className="font-mono text-slate-500">{ev.date} {ev.opponent ? `· vs ${ev.opponent}` : ''}</span>
                <span className="font-mono font-bold text-slate-900">{ev.rating}/10</span>
              </div>
              {ev.notes && <p className="text-[12px] text-slate-700 mt-1">{ev.notes}</p>}
            </div>
          ))
        )}
      </div>

      <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500 mb-2">
        Observaciones Tácticas y Deportivas
      </h3>
      <textarea
        value={notesDraft}
        onChange={e => setNotesDraft(e.target.value)}
        onBlur={() => {
          if (notesDraft !== (initialNotes || '')) onUpdateNotes(playerId, notesDraft);
        }}
        className="w-full bg-white border border-slate-300 rounded-md p-3 text-[12px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#059669] min-h-[84px] resize-none"
        placeholder="Anota perfil táctico o consignas deportivas. No introduzcas diagnósticos médicos, alergias ni datos clínicos; usa solo el estado de disponibilidad."
      />
    </>
  );
};

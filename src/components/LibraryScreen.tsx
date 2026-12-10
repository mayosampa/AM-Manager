import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Filter } from 'lucide-react';
import { Exercise, useSession } from '../context/SessionContext';
import { useTeam } from '../context/TeamContext';
import { useClubMembership } from '../features/club/hooks/useClubMembership';
import { updateExerciseVisibility } from '../features/club/services/clubService';
import { ExercisePreviewModal } from './ExercisePreviewModal';
import { COMMUNITY_CATEGORIES, OFFICIAL_COMMUNITY_EXERCISES } from '../services/officialCommunityExercises';
import { renderTacticalThumbnail } from '../services/tacticalThumbnail';
import { exportExerciseToPDF } from '../features/tactical-board/services/exportService';
import { ExerciseCard } from '../features/library/components/ExerciseCard';
import { LibraryFiltersBar } from '../features/library/components/LibraryFiltersBar';
import { SessionTemplatesTab } from '../features/library/components/SessionTemplatesTab';
import { LibraryModals } from '../features/library/components/LibraryModals';

interface LibraryScreenProps {
  onNavigate?: (view: 'tactics') => void;
  onOpenSessionPrep?: (dateKey: string) => void;
  initialTab?: 'private' | 'club' | 'community';
  coordinatorMode?: boolean;
  onConsumeInitialTab?: () => void;
}

const mapLegacyCategory = (cat: string) =>
  ({ transition: 'Transiciones', possession: 'Posesión', buildup: 'Salida de Balón', 'set-piece': 'ABP', match: 'Otros' }[cat] || cat);

const getCategoryColor = (cat: string) =>
  ({
    Calentamiento: 'text-orange-700 border-orange-200 bg-orange-50',
    Posesión: 'text-blue-700 border-blue-200 bg-blue-50',
    Transiciones: 'text-amber-700 border-amber-200 bg-amber-50',
    'Trabajo por Líneas': 'text-cyan-700 border-cyan-200 bg-cyan-50',
    'Salida de Balón': 'text-emerald-700 border-emerald-200 bg-emerald-50',
    Finalización: 'text-rose-700 border-rose-200 bg-rose-50',
    'ABP / Táctico': 'text-purple-700 border-purple-200 bg-purple-50',
    ABP: 'text-purple-700 border-purple-200 bg-purple-50',
  }[cat] || 'text-slate-700 border-slate-200 bg-slate-100');

export function LibraryScreen({ onNavigate, onOpenSessionPrep, initialTab, coordinatorMode = false, onConsumeInitialTab }: LibraryScreenProps) {
  const { savedExercises, deleteExercise, loadExerciseToBoard, saveExercise, cloneExerciseToPrivate, toggleShareExercise } = useSession();
  const { activeTeam, customCategories, updateCustomCategories } = useTeam();
  const { membership } = useClubMembership();

  const [librarySection, setLibrarySection] = useState<'exercises' | 'sessions'>('exercises');
  const [libraryTab, setLibraryTab] = useState<'private' | 'club' | 'community'>(coordinatorMode ? 'club' : initialTab || 'private');
  useEffect(() => {
    if (coordinatorMode) { setLibrarySection('exercises'); setLibraryTab('club'); }
    else if (initialTab) { setLibrarySection('exercises'); setLibraryTab(initialTab); onConsumeInitialTab?.(); }
  }, [coordinatorMode, initialTab, onConsumeInitialTab]);
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [selectedModality, setSelectedModality] = useState<'Todas' | 'F7' | 'F11'>('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);
  const [exportingVideoId, setExportingVideoId] = useState<string | null>(null);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportingPdfId, setExportingPdfId] = useState<string | null>(null);
  const [cloningId, setCloningId] = useState<string | null>(null);
  const [clonedIds, setClonedIds] = useState<Record<string, boolean>>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [editingExercise, setEditingExercise] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ title: '', category: '', modality: 'Universal', duration: 20, notes: '' });
  const [showManageCategories, setShowManageCategories] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const notify = (msg: string) => { setToastMsg(msg); setTimeout(() => setToastMsg(prev => (prev === msg ? null : prev)), 3200); };
  const privateExercises = useMemo(() => (savedExercises || []).filter(ex => !ex.ownerUserId || !membership.userId || ex.ownerUserId === membership.userId), [savedExercises, membership.userId]);
  const clubExercises = useMemo(() => (membership.club ? (savedExercises || []).filter(ex => ex.visibility === 'club') : []), [savedExercises, membership.club]);
  const communityExercises = useMemo(() => [...OFFICIAL_COMMUNITY_EXERCISES, ...(savedExercises || []).filter(ex => ex.isSharedToCommunity === true)], [savedExercises]);
  const activeList = libraryTab === 'private' ? privateExercises : libraryTab === 'club' ? clubExercises : communityExercises;
  const filterCategories = useMemo(() => ['Todas', ...Array.from(new Set([...(libraryTab === 'community' ? [] : customCategories || []), ...COMMUNITY_CATEGORIES]))], [libraryTab, customCategories]);

  const filteredExercises = activeList.filter(ex => {
    const matchCat = selectedCategory === 'Todas' || mapLegacyCategory(ex.category || 'Otros') === selectedCategory;
    const fmt = ex.format || ex.modality || 'Universal';
    const matchMod = selectedModality === 'Todas' || fmt === selectedModality || fmt === 'Universal' || fmt === 'Ambos';
    const q = searchQuery.trim().toLowerCase();
    const matchQ = !q || (ex.title || '').toLowerCase().includes(q) || (ex.notes || '').toLowerCase().includes(q) || (ex.description || '').toLowerCase().includes(q);
    return matchCat && matchMod && matchQ;
  });

  const handleChangeVisibility = async (ex: Exercise, nextVis: 'private' | 'club') => {
    try {
      const updated = await updateExerciseVisibility(ex, nextVis, membership.club?.id || null, activeTeam?.name);
      await saveExercise(updated);
      notify(nextVis === 'club' ? `"${updated.title}" compartido con 🛡️ ${membership.club?.name || 'Mi Club'}.` : `"${updated.title}" devuelto a 🔒 Privado.`);
    } catch (err: any) { alert(err?.message || 'No se pudo actualizar la visibilidad.'); }
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto custom-scrollbar pb-20 max-w-6xl mx-auto w-full space-y-5">
      {toastMsg && (
        <div className="fixed bottom-16 md:bottom-5 right-5 z-[90] px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> <span>{toastMsg}</span>
        </div>
      )}

      <LibraryFiltersBar
        librarySection={librarySection} onChangeSection={setLibrarySection}
        libraryTab={libraryTab} onChangeTab={tab => { setLibraryTab(tab); setSelectedCategory('Todas'); }}
        hasClub={Boolean(membership.club)}
        counts={{ private: privateExercises.length, club: clubExercises.length, community: communityExercises.length }}
        selectedCategory={selectedCategory} categories={filterCategories} onChangeCategory={setSelectedCategory}
        selectedModality={selectedModality} onChangeModality={setSelectedModality}
        searchQuery={searchQuery} onChangeSearch={setSearchQuery} onOpenCategoriesModal={() => setShowManageCategories(true)}
      />

      {librarySection === 'sessions' ? <SessionTemplatesTab onAppliedToDate={onOpenSessionPrep} /> : (
        filteredExercises.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[240px] border border-dashed border-slate-300 rounded-xl bg-white p-8">
            <Filter className="w-5 h-5 text-slate-400 mb-2" />
            <p className="text-xs text-slate-500 text-center">No hay ejercicios que coincidan con los filtros en esta pestaña.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
            {filteredExercises.map(exercise => {
              const mappedCat = mapLegacyCategory(exercise.category || 'Otros');
              const isOwned = !exercise.ownerUserId || !membership.userId || exercise.ownerUserId === membership.userId;
              return (
                <ExerciseCard
                  key={`${libraryTab}-${exercise.id}`}
                  exercise={exercise} variant={libraryTab} hasClub={Boolean(membership.club)} isOwned={isOwned}
                  categoryLabel={mappedCat} categoryBadgeClass={getCategoryColor(mappedCat)}
                  isExportingVideo={exportingVideoId === exercise.id} exportProgress={exportProgress}
                  isBusyVideo={Boolean(exportingVideoId)} isExportingPdf={exportingPdfId === exercise.id}
                  isCloning={cloningId === exercise.id} isCloned={Boolean(clonedIds[exercise.id])}
                  onPreview={() => setPreviewExercise(exercise)}
                  onOpenInBoard={() => { loadExerciseToBoard(exercise); onNavigate?.('tactics'); }}
                  onExportVideo={async () => {
                    const scenes = exercise.scenes?.length ? exercise.scenes : exercise.frames || [];
                    if (scenes.length < 2 || exportingVideoId) return;
                    setExportingVideoId(exercise.id); setExportProgress(0);
                    try {
                      const { exportTacticalVideo } = await import('../services/tacticalVideoExport');
                      await exportTacticalVideo({ title: exercise.title, category: mappedCat, modality: exercise.format || exercise.modality || 'Universal', boardState: exercise.boardState, scenes }, setExportProgress);
                    } finally { setExportingVideoId(null); setExportProgress(0); }
                  }}
                  onExportPdf={async () => { setExportingPdfId(exercise.id); try { await exportExerciseToPDF(exercise); } finally { setExportingPdfId(null); } }}
                  onCloneToPrivate={libraryTab !== 'private' ? async () => {
                    setCloningId(exercise.id);
                    try { await cloneExerciseToPrivate(exercise, exercise.thumbnailUrl || renderTacticalThumbnail(exercise)); setClonedIds(prev => ({ ...prev, [exercise.id]: true })); notify(`"${exercise.title}" clonado en Mis Ejercicios.`); } finally { setCloningId(null); }
                  } : undefined}
                  onChangeVisibility={isOwned && membership.club ? nextVis => void handleChangeVisibility(exercise, nextVis) : undefined}
                  onToggleShare={libraryTab === 'private' ? async () => {
                    const upd = await toggleShareExercise(exercise, activeTeam?.name || 'Entrenador AM Manager');
                    notify(upd.isSharedToCommunity ? `"${upd.title}" compartido.` : `"${upd.title}" vuelto a privado.`);
                  } : undefined}
                  onEdit={libraryTab === 'private' ? () => {
                    setEditingExercise(exercise.id);
                    setEditForm({ title: exercise.title || '', category: mappedCat, modality: exercise.modality || 'Universal', duration: exercise.duration || exercise.durationMin || 20, notes: exercise.notes || exercise.description || '' });
                  } : undefined}
                  onDelete={libraryTab === 'private' ? () => { if (window.confirm('¿Eliminar este ejercicio privado?')) void deleteExercise(exercise.id); } : undefined}
                />
              );
            })}
          </div>
        )
      )}

      <LibraryModals
        editingExerciseId={editingExercise} editForm={editForm} onChangeEditForm={setEditForm}
        onSaveEdit={async () => {
          const ex = savedExercises.find(e => e.id === editingExercise);
          if (!ex) return;
          await saveExercise({ ...ex, ...editForm, modality: editForm.modality as 'F7' | 'F11' | 'Universal', thumbnailUrl: ex.thumbnailUrl || renderTacticalThumbnail(ex) });
          setEditingExercise(null); notify('Ejercicio actualizado.');
        }}
        onCloseEdit={() => setEditingExercise(null)}
        showManageCategories={showManageCategories} customCategories={customCategories || []}
        newCategoryName={newCategoryName} onChangeNewCategoryName={setNewCategoryName}
        onAddCategory={() => {
          const cat = newCategoryName.trim();
          if (cat && !(customCategories || []).includes(cat)) { updateCustomCategories([...(customCategories || []), cat]); setNewCategoryName(''); }
        }}
        onRemoveCategory={cat => updateCustomCategories((customCategories || []).filter(c => c !== cat))}
        onCloseCategories={() => setShowManageCategories(false)}
      />

      {previewExercise && <ExercisePreviewModal exercise={previewExercise} onClose={() => setPreviewExercise(null)} />}
    </div>
  );
}

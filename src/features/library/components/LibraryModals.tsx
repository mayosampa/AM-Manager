import React from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { COMMUNITY_CATEGORIES } from '../../../services/officialCommunityExercises';

interface EditFormState {
  title: string;
  category: string;
  modality: string;
  duration: number;
  notes: string;
}

interface LibraryModalsProps {
  editingExerciseId: string | null;
  editForm: EditFormState;
  onChangeEditForm: React.Dispatch<React.SetStateAction<EditFormState>>;
  onSaveEdit: () => void;
  onCloseEdit: () => void;
  showManageCategories: boolean;
  customCategories: string[];
  newCategoryName: string;
  onChangeNewCategoryName: (v: string) => void;
  onAddCategory: () => void;
  onRemoveCategory: (cat: string) => void;
  onCloseCategories: () => void;
}

export const LibraryModals: React.FC<LibraryModalsProps> = ({
  editingExerciseId,
  editForm,
  onChangeEditForm,
  onSaveEdit,
  onCloseEdit,
  showManageCategories,
  customCategories,
  newCategoryName,
  onChangeNewCategoryName,
  onAddCategory,
  onRemoveCategory,
  onCloseCategories,
}) => {
  return (
    <>
      {editingExerciseId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
          <div className="max-h-[90vh] overflow-y-auto custom-scrollbar bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl">
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-base font-bold text-slate-900">Editar Ejercicio</h2>
              <button type="button" onClick={onCloseEdit} className="text-slate-400 hover:text-slate-800 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Título</label>
                <input type="text" value={editForm.title} onChange={e => onChangeEditForm({ ...editForm, title: e.target.value })} className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#059669]" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Duración (min)</label>
                  <input type="number" min="1" value={editForm.duration} onChange={e => onChangeEditForm({ ...editForm, duration: parseInt(e.target.value, 10) || 20 })} className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#059669]" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Categoría</label>
                  <select value={editForm.category} onChange={e => onChangeEditForm({ ...editForm, category: e.target.value })} className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#059669]">
                    {Array.from(new Set([...(customCategories || []), ...COMMUNITY_CATEGORIES])).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Modalidad</label>
                <select value={editForm.modality} onChange={e => onChangeEditForm({ ...editForm, modality: e.target.value })} className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#059669]">
                  <option value="Universal">Universal</option>
                  <option value="F7">Fútbol 7</option>
                  <option value="F11">Fútbol 11</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Notas / Explicación</label>
                <textarea value={editForm.notes} onChange={e => onChangeEditForm({ ...editForm, notes: e.target.value })} className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#059669] resize-y min-h-[100px]" />
              </div>
            </div>
            <div className="flex gap-3 px-6 py-4 bg-slate-50 border-t border-slate-200">
              <button type="button" onClick={onCloseEdit} className="flex-1 px-4 py-2.5 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer">Cancelar</button>
              <button type="button" onClick={onSaveEdit} className="flex-1 px-4 py-2.5 text-xs font-bold text-white bg-[#059669] rounded-lg hover:bg-[#047857] cursor-pointer">Guardar Cambios</button>
            </div>
          </div>
        </div>
      )}

      {showManageCategories && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
          <div className="max-h-[90vh] overflow-y-auto custom-scrollbar bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl">
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-base font-bold text-slate-900">Gestionar Categorías</h2>
              <button type="button" onClick={onCloseCategories} className="text-slate-400 hover:text-slate-800 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-5">
              <div className="flex gap-2">
                <input type="text" placeholder="Nueva categoría..." value={newCategoryName} onChange={e => onChangeNewCategoryName(e.target.value)} onKeyDown={e => e.key === 'Enter' && onAddCategory()} className="flex-1 bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#059669]" />
                <button type="button" onClick={onAddCategory} disabled={!newCategoryName.trim()} className="flex items-center justify-center px-3.5 bg-[#059669] text-white rounded-lg font-bold hover:bg-[#047857] disabled:opacity-50 cursor-pointer"><Plus className="w-4 h-4" /></button>
              </div>
              <div className="flex flex-col gap-2 max-h-64 overflow-y-auto custom-scrollbar">
                {(customCategories || []).map(cat => (
                  <div key={cat} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
                    <span className="text-slate-800 text-sm font-semibold">{cat}</span>
                    <button type="button" onClick={() => onRemoveCategory(cat)} className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200">
              <button type="button" onClick={onCloseCategories} className="w-full px-4 py-2.5 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer">Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

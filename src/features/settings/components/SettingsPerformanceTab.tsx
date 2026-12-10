import React, { useState } from 'react';
import { Plus, Tags, X } from 'lucide-react';
import { useTeam } from '../../../context/TeamContext';
import { StatsCatalogConfigPanel } from '../../performance/components/StatsCatalogConfigPanel';

export const SettingsPerformanceTab: React.FC = () => {
  const { customCategories, updateCustomCategories } = useTeam();
  const [newCategory, setNewCategory] = useState('');

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    if (!customCategories.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
      await updateCustomCategories([...customCategories, trimmed]);
    }
    setNewCategory('');
  };

  const handleRemoveCategory = async (cat: string) => {
    await updateCustomCategories(customCategories.filter(c => c !== cat));
  };

  return (
    <div className="space-y-5">
      <StatsCatalogConfigPanel />

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
          <Tags className="w-4 h-4 text-[#059669]" />
          <div>
            <h2 className="text-[13px] font-bold text-slate-900">Categorías de Tareas</h2>
            <p className="text-[11px] text-slate-500">
              Etiquetas disponibles al clasificar ejercicios en Biblioteca, Pizarra Táctica y Preparación de Sesiones.
            </p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input
              type="text"
              value={newCategory}
              onChange={e => setNewCategory(e.target.value)}
              placeholder="Nueva categoría (ej. Rondo, Finalización, ABP)"
              className="flex-1 h-9 bg-white border border-slate-300 rounded-lg px-3 text-[13px] text-slate-900 focus:border-[#059669] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newCategory.trim()}
              className="h-9 px-3.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" /> Añadir
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {customCategories.map(cat => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 text-[12px] font-medium"
              >
                <span>{cat}</span>
                {customCategories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => void handleRemoveCategory(cat)}
                    title={`Eliminar ${cat}`}
                    className="text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

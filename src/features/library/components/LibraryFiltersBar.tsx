import React from 'react';
import { Globe, Lock, Search, Settings, Shield } from 'lucide-react';

interface LibraryFiltersBarProps {
  librarySection: 'exercises' | 'sessions';
  onChangeSection: (section: 'exercises' | 'sessions') => void;
  libraryTab: 'private' | 'club' | 'community';
  onChangeTab: (tab: 'private' | 'club' | 'community') => void;
  hasClub: boolean;
  counts: { private: number; club: number; community: number };
  selectedCategory: string;
  categories: string[];
  onChangeCategory: (cat: string) => void;
  selectedModality: 'Todas' | 'F7' | 'F11';
  onChangeModality: (mod: 'Todas' | 'F7' | 'F11') => void;
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  onOpenCategoriesModal: () => void;
}

export const LibraryFiltersBar: React.FC<LibraryFiltersBarProps> = ({
  librarySection,
  onChangeSection,
  libraryTab,
  onChangeTab,
  hasClub,
  counts,
  selectedCategory,
  categories,
  onChangeCategory,
  selectedModality,
  onChangeModality,
  searchQuery,
  onChangeSearch,
  onOpenCategoriesModal,
}) => {
  return (
    <>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-slate-200 gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            {librarySection === 'exercises' ? 'Biblioteca de Ejercicios' : 'Biblioteca de Sesiones'}
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Gestiona tareas privadas, la biblioteca compartida de tu club y plantillas listas para pizarra, MP4 y PDF
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="inline-flex p-1 bg-slate-100 border border-slate-200 rounded-lg gap-1">
            <button type="button" onClick={() => onChangeSection('exercises')} className={`h-7 px-3 rounded-md text-xs font-semibold cursor-pointer ${librarySection === 'exercises' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>Ejercicios</button>
            <button type="button" onClick={() => onChangeSection('sessions')} className={`h-7 px-3 rounded-md text-xs font-semibold cursor-pointer ${librarySection === 'sessions' ? 'bg-white text-[#059669] shadow-xs' : 'text-slate-600'}`}>Sesiones</button>
          </div>
          {librarySection === 'exercises' && (
            <>
              <button type="button" onClick={onOpenCategoriesModal} className="h-9 flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 px-3 rounded-lg text-xs font-semibold hover:bg-slate-50 cursor-pointer">
                <Settings className="w-3.5 h-3.5 text-slate-500" /> Categorías
              </button>
              <div className="relative flex-1 md:w-60">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input type="text" placeholder="Buscar tarea..." value={searchQuery} onChange={e => onChangeSearch(e.target.value)} className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:border-[#059669]" />
              </div>
            </>
          )}
        </div>
      </div>

      {librarySection === 'exercises' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap p-1 bg-slate-100 border border-slate-200 rounded-xl gap-1">
              <button type="button" onClick={() => onChangeTab('private')} className={`h-9 px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${libraryTab === 'private' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>
                <Lock className="w-3.5 h-3.5 text-slate-500" /> Mis Ejercicios ({counts.private})
              </button>
              {hasClub && (
                <button type="button" onClick={() => onChangeTab('club')} className={`h-9 px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${libraryTab === 'club' ? 'bg-white text-[#059669] shadow-xs border border-emerald-200' : 'text-slate-600'}`}>
                  <Shield className="w-3.5 h-3.5 text-[#059669]" /> 🛡️ Mi Club ({counts.club})
                </button>
              )}
              <button type="button" onClick={() => onChangeTab('community')} className={`h-9 px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${libraryTab === 'community' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'}`}>
                <Globe className="w-3.5 h-3.5 text-[#059669]" /> Comunidad ({counts.community})
              </button>
            </div>
            <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200">
              {(['Todas', 'F11', 'F7'] as const).map(mod => (
                <button key={mod} type="button" onClick={() => onChangeModality(mod)} className={`h-6 px-2.5 rounded-md font-mono text-[11px] font-bold cursor-pointer ${selectedModality === mod ? 'bg-slate-900 text-white' : 'text-slate-500'}`}>
                  {mod === 'Todas' ? 'Todos' : mod}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto w-full custom-scrollbar pb-1">
            {categories.map(cat => (
              <button key={cat} type="button" onClick={() => onChangeCategory(cat)} className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap border cursor-pointer ${selectedCategory === cat ? 'bg-[#059669] text-white border-[#059669]' : 'bg-white text-slate-600 border-slate-200'}`}>
                {cat}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
};

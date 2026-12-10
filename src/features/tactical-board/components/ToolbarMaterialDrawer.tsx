import React from 'react';
import { MATERIAL_ITEMS, ZONE_OVERLAYS } from './materialCatalog';

interface ToolbarMaterialDrawerProps {
  laneOverlay: string | undefined;
  onAddToken: (type: any) => void;
  onCloseDrawer: () => void;
  onSetLaneOverlay: (overlay: any) => void;
}

export const ToolbarMaterialDrawer: React.FC<ToolbarMaterialDrawerProps> = ({
  laneOverlay,
  onAddToken,
  onCloseDrawer,
  onSetLaneOverlay,
}) => {
  return (
    <div className="p-2.5 sm:p-3.5 space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-8 gap-1.5 sm:gap-2">
        {MATERIAL_ITEMS.map(item => (
          <button
            key={item.type}
            type="button"
            draggable
            onDragStart={e => {
              e.dataTransfer.setData('application/json', JSON.stringify({ tokenType: item.type }));
              e.dataTransfer.effectAllowed = 'copy';
            }}
            onClick={() => {
              onAddToken(item.type as any);
              if (item.type === 'text') onCloseDrawer();
            }}
            className="flex flex-col items-center justify-center gap-1 p-1.5 sm:p-2 bg-slate-50 border border-slate-200 rounded-lg hover:border-emerald-400 hover:bg-emerald-50/40 text-slate-700 hover:text-slate-900 transition-all group shadow-xs cursor-pointer"
          >
            <div className="h-6 sm:h-7 flex items-center justify-center">{item.icon}</div>
            <span className="text-[9.5px] font-bold text-slate-700 uppercase tracking-wide text-center leading-tight">
              {item.label}
            </span>
          </button>
        ))}
      </div>

      <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Zonas Tácticas:</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {ZONE_OVERLAYS.map(({ id, label, icon: IconComp }) => (
            <button
              key={id}
              type="button"
              onClick={() => onSetLaneOverlay(id as any)}
              className={`h-7 px-2 rounded-md border text-[10.5px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                laneOverlay === id
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                  : 'bg-slate-50 border-slate-200 hover:border-emerald-300 text-slate-700'
              }`}
            >
              <IconComp className="w-3 h-3 text-[#059669]" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { Check, X, Wrench, Trash2 } from 'lucide-react';
import { Equipment } from '../../types';

interface EquipmentCardProps {
  equipment: Equipment;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export const EquipmentCard: React.FC<EquipmentCardProps> = ({ equipment, onToggle, onDelete }) => {
  return (
    <div className="p-3 rounded-xl border border-border/80 bg-surface flex items-center justify-between gap-3 hover:border-border-strong transition-all">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs ${equipment.isAvailable ? 'bg-primary/20 text-primary-text' : 'bg-surface-raised text-subtle-foreground'
            }`}
        >
          <Wrench className="w-4 h-4" />
        </div>
        <div className="flex flex-col gap-1">
          <div className="truncate">
            <h4 className="text-xs font-semibold text-foreground truncate">{equipment.name}</h4>
            <div className="flex gap-1 items-center">
              <span className="text-[10px] text-subtle-foreground uppercase font-medium">{equipment.category}</span>
            </div>
          </div>
          <div className="flex gap-1">
            {equipment.measurement?.map((measurement, index) => (
              <span key={index} className="text-[10px] font-medium bg-surface-raised text-muted-foreground px-2 py-0.5 rounded-full border border-border-strong/60 flex items-center gap-1">
                {measurement.amount} {measurement.unit}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => onToggle(equipment.id)}
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all border ${equipment.isAvailable
            ? 'bg-success/10 border-success/40 text-success'
            : 'bg-surface-raised border-border-strong text-subtle-foreground'
            }`}
        >
          {equipment.isAvailable ? (
            <>
              <Check className="w-3 h-3" /> Ready
            </>
          ) : (
            <>
              <X className="w-3 h-3" /> Inactive
            </>
          )}
        </button>

        <button
          onClick={() => onDelete(equipment.id)}
          className="p-1 text-subtle-foreground hover:text-danger transition-colors"
          title="Delete Tool"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

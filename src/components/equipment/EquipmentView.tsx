import React from 'react';
import { Plus } from 'lucide-react';
import { Equipment } from '../../types';
import { EquipmentCard } from './EquipmentCard';

export interface EquipmentViewProps {
  equipment: Equipment[];
  onAddEquipment: () => void;
  onToggleEquipment: (id: string) => void;
  onDeleteEquipment: (id: string) => void;
}

export const EquipmentView: React.FC<EquipmentViewProps> = ({
  equipment,
  onAddEquipment,
  onToggleEquipment,
  onDeleteEquipment,
}) => {
  return (
    <div className="space-y-3.5 pt-4 pb-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-foreground">Kitchen Tools & Appliances</h2>
          <p className="text-[11px] text-muted-foreground">Toggle what's clean and ready to cook with.</p>
        </div>

        <button
          onClick={onAddEquipment}
          className="flex items-center gap-1 px-3 py-1.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/20 active:scale-95"
        >
          <Plus className="w-3.5 h-3.5" /> Add Tool
        </button>
      </div>

      <div className="grid grid-cols-1 @[36rem]:grid-cols-2 @[56rem]:grid-cols-3 gap-2">
        {equipment.map((tool) => (
          <EquipmentCard
            key={tool.id}
            equipment={tool}
            onToggle={onToggleEquipment}
            onDelete={onDeleteEquipment}
          />
        ))}
      </div>
    </div>
  );
};

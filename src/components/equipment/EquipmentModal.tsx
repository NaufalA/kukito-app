import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { EquimentMeasurement, Equipment, EquipmentCategory } from '../../types';

interface EquipmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (equipment: Omit<Equipment, 'id'>) => void;
}

export const EquipmentModal: React.FC<EquipmentModalProps> = ({ isOpen, onClose, onAdd }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<EquipmentCategory>('cookware');
  const [measurements, setMeasurement] = useState<EquimentMeasurement[]>([]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd({
      name: name.trim(),
      category,
      isAvailable: true,
      measurement: measurements,
    });
    setName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-surface-sunken/80 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
          <h2 className="text-base font-bold text-primary-foreground">Add Kitchen Tool or Appliance</h2>
          <button onClick={onClose} className="p-1 text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">Equipment Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Cast Iron Skillet, Food Processor"
              className="w-full bg-input border border-border rounded-xl px-3 py-2 text-base text-primary-foreground focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as EquipmentCategory)}
              className="w-full bg-input border border-border rounded-xl px-3 py-2 text-base text-primary-foreground focus:outline-none focus:border-primary capitalize"
            >
              <option value="cookware">Cookware (Pans, Pots, Skillets)</option>
              <option value="appliances">Appliances (Air Fryer, Blender, Rice Cooker)</option>
              <option value="prep">Prep Tools (Knives, Boards, Peelers)</option>
              <option value="measuring">Measuring Tools (Tablespoon, Teaspoon, Cup, etc.)</option>
              <option value="baking">Baking & Roasting (Oven, Trays, Molds)</option>
              <option value="other">Other Gadgets</option>
            </select>
          </div>

          {(category === 'measuring' || category === 'baking') && (
            <>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-muted-foreground mb-1">Measurements</label>
                <button
                  onClick={() => setMeasurement([...measurements, { amount: 0, unit: '' }])}
                  className="w-7 h-7 rounded-lg bg-surface-raised text-muted-foreground hover:text-foreground hover:bg-border-strong flex items-center justify-center active:scale-95 transition-all border border-border-strong/60"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              {measurements.map((measurement, index) => (
                <div>
                  <div key={index} className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-muted-foreground mb-1">Amount</label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={measurement.amount}
                        onChange={(e) => setMeasurement((prevMeasurements) => {
                          const newMeasurements = [...prevMeasurements];
                          newMeasurements[index] = {
                            ...prevMeasurements[index],
                            amount: parseFloat(e.target.value),
                          };
                          return newMeasurements;
                        })}
                        className="w-full bg-input border border-border rounded-xl px-3 py-2 text-base text-primary-foreground focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-muted-foreground mb-1">Unit</label>
                      <input
                        type="text"
                        required
                        value={measurement.unit}
                        onChange={(e) => setMeasurement((prevMeasurements) => {
                          const newMeasurements = [...prevMeasurements];
                          newMeasurements[index] = {
                            ...prevMeasurements[index],
                            unit: e.target.value,
                          };
                          return newMeasurements;
                        })}
                        placeholder="g, ml, pcs, cups, tbsp"
                        className="w-full bg-input border border-border rounded-xl px-3 py-2 text-base text-primary-foreground focus:outline-none focus:border-primary"
                      />
                    </div>
                    <button
                      onClick={() => setMeasurement(measurements.filter((_, i) => i !== index))}
                      className="p-1 text-subtle-foreground hover:text-danger transition-colors"
                      title="Delete Tool"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}

          <div className="pt-3 border-t border-border flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/20 active:scale-95"
            >
              Save Equipment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

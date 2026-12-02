import React, { useState } from 'react';
import { X, Minus, Plus, AlertCircle, Sparkles, Check, RotateCcw, AlertTriangle } from 'lucide-react';
import { Recipe, Ingredient, DeductionItem, Equipment } from '../../types';

interface DeductionModalProps {
  isOpen: boolean;
  recipe: Recipe;
  inventory: Ingredient[];
  equipment: Equipment[];
  onClose: () => void;
  onConfirmDeduction: (items: DeductionItem[]) => void;
}

export const DeductionModal: React.FC<DeductionModalProps> = ({
  isOpen,
  recipe,
  inventory,
  equipment,
  onClose,
  onConfirmDeduction,
}) => {
  if (!isOpen) return null;

  // Build deduction items list matched against inventory
  const [deductionItems, setDeductionItems] = useState<DeductionItem[]>(() => {
    const equipmentWithMeasurement = equipment.filter((eq) => eq.measurement)

    return recipe.ingredients.map((recIng) => {
      const matched = inventory.find((inv) =>
        inv.name.toLowerCase() === recIng.name.toLowerCase()
      );

      let deductAmount = recIng.amount;
      let unitDifferent = false;
      // convert deduction amount if units is different
      if (matched && matched.unit !== recIng.unit) {
        unitDifferent = true;
        // find equipment that have recipe unit measurement
        let measuringEq = equipmentWithMeasurement.find(
          (eq) => eq.measurement?.find((m) => m.unit === recIng.unit)
        )

        if (measuringEq) {
          // find measurement for stock unit
          const matchedMeasurement = measuringEq.measurement?.find(
            (m) => m.unit === matched.unit
          )

          if (matchedMeasurement) {
            deductAmount = recIng.amount * matchedMeasurement?.amount
          }
        }
      }

      return {
        ingredientId: matched?.id || 'unmatched-' + recIng.name,
        ingredientName: matched ? matched.name : recIng.name,
        currentStock: matched ? matched.quantity : 0,
        recipeAmount: recIng.amount,
        recipeUnit: recIng.unit,
        unitDifferent,
        deductAmount, // Initialized to recipe amount, editable by user!
        unit: matched ? matched.unit : recIng.unit,
        isExcluded: !matched, // Exclude by default if not in stock
      };
    });
  });

  const updateDeductAmount = (index: number, delta: number) => {
    setDeductionItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const newAmount = Math.max(0, parseFloat((item.deductAmount + delta).toFixed(2)));
        return { ...item, deductAmount: newAmount };
      })
    );
  };

  const setDeductDirectly = (index: number, val: number) => {
    setDeductionItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, deductAmount: Math.max(0, val) } : item))
    );
  };

  const toggleExclude = (index: number) => {
    setDeductionItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, isExcluded: !item.isExcluded } : item))
    );
  };

  const handleConfirm = () => {
    const activeDeductions = deductionItems.filter(
      (item) => !item.isExcluded && item.deductAmount > 0 && !item.ingredientId.startsWith('unmatched-')
    );
    onConfirmDeduction(activeDeductions);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-surface-sunken/85 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl p-5 shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-3 mb-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-primary-text">Inventory Auto-Deduct</span>
            <h2 className="text-base font-bold text-primary-foreground flex items-center gap-1.5">
              Review Used Ingredients 🤌
            </h2>
          </div>
          <button onClick={onClose} className="p-1 text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-muted-foreground mb-3">
          Adjust the numbers below to match what you actually used, or uncheck items you didn't use.
        </p>

        {/* List of Ingredients to Deduct */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {deductionItems.map((item, idx) => {
            const isUnmatched = item.ingredientId.startsWith('unmatched-');
            const remaining = item.currentStock - item.deductAmount;
            const willBeDepleted = remaining <= 0;

            return (
              <div
                key={item.ingredientName + idx}
                className={`p-3 rounded-xl border transition-all ${item.isExcluded
                  ? 'bg-surface/50 border-border/60 opacity-50'
                  : 'bg-surface-sunken border-border'
                  }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={!item.isExcluded}
                      onChange={() => toggleExclude(idx)}
                      disabled={isUnmatched}
                      className="w-4 h-4 rounded border-border-strong bg-surface-raised text-primary focus:ring-0 cursor-pointer"
                    />
                    <span className="text-xs font-semibold text-primary-foreground truncate">
                      {`${item.ingredientName} (recipe: ${item.recipeAmount} ${item.recipeUnit})`}
                    </span>
                    {item.unitDifferent && (
                      <span
                        title="Recipe and stock units are different please review the deduction amount"
                      >
                        <AlertTriangle className="w-2.5 h-2.5 text-warning" />
                      </span>
                    )}
                  </label>

                  {isUnmatched ? (
                    <span className="text-[10px] bg-surface-raised text-muted-foreground px-2 py-0.5 rounded-full border border-border-strong">
                      Not in pantry
                    </span>
                  ) : (
                    <div className="text-[11px] text-muted-foreground">
                      Stock: <span className="font-medium text-muted-foreground">{item.currentStock} {item.unit}</span>
                      {!item.isExcluded && (
                        <span className={`ml-1.5 font-bold ${willBeDepleted ? 'text-danger' : 'text-success'}`}>
                          → {remaining > 0 ? remaining : 0} {item.unit}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {!item.isExcluded && !isUnmatched && (
                  <div className="flex items-center justify-between bg-surface px-2.5 py-1.5 rounded-lg border border-border/80">
                    <span className="text-[11px] text-muted-foreground font-medium">Deduct quantity:</span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateDeductAmount(idx, -1)}
                        className="w-6 h-6 rounded bg-surface-raised text-muted-foreground hover:text-foreground flex items-center justify-center active:scale-95"
                      >
                        <Minus className="w-3 h-3" />
                      </button>

                      <input
                        type="number"
                        step="any"
                        value={item.deductAmount}
                        onChange={(e) => setDeductDirectly(idx, parseFloat(e.target.value) || 0)}
                        className="w-14 bg-input border border-border rounded px-1.5 py-0.5 text-center text-base font-bold text-primary-foreground focus:outline-none focus:border-primary"
                      />
                      <span className="text-[11px] text-muted-foreground">{item.unit}</span>

                      <button
                        type="button"
                        onClick={() => updateDeductAmount(idx, 1)}
                        className="w-6 h-6 rounded bg-surface-raised text-muted-foreground hover:text-foreground flex items-center justify-center active:scale-95"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Confirmation Footer */}
        <div className="pt-3.5 border-t border-border flex items-center justify-between gap-3 mt-auto">
          <button
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            className="flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/20 active:scale-95"
          >
            <Check className="w-4 h-4" /> Confirm & Update Inventory
          </button>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { Plus, Minus, AlertTriangle, Edit3, Trash2 } from 'lucide-react';
import { Ingredient } from '../../types';

interface IngredientCardProps {
  ingredient: Ingredient;
  onUpdateQuantity: (id: string, delta: number) => void;
  onEdit: (ingredient: Ingredient) => void;
  onDelete: (id: string) => void;
}

export const IngredientCard: React.FC<IngredientCardProps> = ({
  ingredient,
  onUpdateQuantity,
  onEdit,
  onDelete,
}) => {
  const isLowStock =
    ingredient.lowStockThreshold !== undefined &&
    ingredient.quantity <= ingredient.lowStockThreshold &&
    ingredient.quantity > 0;
  const isDepleted = ingredient.quantity <= 0;

  return (
    <div
      className={`p-3.5 rounded-xl border bg-surface transition-all flex items-center justify-between gap-2.5 ${
        isDepleted
          ? 'border-danger/40 opacity-70'
          : isLowStock
          ? 'border-warning/40 bg-warning/10'
          : 'border-border/80 hover:border-border-strong'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-sm font-semibold text-foreground truncate">{ingredient.name}</h3>
          {isDepleted && (
            <span className="text-[10px] font-bold uppercase tracking-wider bg-danger/20 text-danger px-1.5 py-0.5 rounded border border-danger/30 shrink-0 whitespace-nowrap">
              Out
            </span>
          )}
          {isLowStock && (
            <span className="text-[10px] font-semibold bg-warning/20 text-warning px-1.5 py-0.5 rounded border border-warning/30 flex items-center gap-0.5 shrink-0 whitespace-nowrap">
              <AlertTriangle className="w-2.5 h-2.5" /> Low
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
          <span className="capitalize font-medium text-muted-foreground">
            {ingredient.quantity} {ingredient.unit}
          </span>
          <span>•</span>
          <span className="capitalize text-[11px] text-subtle-foreground">{ingredient.location}</span>
        </div>
      </div>

      {/* Quick Stepper & Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={() => onUpdateQuantity(ingredient.id, -1)}
          disabled={ingredient.quantity <= 0}
          className="w-7 h-7 rounded-lg bg-surface-raised text-muted-foreground hover:text-foreground hover:bg-border-strong flex items-center justify-center disabled:opacity-30 disabled:pointer-events-none active:scale-95 transition-all border border-border-strong/60"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>

        <span className="w-8 text-center text-xs font-bold text-foreground">
          {ingredient.quantity}
        </span>

        <button
          onClick={() => onUpdateQuantity(ingredient.id, 1)}
          className="w-7 h-7 rounded-lg bg-surface-raised text-muted-foreground hover:text-foreground hover:bg-border-strong flex items-center justify-center active:scale-95 transition-all border border-border-strong/60"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={() => onEdit(ingredient)}
          className="p-1.5 text-subtle-foreground hover:text-foreground transition-colors ml-1"
        >
          <Edit3 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

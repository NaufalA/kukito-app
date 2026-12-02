import React, { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import { Recipe } from '../../types';

interface ListStepsProps {
  recipe: Recipe;
  completedSteps: number[];
  onToggleStep: (idx: number) => void;
  /** Scrolls this step into view once on mount (used when switching from paged). */
  initialScrollIndex?: number;
}

/** Today's vertical checklist, behaviorally unchanged from the original modal. */
export const ListSteps: React.FC<ListStepsProps> = ({
  recipe,
  completedSteps,
  onToggleStep,
  initialScrollIndex,
}) => {
  const stepRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    if (initialScrollIndex === undefined) return;
    stepRefs.current[initialScrollIndex]?.scrollIntoView({ block: 'center' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex-1 overflow-y-auto space-y-3 pr-1">
      <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
        Steps ({completedSteps.length}/{recipe.steps.length} done)
      </h3>

      {recipe.steps.map((step, idx) => {
        const isDone = completedSteps.includes(idx);
        return (
          <div
            key={idx}
            ref={(element) => {
              stepRefs.current[idx] = element;
            }}
            onClick={() => onToggleStep(idx)}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer flex gap-3 ${
              isDone
                ? 'bg-success/10 border border-success/40 text-muted-foreground'
                : 'bg-surface border-border hover:border-border-strong text-foreground'
            }`}
          >
            <div
              className={`w-6 h-6 rounded-lg shrink-0 flex items-center justify-center font-bold text-xs ${
                isDone
                  ? 'bg-success text-success-foreground'
                  : 'bg-surface-raised text-muted-foreground border border-border-strong'
              }`}
            >
              {isDone ? <Check className="w-3.5 h-3.5" /> : idx + 1}
            </div>
            <div className="flex flex-col gap-1">
              <p className={`text-xs leading-relaxed ${isDone ? 'line-through opacity-70' : ''}`}>
                {step.headline}
              </p>
              <p className={`text-xs leading-relaxed ${isDone ? 'line-through opacity-70' : ''}`}>
                {step.description}
              </p>
              <div className="flex flex-wrap gap-1">
                {step.ingredientNames?.map((ingredient, index) => {
                  const ingredientSplit = ingredient.split('|');
                  if (ingredientSplit.length > 1) {
                    const ingredientName = ingredientSplit[0].trim();
                    const ingredientAmountAndUnit = ingredientSplit[1].trim();
                    return (
                      <span key={index} className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${isDone ? 'bg-surface-raised text-muted-foreground border border-border-strong/60' : 'bg-success/20 text-success border-success/30'} flex items-center gap-1`}>
                        {ingredientName} {ingredientAmountAndUnit}
                      </span>
                    );
                  }
                  const ingredientDetail = recipe.ingredients.find((item) => item.name === ingredient);
                  return ingredientDetail ? (
                    <span key={index} className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${isDone ? 'bg-surface-raised text-muted-foreground border border-border-strong/60' : 'bg-success/20 text-success border-success/30'} flex items-center gap-1`}>
                      {ingredientDetail.name} {ingredientDetail.amount} {ingredientDetail.unit}
                    </span>
                  ) : '';
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

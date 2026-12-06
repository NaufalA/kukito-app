import React, { useEffect, useRef } from 'react';
import { Check, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { Recipe } from '../../types';

interface PagedStepsProps {
  recipe: Recipe;
  completedSteps: number[];
  currentStep: number;
  onCurrentStepChange: (index: number) => void;
  onToggleStep: (index: number) => void;
  onFinishCooking: () => void;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One step per full-height page with swipe / scroll-snap navigation. */
export const PagedSteps: React.FC<PagedStepsProps> = ({
  recipe,
  completedSteps,
  currentStep,
  onCurrentStepChange,
  onToggleStep,
  onFinishCooking,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const total = recipe.steps.length;

  const goTo = (index: number) => {
    if (total === 0) return;
    const next = Math.min(Math.max(index, 0), total - 1);
    onCurrentStepChange(next);
    const track = trackRef.current;
    if (track) {
      track.scrollTo({
        left: next * track.clientWidth,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    }
  };

  // Align the track to currentStep on mount (e.g. after switching from list).
  useEffect(() => {
    const track = trackRef.current;
    if (!track || total === 0) return;
    track.scrollTo({ left: currentStep * track.clientWidth, behavior: 'auto' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track || total === 0 || track.clientWidth === 0) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    const clamped = Math.min(Math.max(index, 0), total - 1);
    if (clamped !== currentStep) onCurrentStepChange(clamped);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(currentStep - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(currentStep + 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goTo(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      goTo(total - 1);
    }
  };

  const markDoneAndAdvance = () => {
    if (!completedSteps.includes(currentStep)) onToggleStep(currentStep);
    if (currentStep < total - 1) goTo(currentStep + 1);
  };

  if (total === 0) {
    return (
      <div className="flex flex-1 min-h-0 flex-col items-center justify-center gap-4 text-center">
        <p className="text-sm font-semibold text-foreground">This recipe has no steps yet.</p>
        <button
          onClick={onFinishCooking}
          className="px-4 py-2.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-bold flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4" /> Dish Finished! Deduct Ingredients 🤌
        </button>
      </div>
    );
  }

const isLast = currentStep >= total - 1;
const progress = ((currentStep + 1) / total) * 100;

return (
  <div className="flex flex-1 min-h-0 flex-col">
    <div
      ref={trackRef}
      onScroll={handleScroll}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="Cooking steps"
      className="flex flex-1 min-h-0 snap-x snap-mandatory overflow-x-auto no-scrollbar focus:outline-none"
    >
      {recipe.steps.map((step, idx) => {
        const isDone = completedSteps.includes(idx);
        return (
          <section
            key={idx}
            aria-hidden={idx !== currentStep}
            className="min-w-full snap-center flex flex-col justify-center overflow-y-auto px-1 py-4"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-primary-text bg-primary/10 border border-primary/20 px-2.5 py-0.5 rounded-full">
                Step {idx + 1} of {total}
              </span>
              {isDone && (
                <span className="text-xs font-semibold text-success flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Done
                </span>
              )}
            </div>

            <h3 className="text-lg font-bold text-foreground leading-snug">
              {step.headline}
            </h3>
            <p className="text-base text-muted-foreground leading-relaxed mt-3">
              {step.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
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
          </section>
        );
      })}
    </div>

    <div className="shrink-0 pt-3 border-t border-border">
      <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-2">
        <span aria-live="polite">
          Step {currentStep + 1} of {total}
        </span>
        <span>{completedSteps.length} done</span>
      </div>
      <div className="h-1.5 rounded-full bg-border overflow-hidden mb-3">
        <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progress}%` }} />
      </div>

      <div className="flex items-center gap-2">
        {total > 1 && (
          <button
            type="button"
            onClick={() => goTo(currentStep - 1)}
            disabled={currentStep === 0}
            className="p-2.5 rounded-xl bg-surface-sunken text-foreground border border-border-strong hover:bg-border disabled:opacity-40 disabled:pointer-events-none active:scale-95 transition-all"
            aria-label="Previous step"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        {isLast ? (
          <button
            type="button"
            onClick={onFinishCooking}
            className="flex-1 py-2.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-2 active:scale-95"
          >
            <Sparkles className="w-4 h-4" /> Dish Finished! Deduct Ingredients 🤌
          </button>
        ) : (
          <button
            type="button"
            onClick={markDoneAndAdvance}
            className="flex-1 py-2.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-1.5 active:scale-95"
          >
            <Check className="w-4 h-4" /> Mark done & next
          </button>
        )}

        {total > 1 && (
          <button
            type="button"
            onClick={() => goTo(currentStep + 1)}
            disabled={isLast}
            className="p-2.5 rounded-xl bg-surface-sunken text-foreground border border-border-strong hover:bg-border disabled:opacity-40 disabled:pointer-events-none active:scale-95 transition-all"
            aria-label="Next step"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  </div>
);
}

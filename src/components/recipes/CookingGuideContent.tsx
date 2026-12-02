import React, { useState, useEffect } from 'react';
import { X, Play, Pause, RotateCcw, Clock, Sparkles } from 'lucide-react';
import { Recipe, CookingGuideLayout } from '../../types';
import { ListSteps } from './ListSteps';
import { PagedSteps } from './PagedSteps';
import { CookingGuideLayoutMenu } from './CookingGuideLayoutMenu';

interface CookingGuideContentProps {
  recipe: Recipe;
  layout: CookingGuideLayout;
  onChangeLayout: (layout: CookingGuideLayout) => void;
  onClose?: () => void;
  onFinishCooking: () => void;
}

/**
 * Single state owner for the cooking guide. `completedSteps`, `currentStep`,
 * and the timer live here so they survive layout switches. `layout` selects
 * the renderer (`ListSteps` or `PagedSteps`).
 */
export const CookingGuideContent: React.FC<CookingGuideContentProps> = ({
  recipe,
  layout,
  onChangeLayout,
  onClose,
  onFinishCooking,
}) => {
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  useEffect(() => {
    let interval: any;
    if (isTimerRunning && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev - 1);
      }, 1000);
    } else if (timerSeconds === 0 && isTimerRunning) {
      setIsTimerRunning(false);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timerSeconds]);

  const toggleStep = (idx: number) => {
    setCompletedSteps((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
    setCurrentStep(idx);
  };

  const startQuickTimer = (mins: number) => {
    setTimerSeconds(mins * 60);
    setIsTimerRunning(true);
  };

  const updateQuickTimer = (mins: number) => {
    setTimerSeconds((curr) => curr + mins * 60);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Top bar */}
      <div className="shrink-0 flex items-center justify-between gap-2 border-b border-border pb-3 mb-4">
        <div className="min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-primary-text">
            Cooking Guide Mode
          </span>
          <h2 className="text-base font-bold text-foreground truncate">
            {recipe.title}
          </h2>
        </div>
        <div className="shrink-0 flex items-center gap-1.5">
          <CookingGuideLayoutMenu layout={layout} onChange={onChangeLayout} />
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cooking guide"
              title="Close"
              className="p-1.5 bg-surface-raised text-muted-foreground rounded-xl hover:text-foreground transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Floating Interactive Timer Widget */}
      <div className="shrink-0 bg-surface border border-border rounded-2xl p-3.5 mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary-text">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase">Kitchen Timer</p>
            <p className="text-xl font-bold font-mono text-foreground tracking-wider">
              {formatTime(timerSeconds)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {timerSeconds > 0 && (
            <>
              <button
                onClick={() => updateQuickTimer(0.5)}
                className="px-2.5 py-1 bg-surface-raised text-xs text-muted-foreground rounded-lg hover:text-foreground"
              >
                +30s
              </button>
              <button
                onClick={() => setIsTimerRunning(!isTimerRunning)}
                className="p-2 rounded-xl bg-primary text-primary-foreground font-bold active:scale-95"
              >
                {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
            </>
          )}

          {timerSeconds === 0 ? (
            <div className="flex gap-1.5">
              <button
                onClick={() => startQuickTimer(1)}
                className="px-2.5 py-1 bg-surface-raised text-xs text-muted-foreground rounded-lg hover:text-foreground"
              >
                +1m
              </button>
              <button
                onClick={() => startQuickTimer(3)}
                className="px-2.5 py-1 bg-surface-raised text-xs text-muted-foreground rounded-lg hover:text-foreground"
              >
                +3m
              </button>
              <button
                onClick={() => startQuickTimer(5)}
                className="px-2.5 py-1 bg-surface-raised text-xs text-muted-foreground rounded-lg hover:text-foreground"
              >
                +5m
              </button>
              <button
                onClick={() => startQuickTimer(10)}
                className="px-2.5 py-1 bg-surface-raised text-xs text-muted-foreground rounded-lg hover:text-foreground"
              >
                +10m
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setIsTimerRunning(false);
                setTimerSeconds(0);
              }}
              className="p-2 text-muted-foreground hover:text-foreground"
              title="Reset Timer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Steps renderer */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1">
        {layout === 'list' ? (
          <ListSteps
            recipe={recipe}
            completedSteps={completedSteps}
            onToggleStep={toggleStep}
            initialScrollIndex={currentStep}
          />
        ) : (
          <PagedSteps
            recipe={recipe}
            completedSteps={completedSteps}
            currentStep={currentStep}
            onCurrentStepChange={setCurrentStep}
            onToggleStep={toggleStep}
            onFinishCooking={onFinishCooking}
          />
        )}
      </div>

      {/* Done & Deduct Button */}
      <div className="shrink-0 pt-4 border-t border-border">
        <button
          onClick={onFinishCooking}
          className="w-full py-3 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-bold transition-all shadow-lg shadow-primary/30 flex items-center justify-center gap-2 active:scale-98"
        >
          <Sparkles className="w-4 h-4" /> Dish Finished! Deduct Ingredients 🤌
        </button>
      </div>
    </div>
  );
};

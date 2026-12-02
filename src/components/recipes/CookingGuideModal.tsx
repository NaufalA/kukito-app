import React, { useState, useEffect } from 'react';
import { X, Check, Play, Pause, RotateCcw, Clock, Sparkles } from 'lucide-react';
import { Recipe } from '../../types';

interface CookingGuideModalProps {
  isOpen: boolean;
  recipe: Recipe;
  onClose: () => void;
  onFinishCooking: () => void;
}

export const CookingGuideModal: React.FC<CookingGuideModalProps> = ({
  isOpen,
  recipe,
  onClose,
  onFinishCooking,
}) => {
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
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

  if (!isOpen) return null;

  const toggleStep = (idx: number) => {
    setCompletedSteps((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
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
    <div className="fixed inset-0 z-50 bg-surface-sunken/95 flex flex-col p-4 max-w-md mx-auto">
      {/* Top bar */}
      <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-primary-text">Cooking Guide Mode</span>
          <h2 className="text-base font-bold text-foreground truncate max-w-[260px]">{recipe.title}</h2>
        </div>
        <button onClick={onClose} className="p-1.5 bg-surface-raised text-muted-foreground rounded-xl hover:text-foreground">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Floating Interactive Timer Widget */}
      <div className="bg-surface border border-border rounded-2xl p-3.5 mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary-text">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase">Kitchen Timer</p>
            <p className="text-xl font-bold font-mono text-primary-foreground tracking-wider">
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

      {/* Steps Checklist */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Steps ({completedSteps.length}/{recipe.steps.length} done)
        </h3>

        {recipe.steps.map((step, idx) => {
          const isDone = completedSteps.includes(idx);
          return (
            <div
              key={idx}
              onClick={() => toggleStep(idx)}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer flex gap-3 ${isDone
                ? 'bg-success/10 border border-success/40 text-muted-foreground'
                : 'bg-surface border-border hover:border-border-strong text-foreground'
                }`}
            >
              <div
                className={`w-6 h-6 rounded-lg shrink-0 flex items-center justify-center font-bold text-xs ${isDone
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
                    const ingredientSplit = ingredient.split('|')
                    if (ingredientSplit.length > 1) {
                      const ingredientName = ingredientSplit[0].trim();
                      const ingredientAmountAndUnit = ingredientSplit[1].trim();
                      return (
                        <span key={index} className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${isDone ? 'bg-surface-raised text-muted-foreground border border-border-strong/60' : 'bg-success/20 text-success border-success/30'} flex items-center gap-1`}>
                          {ingredientName} {ingredientAmountAndUnit}
                        </span>
                      )
                    }
                    const ingredientDetail = recipe.ingredients.find((item) => item.name === ingredient);
                    return ingredientDetail ? (
                      <span key={index} className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${isDone ? 'bg-surface-raised text-muted-foreground border border-border-strong/60' : 'bg-success/20 text-success border-success/30'} flex items-center gap-1`}>
                        {ingredientDetail.name} {ingredientDetail.amount} {ingredientDetail.unit}
                      </span>
                    ) : ''
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Done & Deduct Button */}
      <div className="pt-4 border-t border-border mt-auto">
        <button
          onClick={() => {
            onClose();
            onFinishCooking();
          }}
          className="w-full py-3 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-bold transition-all shadow-lg shadow-primary/30 flex items-center justify-center gap-2 active:scale-98"
        >
          <Sparkles className="w-4 h-4" /> Dish Finished! Deduct Ingredients 🤌
        </button>
      </div>
    </div>
  );
};

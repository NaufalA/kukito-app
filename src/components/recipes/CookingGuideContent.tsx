import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Clock,
  Sparkles,
  Volume2,
  VolumeX,
  BellRing,
} from 'lucide-react';
import { Recipe, CookingGuideLayout } from '../../types';
import {
  unlockTimerAudio,
  playTimerChime,
  notifyTimerFinished,
} from '../../services/timerAlert';
import { ListSteps } from './ListSteps';
import { PagedSteps } from './PagedSteps';
import { CookingGuideLayoutMenu } from './CookingGuideLayoutMenu';

interface CookingGuideContentProps {
  recipe: Recipe;
  layout: CookingGuideLayout;
  onChangeLayout: (layout: CookingGuideLayout) => void;
  onClose?: () => void;
  onFinishCooking: () => void;
  onTimerComplete?: (recipeTitle: string) => void;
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
  onTimerComplete,
}) => {
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const endsAtRef = useRef<number | null>(null);
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;
  const onTimerCompleteRef = useRef(onTimerComplete);
  onTimerCompleteRef.current = onTimerComplete;

  useEffect(() => {
    if (!isTimerRunning) return;
    if (endsAtRef.current === null) {
      endsAtRef.current = Date.now() + timerSeconds * 1000;
    }

    const tick = () => {
      if (endsAtRef.current === null) return;
      const remaining = Math.max(0, Math.ceil((endsAtRef.current - Date.now()) / 1000));
      setTimerSeconds(remaining);
      if (remaining <= 0) {
        endsAtRef.current = null;
        setIsTimerRunning(false);
        setTimerFinished(true);
        if (!isMutedRef.current) {
          playTimerChime();
        }
        notifyTimerFinished(recipe.title);
        onTimerCompleteRef.current?.(recipe.title);
      }
    };

    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [isTimerRunning, recipe.title]);

  const toggleStep = (idx: number) => {
    setCompletedSteps((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
    setCurrentStep(idx);
  };

  const startQuickTimer = (mins: number) => {
    unlockTimerAudio();
    const secs = Math.round(mins * 60);
    setTimerFinished(false);
    setTimerSeconds(secs);
    endsAtRef.current = Date.now() + secs * 1000;
    setIsTimerRunning(true);
  };

  const updateQuickTimer = (mins: number) => {
    unlockTimerAudio();
    const addSecs = Math.round(mins * 60);
    setTimerFinished(false);
    setTimerSeconds((curr) => {
      const next = curr + addSecs;
      if (isTimerRunning) {
        endsAtRef.current = Date.now() + next * 1000;
      }
      return next;
    });
  };

  const togglePauseTimer = () => {
    unlockTimerAudio();
    if (isTimerRunning) {
      if (endsAtRef.current !== null) {
        const remaining = Math.max(0, Math.ceil((endsAtRef.current - Date.now()) / 1000));
        setTimerSeconds(remaining);
      }
      endsAtRef.current = null;
      setIsTimerRunning(false);
    } else if (timerSeconds > 0) {
      setTimerFinished(false);
      endsAtRef.current = Date.now() + timerSeconds * 1000;
      setIsTimerRunning(true);
    }
  };

  const resetTimer = () => {
    endsAtRef.current = null;
    setIsTimerRunning(false);
    setTimerFinished(false);
    setTimerSeconds(0);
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
              className="p-1.5 bg-surface-sunken border border-border-strong text-foreground rounded-xl hover:bg-border transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Floating Interactive Timer Widget */}
      <div
        data-timer-finished={timerFinished ? 'true' : 'false'}
        className={`shrink-0 border rounded-2xl p-3.5 mb-4 flex flex-wrap items-center justify-between gap-2.5 transition-colors ${
          timerFinished
            ? 'bg-primary/10 border-primary'
            : 'bg-surface border-border'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
              timerFinished
                ? 'bg-primary text-primary-foreground border-primary animate-pulse'
                : 'bg-primary/10 border-primary/20 text-primary-text'
            }`}
          >
            {timerFinished ? <BellRing className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
          </div>
          <div>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase">
              {timerFinished ? "Time's up!" : 'Kitchen Timer'}
            </p>
            <p className="text-xl font-bold font-mono text-foreground tracking-wider">
              {formatTime(timerSeconds)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            aria-label={isMuted ? 'Unmute timer sound' : 'Mute timer sound'}
            aria-pressed={isMuted}
            title={isMuted ? 'Unmute timer sound' : 'Mute timer sound'}
            className="p-1.5 rounded-lg bg-surface-sunken border border-border-strong text-foreground hover:bg-border transition-colors"
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5 text-muted-foreground" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          {timerFinished ? (
            <>
              <button
                type="button"
                onClick={() => startQuickTimer(1)}
                className="px-2.5 py-1 bg-surface-sunken border border-border-strong text-xs font-medium text-foreground rounded-lg hover:bg-border transition-colors"
              >
                +1m
              </button>
              <button
                type="button"
                onClick={() => setTimerFinished(false)}
                className="px-3 py-1 bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold rounded-lg transition-colors active:scale-95"
              >
                Dismiss
              </button>
            </>
          ) : timerSeconds > 0 ? (
            <>
              <button
                type="button"
                onClick={() => updateQuickTimer(0.5)}
                className="px-2.5 py-1 bg-surface-sunken border border-border-strong text-xs font-medium text-foreground rounded-lg hover:bg-border transition-colors"
              >
                +30s
              </button>
              <button
                type="button"
                onClick={togglePauseTimer}
                aria-label={isTimerRunning ? 'Pause timer' : 'Resume timer'}
                className="p-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-bold active:scale-95 transition-colors"
              >
                {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={resetTimer}
                aria-label="Reset timer"
                className="p-1.5 rounded-lg bg-surface-sunken border border-border-strong text-foreground hover:bg-border transition-colors"
                title="Reset Timer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {[1, 3, 5, 10].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => startQuickTimer(mins)}
                  className="px-2.5 py-1 bg-surface-sunken border border-border-strong text-xs font-medium text-foreground rounded-lg hover:bg-border transition-colors"
                >
                  +{mins}m
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Steps renderer */}
      {layout === 'list' ? (
        <>
          <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1">
            <ListSteps
              recipe={recipe}
              completedSteps={completedSteps}
              onToggleStep={toggleStep}
              initialScrollIndex={currentStep}
            />
          </div>

          {/* Done & Deduct Button (list layout only; paged layout uses its own bottom bar) */}
          <div className="shrink-0 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onFinishCooking}
              className="w-full py-3 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-bold transition-all shadow-lg shadow-primary/30 flex items-center justify-center gap-2 active:scale-98"
            >
              <Sparkles className="w-4 h-4" /> Dish Finished! Deduct Ingredients 🤌
            </button>
          </div>
        </>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col">
          <PagedSteps
            recipe={recipe}
            completedSteps={completedSteps}
            currentStep={currentStep}
            onCurrentStepChange={setCurrentStep}
            onToggleStep={toggleStep}
            onFinishCooking={onFinishCooking}
          />
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { CheckCircle2, RotateCcw, X } from 'lucide-react';

interface ToastProps {
  message: string;
  onUndo?: () => void;
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, onUndo, onClose }) => {
  return (
    <div className="fixed top-[calc(env(safe-area-inset-top,0px)+4.5rem)] left-4 right-4 z-50 max-w-md mx-auto flex items-center justify-between p-3.5 bg-surface text-primary-foreground rounded-xl border border-border-strong shadow-xl animate-in slide-in-from-top duration-200">
      <div className="flex items-center gap-2.5 text-sm">
        <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
        <span className="font-medium text-foreground">{message}</span>
      </div>

      <div className="flex items-center gap-2">
        {onUndo && (
          <button
            onClick={onUndo}
            className="flex items-center gap-1 text-xs font-semibold bg-surface-raised hover:bg-border-strong text-primary-text px-2.5 py-1.5 rounded-lg border border-border-strong active:scale-95 transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Undo
          </button>
        )}
        <button
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground p-1"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

import React from 'react';
import { ChefHat } from 'lucide-react';

interface HeaderProps {
  ingredientCount: number;
  equipmentCount: number;
}

export const Header: React.FC<HeaderProps> = ({ ingredientCount, equipmentCount }) => {
  return (
    <header className="sticky top-0 z-30 bg-slate-900/95 border-b border-slate-800/80 px-4 py-3 backdrop-blur-none">
      <div className="max-w-md mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center text-white shadow-sm shadow-orange-500/20">
            <span className="text-xl select-none" role="img" aria-label="pinched fingers">🤌</span>
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-1">
              Kukito!
            </h1>
            <p className="text-[11px] text-slate-400 font-medium">
              {ingredientCount} ingredients · {equipmentCount} tools ready
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};

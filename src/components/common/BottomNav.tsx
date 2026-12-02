import React from 'react';
import { Refrigerator, Wrench, MessageSquareText, BookOpen, Settings } from 'lucide-react';

export type TabType = 'pantry' | 'equipment' | 'ai' | 'recipes' | 'settings';

interface BottomNavProps {
  activeTab: TabType;
  onChangeTab: (tab: TabType) => void;
  recipeCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChangeTab, recipeCount }) => {
  const tabs = [
    { id: 'pantry' as TabType, label: 'Pantry', icon: Refrigerator },
    { id: 'equipment' as TabType, label: 'Gear', icon: Wrench },
    { id: 'ai' as TabType, label: 'Kukito AI', icon: MessageSquareText, highlight: true },
    { id: 'recipes' as TabType, label: 'Recipes', icon: BookOpen, badge: recipeCount },
    { id: 'settings' as TabType, label: 'Settings', icon: Settings },
  ];

  return (
    <nav className="shrink-0 z-40 bg-surface border-t border-border safe-pb">
      <div className="max-w-md mx-auto grid grid-cols-5 h-16">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`flex flex-col items-center justify-center relative transition-all active:scale-95 ${
                isActive ? 'text-primary-text font-semibold' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.highlight && (
                <div className="absolute -top-3 w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground shadow-md shadow-primary/30 border-2 border-surface">
                  <Icon className="w-5 h-5" />
                </div>
              )}
              {!tab.highlight && <Icon className="w-5 h-5 mb-1" />}
              {tab.highlight && <div className="h-5 mb-1" />}
              <span className="text-[11px] tracking-tight">{tab.label}</span>

              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="absolute top-2 right-4 w-4 h-4 bg-primary text-primary-foreground text-[9px] font-bold rounded-full flex items-center justify-center">
                  {tab.badge}
                </span>
              )}

              {isActive && !tab.highlight && (
                <div className="absolute bottom-1 w-6 h-0.5 bg-primary rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

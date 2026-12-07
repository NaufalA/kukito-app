import React from 'react';
import { IngredientCategory } from '../../types';

interface CategoryFilterProps {
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  categoryCounts: Record<string, number>;
}

export const CategoryFilter: React.FC<CategoryFilterProps> = ({
  selectedCategory,
  onSelectCategory,
  categoryCounts,
}) => {
  const categories: { id: string; label: string; icon: string }[] = [
    { id: 'all', label: 'All', icon: '🍽️' },
    { id: 'produce', label: 'Produce', icon: '🥬' },
    { id: 'dairy', label: 'Dairy & Eggs', icon: '🥚' },
    { id: 'meat', label: 'Meat & Seafood', icon: '🥩' },
    { id: 'pantry', label: 'Grains & Pantry', icon: '🌾' },
    { id: 'spices', label: 'Spices & Herbs', icon: '🧂' },
    { id: 'condiments', label: 'Sauces & Oils', icon: '🫒' },
    { id: 'frozen', label: 'Frozen', icon: '🧊' },
    { id: 'other', label: 'Other', icon: '📦' },
  ];

  return (
    <div className="grid grid-cols-2 @[34rem]:grid-cols-3 @[52rem]:grid-cols-4 gap-2 py-1 text-xs">
      {categories.map((cat) => {
        const isSelected = selectedCategory === cat.id;
        const count = categoryCounts[cat.id] ?? 0;
        return (
          <button
            key={cat.id}
            onClick={() => onSelectCategory(cat.id)}
            className={`flex items-center justify-between gap-1.5 px-3 py-1.5 rounded-full border font-medium transition-all active:scale-95 ${
              isSelected
                ? 'bg-primary/20 border-primary text-primary-text font-semibold'
                : 'bg-surface border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <span>{cat.icon}</span>
              <span>{cat.label}</span>
            </span>
            <span className="text-[10px] opacity-70 bg-surface-raised px-1.5 py-0.2 rounded-full">
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
};

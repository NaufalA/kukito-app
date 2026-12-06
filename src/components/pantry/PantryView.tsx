import React from 'react';
import { Plus, Search, Refrigerator } from 'lucide-react';
import { Ingredient } from '../../types';
import { CategoryFilter } from './CategoryFilter';
import { IngredientCard } from './IngredientCard';

export interface PantryViewProps {
  ingredients: Ingredient[];
  selectedCategory: string;
  searchQuery: string;
  onSelectCategory: (category: string) => void;
  onSearchChange: (query: string) => void;
  onAddIngredient: () => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onEditIngredient: (ingredient: Ingredient) => void;
  onDeleteIngredient: (id: string) => void;
  onRunOnboarding: () => void;
}

export const PantryView: React.FC<PantryViewProps> = ({
  ingredients,
  selectedCategory,
  searchQuery,
  onSelectCategory,
  onSearchChange,
  onAddIngredient,
  onUpdateQuantity,
  onEditIngredient,
  onDeleteIngredient,
  onRunOnboarding,
}) => {
  const filteredIngredients = ingredients.filter((ing) => {
    const matchesCategory = selectedCategory === 'all' || ing.category === selectedCategory;
    const matchesSearch = ing.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const categoryCounts = ingredients.reduce((acc, curr) => {
    acc[curr.category] = (acc[curr.category] || 0) + 1;
    acc['all'] = (acc['all'] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-3.5 pt-4 pb-6">
      {/* Search & Add Bar */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-subtle-foreground absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search pantry items..."
            className="w-full bg-input border border-border rounded-xl pl-9 pr-3 py-2 text-base text-foreground focus:outline-none focus:border-primary placeholder:text-subtle-foreground"
          />
        </div>

        <button
          onClick={onAddIngredient}
          className="flex items-center gap-1 px-3 py-2 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/20 active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4" /> Add Item
        </button>
      </div>

      {/* Category Filter Pills */}
      <CategoryFilter
        selectedCategory={selectedCategory}
        onSelectCategory={onSelectCategory}
        categoryCounts={categoryCounts}
      />

      {/* Ingredients List */}
      {filteredIngredients.length === 0 ? (
        <div className="text-center py-12 px-4 bg-surface/50 border border-border/80 rounded-2xl">
          <Refrigerator className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
          <h3 className="text-sm font-bold text-muted-foreground">No ingredients found</h3>
          <p className="text-xs text-subtle-foreground mt-1 max-w-xs mx-auto">
            Add items to your pantry or tap the + Add Item button above!
          </p>
          <button
            onClick={onRunOnboarding}
            className="mt-4 px-3.5 py-1.5 bg-surface-raised hover:bg-border-strong text-primary-text rounded-xl text-xs font-semibold border border-border-strong active:scale-95"
          >
            Run Starter Checklist 🤌
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 @[36rem]:grid-cols-2 @[56rem]:grid-cols-3 gap-2">
          {filteredIngredients.map((item) => (
            <IngredientCard
              key={item.id}
              ingredient={item}
              onUpdateQuantity={onUpdateQuantity}
              onEdit={onEditIngredient}
              onDelete={onDeleteIngredient}
            />
          ))}
        </div>
      )}
    </div>
  );
};

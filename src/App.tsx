import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Filter, BookOpen, Refrigerator, Wrench } from 'lucide-react';
import { Ingredient, Equipment, Recipe, DeductionItem, ChatMessage, UserSettings } from './types';
import { storageService } from './services/storage';
import { ImportedData } from './services/export';
import { parseRecipeShare, shareRecipe, addSharedRecipeToCollection } from './services/recipeShare';
import { Header } from './components/common/Header';
import { BottomNav, TabType } from './components/common/BottomNav';
import { Toast } from './components/common/Toast';
import { OnboardingModal } from './components/onboarding/OnboardingModal';
import { CategoryFilter } from './components/pantry/CategoryFilter';
import { IngredientCard } from './components/pantry/IngredientCard';
import { IngredientModal } from './components/pantry/IngredientModal';
import { EquipmentCard } from './components/equipment/EquipmentCard';
import { EquipmentModal } from './components/equipment/EquipmentModal';
import { RecipeCard } from './components/recipes/RecipeCard';
import { RecipeDetailModal } from './components/recipes/RecipeDetailModal';
import { RecipeShareModal } from './components/recipes/RecipeShareModal';
import { CookingGuideModal } from './components/recipes/CookingGuideModal';
import { DeductionModal } from './components/recipes/DeductionModal';
import { RecipeModal } from './components/recipes/RecipeModal';
import { ChatInterface } from './components/ai/ChatInterface';
import { SettingsView } from './components/settings/SettingsView';
import { initiateGemini } from './services/gemini';

// launchQueue.setConsumer() may only take one consumer; StrictMode runs effects
// twice in dev, so guard registration at module scope.
let launchQueueConsumerRegistered = false;

export function App() {
  const [activeTab, setActiveTab] = useState<TabType>('pantry');
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [settings, setSettings] = useState<UserSettings>(storageService.getSettings());

  // Search & Filter States
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isIngredientModalOpen, setIsIngredientModalOpen] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);
  const [isEquipmentModalOpen, setIsEquipmentModalOpen] = useState(false);
  const [selectedRecipeDetail, setSelectedRecipeDetail] = useState<Recipe | null>(null);
  const [recipeDetailHideActions, setRecipeDetailHideActions] = useState(false);
  const [activeCookingRecipe, setActiveCookingRecipe] = useState<Recipe | null>(null);
  const [activeDeductionRecipe, setActiveDeductionRecipe] = useState<Recipe | null>(null);
  const [isRecipeModalOpen, setIsRecipeModalOpen] = useState(false);
  const [recipeToEdit, setRecipeToEdit] = useState<Recipe | null>(null);

  // Incoming shared recipe (file handler launch or Settings → Import picker)
  const [pendingRecipeShare, setPendingRecipeShare] = useState<{
    recipe: Recipe;
    sharedAt: string;
  } | null>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [canUndoDeduction, setCanUndoDeduction] = useState(false);

  // Initial Data Load
  useEffect(() => {
    const savedIngs = storageService.getIngredients();
    const savedEquip = storageService.getEquipment();
    const savedRecs = storageService.getRecipes();
    const savedChat = storageService.getChatHistory();
    const currentSettings = storageService.getSettings();

    setIngredients(savedIngs);
    setEquipment(savedEquip);
    setRecipes(savedRecs);
    setChatMessages(savedChat);
    setSettings(currentSettings);

    if (!currentSettings.hasCompletedOnboarding && savedIngs.length === 0) {
      setIsOnboardingOpen(true);
    } else if (currentSettings.geminiApiKey) {
      initiateGemini(currentSettings.geminiApiKey);
    }
  }, []);

  // Apply the resolved theme: `data-theme` on <html> and <meta name="theme-color">.
  // In 'system' mode we also listen to the OS color-scheme media query.
  useEffect(() => {
    var systemDark =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    var dark =
      settings.theme === 'dark' || (settings.theme === 'system' && systemDark);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', dark ? '#0b0f19' : '#faf6f0');
    }

    if (settings.theme !== 'system') {
      return;
    }
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    var mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    var handleChange = function () {
      var dark2 =
        settings.theme === 'system' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.dataset.theme = dark2 ? 'dark' : 'light';
      var meta2 = document.querySelector('meta[name="theme-color"]');
      if (meta2) {
        meta2.setAttribute('content', dark2 ? '#0b0f19' : '#faf6f0');
      }
    };
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return function () {
        mediaQuery.removeEventListener('change', handleChange);
      };
    }
    mediaQuery.addListener(handleChange);
    return function () {
      mediaQuery.removeListener(handleChange);
    };
  }, [settings.theme]);

  // Save changes
  const updateIngredients = (newItems: Ingredient[]) => {
    setIngredients(newItems);
    storageService.setIngredients(newItems);
  };

  const updateEquipment = (newItems: Equipment[]) => {
    setEquipment(newItems);
    storageService.setEquipment(newItems);
  };

  const updateRecipes = (newRecipes: Recipe[]) => {
    setRecipes(newRecipes);
    storageService.setRecipes(newRecipes);
  };

  const updateChat = (newChat: ChatMessage[]) => {
    setChatMessages(newChat);
    storageService.setChatHistory(newChat);
  };

  // Pantry Handlers
  const handleQuantityDelta = (id: string, delta: number) => {
    const updated = ingredients.map((item) =>
      item.id === id ? { ...item, quantity: Math.max(0, parseFloat((item.quantity + delta).toFixed(2))) } : item
    );
    updateIngredients(updated);
  };

  const handleSaveIngredient = (data: Omit<Ingredient, 'id'>, id?: string) => {
    if (id) {
      updateIngredients(ingredients.map((item) => (item.id === id ? { ...data, id } : item)));
    } else {
      const newIng: Ingredient = { ...data, id: 'ing-' + Date.now() };
      updateIngredients([newIng, ...ingredients]);
    }
  };

  const handleDeleteIngredient = (id: string) => {
    updateIngredients(ingredients.filter((item) => item.id !== id));
  };

  // Equipment Handlers
  const handleToggleEquipment = (id: string) => {
    const updated = equipment.map((e) => (e.id === id ? { ...e, isAvailable: !e.isAvailable } : e));
    updateEquipment(updated);
  };

  const handleAddEquipment = (data: Omit<Equipment, 'id'>) => {
    const newTool: Equipment = { ...data, id: 'equip-' + Date.now() };
    updateEquipment([...equipment, newTool]);
  };

  const handleDeleteEquipment = (id: string) => {
    updateEquipment(equipment.filter((e) => e.id !== id));
  };

  // Recipe Handlers
  const handleDeleteRecipe = (recipeId: string) => {
    const recipe = recipes.find((r) => r.id === recipeId);
    if (recipe && window.confirm(`Delete "${recipe.title}"?`)) {
      updateRecipes(recipes.filter((r) => r.id !== recipeId));
      setToastMessage(`"${recipe.title}" deleted from collection.`);
      setTimeout(() => setToastMessage(null), 3000);
    }
    setSelectedRecipeDetail(null);
  };

  const handleOpenRecipeCreate = () => {
    setRecipeToEdit(null);
    setIsRecipeModalOpen(true);
  };

  const handleOpenRecipeEdit = (recipe: Recipe) => {
    setRecipeToEdit(recipe);
    setIsRecipeModalOpen(true);
  };

  const handleSaveRecipe = (recipe: Recipe) => {
    if (!recipes.some((r) => r.id === recipe.id)) {
      updateRecipes([recipe, ...recipes]);
      setToastMessage(`"${recipe.title}" added to collection! 🤌`);
    } else {
      updateRecipes(recipes.map((r) => (r.id === recipe.id ? recipe : r)));
      setToastMessage(`"${recipe.title}" updated! 🤌`);
    }
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleUpdateRecipe = (recipe: Recipe) => {
    updateRecipes(recipes.map((r) => (r.id === recipe.id ? recipe : r)));
    setToastMessage(`"${recipe.title}" updated! 🤌`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Full data import (from Settings)
  const handleImportData = (data: ImportedData) => {
    storageService.setIngredients(data.ingredients);
    storageService.setEquipment(data.equipment);
    storageService.setRecipes(data.recipes);
    storageService.setDeductionHistory(data.deductionHistory);
    setIngredients(data.ingredients);
    setEquipment(data.equipment);
    setRecipes(data.recipes);
    // Deduction history has no React state in App.tsx — it is read from
    // storageService on demand (undo flow), so the storage write above is sufficient
    setToastMessage('Data imported successfully! 🤌');
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Shared recipe files (single-recipe share payload) → preview modal.
  // Used by both the launchQueue file-handler path and the Settings file picker.
  const handleRecipeShareFile = useCallback((text: string) => {
    try {
      const { recipe, sharedAt } = parseRecipeShare(text);
      setPendingRecipeShare({ recipe, sharedAt });
    } catch (err) {
      setToastMessage(err instanceof Error ? err.message : 'Invalid recipe file.');
      setTimeout(() => setToastMessage(null), 3000);
    }
  }, []);

  // Receive path: the OS launches the installed PWA with a .json file
  // (manifest file_handlers → launchQueue). Chromium-only; no-op elsewhere.
  useEffect(() => {
    const queue = (window as any).launchQueue;
    if (!queue || typeof queue.setConsumer !== 'function') return;
    if (launchQueueConsumerRegistered) return;
    launchQueueConsumerRegistered = true;
    try {
      queue.setConsumer(async (launchParams: any) => {
        const fileHandle = launchParams?.files?.[0];
        if (!fileHandle) return;
        try {
          const file = await fileHandle.getFile();
          handleRecipeShareFile(await file.text());
        } catch {
          setToastMessage('Could not read the shared file.');
          setTimeout(() => setToastMessage(null), 3000);
        }
      });
    } catch {
      // A consumer was already registered — nothing more to do
    }
  }, [handleRecipeShareFile]);

  // Send path: hand the recipe file to the OS share sheet (download fallback)
  const handleShareRecipe = async (recipe: Recipe) => {
    const result = await shareRecipe(recipe);
    if (result === 'shared') {
      setToastMessage('Recipe shared! 🤌');
      setTimeout(() => setToastMessage(null), 3000);
    } else if (result === 'downloaded') {
      setToastMessage('Recipe file saved 🤌');
      setTimeout(() => setToastMessage(null), 3000);
    } else if (result === 'failed') {
      setToastMessage("Couldn't share the recipe. Please try again.");
      setTimeout(() => setToastMessage(null), 3000);
    }
    // 'dismissed' (user closed the share sheet) is silent by design
  };

  // Receiver confirms the shared recipe: keep the original id when it's free,
  // otherwise add a copy with a fresh id — never overwrite existing data.
  const handleAddSharedRecipe = (recipe: Recipe) => {
    updateRecipes(addSharedRecipeToCollection(recipes, recipe));
    setPendingRecipeShare(null);
    setToastMessage(`"${recipe.title}" added to collection! 🤌`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Cooking & Deductions
  const handleConfirmDeduction = (itemsToDeduct: DeductionItem[]) => {
    const deductedRecords: { ingredientId: string; ingredientName: string; amount: number; unit: string }[] = [];

    const updated = ingredients.map((ing) => {
      const deduction = itemsToDeduct.find((d) => d.ingredientId === ing.id);
      if (deduction && deduction.deductAmount > 0) {
        deductedRecords.push({
          ingredientId: ing.id,
          ingredientName: ing.name,
          amount: deduction.deductAmount,
          unit: ing.unit,
        });
        return {
          ...ing,
          quantity: Math.max(0, parseFloat((ing.quantity - deduction.deductAmount).toFixed(2))),
        };
      }
      return ing;
    });

    if (deductedRecords.length > 0 && activeDeductionRecipe) {
      storageService.saveDeductionRecord({
        id: 'deduct-' + Date.now(),
        recipeId: activeDeductionRecipe.id,
        recipeTitle: activeDeductionRecipe.title,
        timestamp: new Date().toISOString(),
        deductedItems: deductedRecords,
      });

      updateIngredients(updated);
      setToastMessage(`Cooked "${activeDeductionRecipe.title}"! Deducted ${deductedRecords.length} ingredients 🤌`);
      setCanUndoDeduction(true);
      setTimeout(() => setToastMessage(null), 5000);
    }
  };

  const handleUndoDeduction = () => {
    const lastRecord = storageService.removeLastDeduction();
    if (!lastRecord) return;

    const restored = ingredients.map((ing) => {
      const match = lastRecord.deductedItems.find((d) => d.ingredientId === ing.id);
      if (match) {
        return { ...ing, quantity: parseFloat((ing.quantity + match.amount).toFixed(2)) };
      }
      return ing;
    });

    updateIngredients(restored);
    setToastMessage('Deduction undone! Inventory restored.');
    setCanUndoDeduction(false);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Filtered ingredients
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
    <div className="flex h-dvh flex-col bg-background text-foreground">
      {/* App Header */}
      <Header
        ingredientCount={ingredients.filter((i) => i.quantity > 0).length}
        equipmentCount={equipment.filter((e) => e.isAvailable).length}
      />

      {/* Floating Undo Toast */}
      {toastMessage && (
        <Toast
          message={toastMessage}
          onUndo={canUndoDeduction ? handleUndoDeduction : undefined}
          onClose={() => setToastMessage(null)}
        />
      )}

      {/* Main Container */}
      <main className="flex-1 min-h-0 overflow-y-auto w-full max-w-md mx-auto px-4">
        {/* TAB 1: PANTRY */}
        {activeTab === 'pantry' && (
          <div className="space-y-3.5 pt-4 pb-6">
            {/* Search & Add Bar */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-subtle-foreground absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search pantry items..."
                  className="w-full bg-input border border-border rounded-xl pl-9 pr-3 py-2 text-base text-foreground focus:outline-none focus:border-primary placeholder:text-subtle-foreground"
                />
              </div>

              <button
                onClick={() => {
                  setEditingIngredient(null);
                  setIsIngredientModalOpen(true);
                }}
                className="flex items-center gap-1 px-3 py-2 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/20 active:scale-95 shrink-0"
              >
                <Plus className="w-4 h-4" /> Add Item
              </button>
            </div>

            {/* Category Filter Pills */}
            <CategoryFilter
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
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
                  onClick={() => setIsOnboardingOpen(true)}
                  className="mt-4 px-3.5 py-1.5 bg-surface-raised hover:bg-border-strong text-primary-text rounded-xl text-xs font-semibold border border-border-strong active:scale-95"
                >
                  Run Starter Checklist 🤌
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredIngredients.map((item) => (
                  <IngredientCard
                    key={item.id}
                    ingredient={item}
                    onUpdateQuantity={handleQuantityDelta}
                    onEdit={(ing) => {
                      setEditingIngredient(ing);
                      setIsIngredientModalOpen(true);
                    }}
                    onDelete={handleDeleteIngredient}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: EQUIPMENT */}
        {activeTab === 'equipment' && (
          <div className="space-y-3.5 pt-4 pb-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-foreground">Kitchen Tools & Appliances</h2>
                <p className="text-[11px] text-muted-foreground">Toggle what's clean and ready to cook with.</p>
              </div>

              <button
                onClick={() => setIsEquipmentModalOpen(true)}
                className="flex items-center gap-1 px-3 py-1.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/20 active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" /> Add Tool
              </button>
            </div>

            <div className="space-y-2">
              {equipment.map((tool) => (
                <EquipmentCard
                  key={tool.id}
                  equipment={tool}
                  onToggle={handleToggleEquipment}
                  onDelete={handleDeleteEquipment}
                />
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: AI CHEF CHAT */}
        {activeTab === 'ai' && (
          <div className="h-full pt-4">
            <ChatInterface
              chatMessages={chatMessages}
              ingredients={ingredients}
              equipment={equipment}
              apiKey={settings.geminiApiKey}
              model={settings.geminiModel}
              savedRecipes={recipes}
              onSendMessage={(msg) => updateChat([...chatMessages, msg])}
              onSaveRecipe={(recipe) => {
                if (!recipes.some((r) => r.id === recipe.id)) {
                  updateRecipes([recipe, ...recipes]);
                  setToastMessage(`Saved "${recipe.title}" to recipes! 🤌`);
                  setTimeout(() => setToastMessage(null), 3000);
                }
              }}
              onCookRecipe={(recipe) => {
                setRecipeDetailHideActions(true);
                setSelectedRecipeDetail(recipe);
              }}
              onOpenSettings={() => setActiveTab('settings')}
              onClearChat={() => {
                updateChat([
                  {
                    id: 'welcome-reset',
                    sender: 'assistant',
                    text: "Fresh chat started! What culinary idea shall we explore with your ingredients today? 🤌",
                    timestamp: new Date().toISOString(),
                  },
                ]);
              }}
            />
          </div>
        )}

        {/* TAB 4: RECIPES */}
        {activeTab === 'recipes' && (
          <div className="space-y-3.5 pb-6">
            <div className="sticky top-0 z-20 -mx-4 px-4 pt-4 pb-3 bg-background/95 backdrop-blur-sm border-b border-border/60 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-foreground">Recipe Collection</h2>
                <p className="text-[11px] text-muted-foreground">
                  {recipes.length} recipes matched against your pantry
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleOpenRecipeCreate}
                  className="flex items-center gap-1 px-3 py-1.5 bg-success hover:bg-success/90 text-success-foreground rounded-xl text-xs font-bold transition-all shadow-md shadow-success/20 active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" /> Create
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {recipes.map((recipe, index) => (
                <RecipeCard
                  key={`${recipe.id}-${index}`}
                  recipe={recipe}
                  inventory={ingredients}
                  onOpen={(rec) => { setRecipeDetailHideActions(false); setSelectedRecipeDetail(rec); }}
                  onDelete={handleDeleteRecipe}
                  onEdit={handleOpenRecipeEdit}
                  onShare={handleShareRecipe}
                />
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: SETTINGS */}
        {activeTab === 'settings' && (
          <div className="pt-4">
            <SettingsView
              settings={settings}
              exportCounts={{
                ingredients: ingredients.length,
                equipment: equipment.length,
                recipes: recipes.length,
                deductionHistory: storageService.getDeductionHistory().length,
              }}
              onSaveSettings={(newSettings) => {
                setSettings(newSettings);
                storageService.setSettings(newSettings);
              }}
              onRunOnboarding={() => setIsOnboardingOpen(true)}
              onImportData={handleImportData}
              onRecipeShareFile={handleRecipeShareFile}
              onResetAllData={() => {
                localStorage.clear();
                setIngredients([]);
                setEquipment([]);
                setRecipes([]);
                setChatMessages([]);
                setSettings(storageService.getSettings());
                setIsOnboardingOpen(true);
              }}
            />
          </div>
        )}
      </main>

      {/* Bottom Nav Bar */}
      <BottomNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        recipeCount={recipes.length}
      />

      {/* MODALS */}
      <OnboardingModal
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
        onComplete={(newIngs, newEquip, newApiKey) => {
          updateIngredients(newIngs);
          updateEquipment(newEquip);
          const updatedSettings = {
            ...settings,
            geminiApiKey: newApiKey || settings.geminiApiKey,
            hasCompletedOnboarding: true,
          };
          setSettings(updatedSettings);
          storageService.setSettings(updatedSettings);
          setIsOnboardingOpen(false);
          initiateGemini(newApiKey);
          setToastMessage('Kitchen setup complete! Welcome to Kukito! 🤌');
          setTimeout(() => setToastMessage(null), 3500);
        }}
      />

      <IngredientModal
        isOpen={isIngredientModalOpen}
        ingredientToEdit={editingIngredient}
        onClose={() => setIsIngredientModalOpen(false)}
        onSave={handleSaveIngredient}
        onDelete={handleDeleteIngredient}
      />

      <EquipmentModal
        isOpen={isEquipmentModalOpen}
        onClose={() => setIsEquipmentModalOpen(false)}
        onAdd={handleAddEquipment}
      />

      <RecipeDetailModal
        isOpen={!!selectedRecipeDetail}
        recipe={selectedRecipeDetail}
        inventory={ingredients}
        equipmentList={equipment}
        onClose={() => setSelectedRecipeDetail(null)}
        onStartCooking={(rec) => {
          setSelectedRecipeDetail(null);
          setActiveCookingRecipe(rec);
        }}
        onDirectCookDeduct={(rec) => {
          setSelectedRecipeDetail(null);
          setActiveDeductionRecipe(rec);
        }}
        onDelete={handleDeleteRecipe}
        onEdit={handleOpenRecipeEdit}
        onShare={handleShareRecipe}
        hideActions={recipeDetailHideActions}
      />

      {activeCookingRecipe && (
        <CookingGuideModal
          isOpen={true}
          recipe={activeCookingRecipe}
          layout={settings.cookingGuideLayout}
          onChangeLayout={(layout) => {
            setSettings({ ...settings, cookingGuideLayout: layout });
            storageService.setSettings({ ...settings, cookingGuideLayout: layout });
          }}
          onClose={() => setActiveCookingRecipe(null)}
          onFinishCooking={() => {
            const recipeToDeduct = activeCookingRecipe;
            setActiveCookingRecipe(null);
            setActiveDeductionRecipe(recipeToDeduct);
          }}
        />
      )}

      {activeDeductionRecipe && (
        <DeductionModal
          isOpen={true}
          recipe={activeDeductionRecipe}
          inventory={ingredients}
          equipment={equipment}
          onClose={() => setActiveDeductionRecipe(null)}
          onConfirmDeduction={handleConfirmDeduction}
        />
      )}

      <RecipeModal
        isOpen={isRecipeModalOpen}
        recipeToEdit={recipeToEdit}
        inventory={ingredients}
        equipmentList={equipment}
        onClose={() => {
          setIsRecipeModalOpen(false);
          setRecipeToEdit(null);
        }}
        onSave={handleSaveRecipe}
        onUpdate={handleUpdateRecipe}
      />

      {/* Incoming shared recipe preview (file handler / Settings import) */}
      <RecipeShareModal
        recipe={pendingRecipeShare?.recipe ?? null}
        sharedAt={pendingRecipeShare?.sharedAt ?? null}
        onAdd={handleAddSharedRecipe}
        onClose={() => setPendingRecipeShare(null)}
      />
    </div>
  );
}

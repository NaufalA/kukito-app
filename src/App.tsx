import React, { useState, useEffect, useCallback } from 'react';
import { Ingredient, Equipment, Recipe, DeductionItem, ChatMessage, UserSettings } from './types';
import { storageService } from './services/storage';
import { ImportedData } from './services/export';
import { parseRecipeShare, shareRecipe, addSharedRecipeToCollection } from './services/recipeShare';
import { Header } from './components/common/Header';
import { BottomNav } from './components/common/BottomNav';
import { Toast } from './components/common/Toast';
import { OnboardingModal } from './components/onboarding/OnboardingModal';
import { IngredientModal } from './components/pantry/IngredientModal';
import { EquipmentModal } from './components/equipment/EquipmentModal';
import { RecipeDetailModal } from './components/recipes/RecipeDetailModal';
import { RecipeShareModal } from './components/recipes/RecipeShareModal';
import { CookingGuideModal } from './components/recipes/CookingGuideModal';
import { DeductionModal } from './components/recipes/DeductionModal';
import { RecipeModal } from './components/recipes/RecipeModal';
import { Workspace } from './components/workspace/Workspace';
import { useWorkspace } from './components/workspace/useWorkspace';
import { useMediaQuery } from './hooks/useMediaQuery';
import { initiateGemini } from './services/gemini';

// launchQueue.setConsumer() may only take one consumer; StrictMode runs effects
// twice in dev, so guard registration at module scope.
let launchQueueConsumerRegistered = false;

export function App() {
  const [settings, setSettings] = useState<UserSettings>(() => storageService.getSettings());
  const workspace = useWorkspace(settings.maxPanes);
  const isWide = useMediaQuery('(min-width: 1024px)');
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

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
  // Holds unsaved AI-generated recipes opened in a docked wide-screen pane
  const [ephemeralRecipes, setEphemeralRecipes] = useState<Record<string, Recipe>>({});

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

  // Toast when navigating with all 3 panes pinned (replaces least-recently-focused pane).
  useEffect(() => {
    if (workspace.allPinnedNoticeCount === 0) return;
    setToastMessage('All panes are pinned — replaced least recently used pane.');
    const timer = setTimeout(() => setToastMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [workspace.allPinnedNoticeCount]);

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

  const resolveRecipe = useCallback(
    (recipeId: string) => recipes.find((r) => r.id === recipeId) ?? ephemeralRecipes[recipeId],
    [recipes, ephemeralRecipes]
  );

  // Recipe Handlers
  const handleDeleteRecipe = (recipeId: string) => {
    const recipe = recipes.find((r) => r.id === recipeId);
    if (recipe && window.confirm(`Delete "${recipe.title}"?`)) {
      updateRecipes(recipes.filter((r) => r.id !== recipeId));
      workspace.clearRecipe(recipeId);
      setToastMessage(`"${recipe.title}" deleted from collection.`);
      setTimeout(() => setToastMessage(null), 3000);
    }
    setSelectedRecipeDetail(null);
  };

  const handleOpenRecipeDetail = (recipe: Recipe, hideActions = false) => {
    if (isWide) {
      if (!recipes.some((r) => r.id === recipe.id)) {
        setEphemeralRecipes((prev) => ({ ...prev, [recipe.id]: recipe }));
      }
      workspace.pushSurface({ kind: 'recipe-detail', recipeId: recipe.id, hideActions });
      return;
    }
    setRecipeDetailHideActions(hideActions);
    setSelectedRecipeDetail(recipe);
  };

  const handleOpenRecipeCreate = () => {
    if (isWide) {
      workspace.pushSurface({ kind: 'recipe-editor', recipeId: null });
      return;
    }
    setRecipeToEdit(null);
    setIsRecipeModalOpen(true);
  };

  const handleOpenRecipeEdit = (recipe: Recipe) => {
    if (isWide) {
      workspace.pushSurface({ kind: 'recipe-editor', recipeId: recipe.id });
      return;
    }
    setRecipeToEdit(recipe);
    setIsRecipeModalOpen(true);
  };

  const handleStartCooking = (recipe: Recipe) => {
    if (isWide) {
      if (!recipes.some((r) => r.id === recipe.id)) {
        setEphemeralRecipes((prev) => ({ ...prev, [recipe.id]: recipe }));
      }
      workspace.openCookingGuidePane(recipe.id);
      return;
    }
    setSelectedRecipeDetail(null);
    setActiveCookingRecipe(recipe);
  };

  const handleTimerComplete = useCallback((recipeTitle: string) => {
    setToastMessage(`⏰ Timer finished for "${recipeTitle}"!`);
    setTimeout(() => setToastMessage(null), 6000);
  }, []);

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

  // Below `lg`, route any pushed non-tab surface on the active pane through
  // the existing modals so resizing from wide to narrow never loses context.
  const narrowDetailSurface =
    !isWide && workspace.activeSurface.kind === 'recipe-detail'
      ? workspace.activeSurface
      : null;
  const modalRecipeDetail =
    selectedRecipeDetail ??
    (narrowDetailSurface ? resolveRecipe(narrowDetailSurface.recipeId) ?? null : null);
  const modalRecipeDetailHideActions = selectedRecipeDetail
    ? recipeDetailHideActions
    : Boolean(narrowDetailSurface?.hideActions);

  const narrowGuideSurface =
    !isWide && workspace.activeSurface.kind === 'cooking-guide'
      ? workspace.activeSurface
      : null;
  const modalCookingRecipe =
    activeCookingRecipe ??
    (narrowGuideSurface ? resolveRecipe(narrowGuideSurface.recipeId) ?? null : null);

  const narrowEditorSurface =
    !isWide && workspace.activeSurface.kind === 'recipe-editor'
      ? workspace.activeSurface
      : null;
  const modalRecipeEditorOpen = isRecipeModalOpen || Boolean(narrowEditorSurface);
  const modalRecipeToEdit = isRecipeModalOpen
    ? recipeToEdit
    : narrowEditorSurface?.recipeId
      ? resolveRecipe(narrowEditorSurface.recipeId) ?? null
      : null;

  const handleCycleHeaderTheme = () => {
    const order: UserSettings['theme'][] = ['system', 'light', 'dark'];
    const nextTheme = order[(order.indexOf(settings.theme) + 1) % order.length];
    const nextSettings = { ...settings, theme: nextTheme };
    setSettings(nextSettings);
    storageService.setSettings(nextSettings);
  };

  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      {/* App Header */}
      <Header
        ingredientCount={ingredients.filter((i) => i.quantity > 0).length}
        equipmentCount={equipment.filter((e) => e.isAvailable).length}
        theme={settings.theme}
        onCycleTheme={handleCycleHeaderTheme}
        paneCount={workspace.state.panes.length}
      />

      {/* Floating Undo Toast */}
      {toastMessage && (
        <Toast
          message={toastMessage}
          onUndo={canUndoDeduction ? handleUndoDeduction : undefined}
          onClose={() => setToastMessage(null)}
        />
      )}

      {/* Workspace Host */}
      <Workspace
        state={workspace.state}
        isWide={isWide}
        resolveRecipe={resolveRecipe}
        onFocusPane={workspace.focusPane}
        onTogglePin={workspace.togglePin}
        onClosePane={workspace.closePane}
        onFinishCookingGuidePane={workspace.finishCookingGuidePane}
        onPopSurface={workspace.popSurface}
        onResizeAdjacent={workspace.resizeAdjacent}
        onReorderPanes={workspace.reorderPanes}
        onMovePaneBy={workspace.movePaneBy}
        pantry={{
          ingredients,
          selectedCategory,
          searchQuery,
          onSelectCategory: setSelectedCategory,
          onSearchChange: setSearchQuery,
          onAddIngredient: () => {
            setEditingIngredient(null);
            setIsIngredientModalOpen(true);
          },
          onUpdateQuantity: handleQuantityDelta,
          onEditIngredient: (ing) => {
            setEditingIngredient(ing);
            setIsIngredientModalOpen(true);
          },
          onDeleteIngredient: handleDeleteIngredient,
          onRunOnboarding: () => setIsOnboardingOpen(true),
        }}
        equipment={{
          equipment,
          onAddEquipment: () => setIsEquipmentModalOpen(true),
          onToggleEquipment: handleToggleEquipment,
          onDeleteEquipment: handleDeleteEquipment,
        }}
        ai={{
          chatMessages,
          ingredients,
          equipment,
          apiKey: settings.geminiApiKey,
          model: settings.geminiModel,
          savedRecipes: recipes,
          onSendMessage: (msg) => updateChat([...chatMessages, msg]),
          onSaveRecipe: (recipe) => {
            if (!recipes.some((r) => r.id === recipe.id)) {
              updateRecipes([recipe, ...recipes]);
              setToastMessage(`Saved "${recipe.title}" to recipes! 🤌`);
              setTimeout(() => setToastMessage(null), 3000);
            }
          },
          onCookRecipe: (recipe) => handleOpenRecipeDetail(recipe, true),
          onOpenSettings: () => workspace.navigateTab('settings'),
          onClearChat: () => {
            updateChat([
              {
                id: 'welcome-reset',
                sender: 'assistant',
                text: "Fresh chat started! What culinary idea shall we explore with your ingredients today? 🤌",
                timestamp: new Date().toISOString(),
              },
            ]);
          },
        }}
        recipes={{
          recipes,
          inventory: ingredients,
          onCreateRecipe: handleOpenRecipeCreate,
          onOpenRecipe: (rec) => handleOpenRecipeDetail(rec, false),
          onDeleteRecipe: handleDeleteRecipe,
          onEditRecipe: handleOpenRecipeEdit,
          onShareRecipe: handleShareRecipe,
        }}
        settings={{
          settings,
          exportCounts: {
            ingredients: ingredients.length,
            equipment: equipment.length,
            recipes: recipes.length,
            deductionHistory: storageService.getDeductionHistory().length,
          },
          onSaveSettings: (newSettings) => {
            setSettings(newSettings);
            storageService.setSettings(newSettings);
          },
          onRunOnboarding: () => setIsOnboardingOpen(true),
          onImportData: handleImportData,
          onRecipeShareFile: handleRecipeShareFile,
          onResetAllData: () => {
            localStorage.clear();
            setIngredients([]);
            setEquipment([]);
            setRecipes([]);
            setChatMessages([]);
            setSettings(storageService.getSettings());
            workspace.resetWorkspace();
            setIsOnboardingOpen(true);
          },
        }}
        recipeSurfaces={{
          recipes,
          resolveRecipe,
          inventory: ingredients,
          equipmentList: equipment,
          cookingGuideLayout: settings.cookingGuideLayout,
          onChangeCookingGuideLayout: (layout) => {
            setSettings({ ...settings, cookingGuideLayout: layout });
            storageService.setSettings({ ...settings, cookingGuideLayout: layout });
          },
          onStartCooking: handleStartCooking,
          onDirectCookDeduct: (rec) => {
            setSelectedRecipeDetail(null);
            setActiveDeductionRecipe(rec);
          },
          onDeleteRecipe: handleDeleteRecipe,
          onEditRecipe: handleOpenRecipeEdit,
          onShareRecipe: handleShareRecipe,
          onSaveRecipe: handleSaveRecipe,
          onUpdateRecipe: handleUpdateRecipe,
          onFinishCooking: (rec) => {
            setActiveCookingRecipe(null);
            setActiveDeductionRecipe(rec);
          },
          onTimerComplete: handleTimerComplete,
        }}
      />

      {/* Bottom Nav Bar */}
      <BottomNav
        activeTab={workspace.activeTab}
        onChangeTab={workspace.navigateTab}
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
        isOpen={!!modalRecipeDetail}
        recipe={modalRecipeDetail}
        inventory={ingredients}
        equipmentList={equipment}
        onClose={() => {
          setSelectedRecipeDetail(null);
          if (narrowDetailSurface) workspace.popSurface(workspace.activePane.id);
        }}
        onStartCooking={(rec) => {
          setSelectedRecipeDetail(null);
          if (narrowDetailSurface) workspace.popSurface(workspace.activePane.id);
          setActiveCookingRecipe(rec);
        }}
        onDirectCookDeduct={(rec) => {
          setSelectedRecipeDetail(null);
          if (narrowDetailSurface) workspace.popSurface(workspace.activePane.id);
          setActiveDeductionRecipe(rec);
        }}
        onDelete={handleDeleteRecipe}
        onEdit={handleOpenRecipeEdit}
        onShare={handleShareRecipe}
        hideActions={modalRecipeDetailHideActions}
      />

      {modalCookingRecipe && (
        <CookingGuideModal
          isOpen={true}
          recipe={modalCookingRecipe}
          layout={settings.cookingGuideLayout}
          onChangeLayout={(layout) => {
            setSettings({ ...settings, cookingGuideLayout: layout });
            storageService.setSettings({ ...settings, cookingGuideLayout: layout });
          }}
          onClose={() => {
            setActiveCookingRecipe(null);
            if (narrowGuideSurface) workspace.closePane(workspace.activePane.id);
          }}
          onFinishCooking={() => {
            const recipeToDeduct = modalCookingRecipe;
            setActiveCookingRecipe(null);
            if (narrowGuideSurface) workspace.finishCookingGuidePane(workspace.activePane.id);
            setActiveDeductionRecipe(recipeToDeduct);
          }}
          onTimerComplete={handleTimerComplete}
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
        isOpen={modalRecipeEditorOpen}
        recipeToEdit={modalRecipeToEdit}
        inventory={ingredients}
        equipmentList={equipment}
        onClose={() => {
          setIsRecipeModalOpen(false);
          setRecipeToEdit(null);
          if (narrowEditorSurface) workspace.popSurface(workspace.activePane.id);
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

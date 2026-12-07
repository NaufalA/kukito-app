import React, { useEffect, useState } from 'react';
import { Key, RotateCcw, ExternalLink, Check, Trash2, LayoutGrid, List, Columns3 } from 'lucide-react';
import {
  GeminiModel,
  UserSettings,
  MIN_WORKSPACE_PANES,
  MAX_WORKSPACE_PANES,
} from '../../types';
import { listGeminiModels } from '../../services/gemini';
import { ImportedData } from '../../services/export';
import { ExportImportSection } from './ExportImportSection';
import { AboutSection } from './AboutSection';
import { AppearanceSettings } from './AppearanceSettings';
import { CookingGuideLayoutMenu } from '../recipes/CookingGuideLayoutMenu';

interface SettingsViewProps {
  settings: UserSettings;
  exportCounts: {
    ingredients: number;
    equipment: number;
    recipes: number;
    deductionHistory: number;
  };
  onSaveSettings: (settings: UserSettings) => void;
  onRunOnboarding: () => void;
  onImportData: (data: ImportedData) => void;
  onRecipeShareFile?: (json: string) => void;
  onResetAllData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  exportCounts,
  onSaveSettings,
  onRunOnboarding,
  onImportData,
  onRecipeShareFile,
  onResetAllData,
}) => {
  const [apiKey, setApiKey] = useState(settings.geminiApiKey || '');
  const [model, setModel] = useState(settings.geminiModel || '');
  const [isSaved, setIsSaved] = useState(false);

  const [models, setModels] = useState<GeminiModel[]>([]);

  useEffect(() => {
    try {
      listGeminiModels(apiKey).then((data) => {
        setModels(data);
      });
    } catch (error) {
    }
  }, [apiKey]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...settings,
      geminiApiKey: apiKey.trim(),
      geminiModel: model,
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="border-b border-border pb-3">
        <h2 className="text-base font-bold text-foreground">App Settings & AI Configuration</h2>
        <p className="text-xs text-muted-foreground">Configure your Google Gemini connection and kitchen preferences.</p>
      </div>

      {/* Google Gemini Setup Form */}
      <form onSubmit={handleSave} className="bg-surface border border-border rounded-2xl p-4 space-y-4">
        <div className="flex items-center gap-2 text-primary-text font-bold text-xs uppercase tracking-wider">
          <Key className="w-4 h-4" /> Google Gemini API Connection
        </div>

        <div>
          <label className="block text-xs font-semibold text-muted-foreground mb-1">
            Gemini API Key
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Paste your key: AIzaSy..."
            className="w-full bg-input border border-border rounded-xl px-3 py-2 text-base text-foreground focus:outline-none focus:border-primary font-mono"
          />
          <p className="text-[11px] text-muted-foreground mt-1.5 flex items-center gap-1">
            Get your free API key at{' '}
            <a
              href="https://aistudio.google.com/"
              target="_blank"
              rel="noreferrer"
              className="text-primary-text underline font-medium inline-flex items-center gap-0.5"
            >
              Google AI Studio <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-muted-foreground mb-1">
            Model Selection
          </label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="w-full bg-input border border-border rounded-xl px-3 py-2 text-base text-foreground focus:outline-none focus:border-primary"
          >
            {models.map((model) => (
              <option key={model.name} value={model.name}>
                {model.displayName}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-1.5 active:scale-95"
        >
          {isSaved ? (
            <>
              <Check className="w-4 h-4" /> Settings Saved!
            </>
          ) : (
            'Save API Key'
          )}
        </button>
      </form>

      {/* Appearance */}
      <AppearanceSettings
        theme={settings.theme}
        onChange={(theme) => onSaveSettings({ ...settings, theme })}
      />

      {/* Cooking Guide layout */}
      <div className="bg-surface border border-border rounded-2xl p-4 space-y-3">
        <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
          Cooking Guide
        </h3>
        <p className="text-xs text-muted-foreground">
          Choose how steps appear while cooking. You can also switch this from
          the guide header.
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(['paged', 'list'] as const).map((value) => {
            const isActive = settings.cookingGuideLayout === value;
            return (
              <button
                key={value}
                onClick={() =>
                  onSaveSettings({ ...settings, cookingGuideLayout: value })
                }
                aria-pressed={isActive}
                className={`flex items-center gap-2 p-3 rounded-xl border text-left transition-all active:scale-95 ${
                  isActive
                    ? 'bg-primary/10 border-primary text-primary-text'
                    : 'bg-surface-raised border-border-strong text-muted-foreground hover:text-foreground'
                }`}
              >
                {value === 'paged' ? (
                  <LayoutGrid className="w-3.5 h-3.5" />
                ) : (
                  <List className="w-3.5 h-3.5" />
                )}
                <span className="capitalize">{value}</span>
                {isActive && <Check className="w-3.5 h-3.5" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Workspace Max Panes */}
      <div className="bg-surface border border-border rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-1.5">
          <Columns3 className="w-3.5 h-3.5 text-primary-text" />
          <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
            Workspace Panes
          </h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Maximum number of side-by-side panes allowed on wide screens.
        </p>
        <div className="grid grid-cols-5 gap-2">
          {Array.from(
            { length: MAX_WORKSPACE_PANES - MIN_WORKSPACE_PANES + 1 },
            (_, idx) => MIN_WORKSPACE_PANES + idx
          ).map((count) => {
            const isActive = settings.maxPanes === count;
            return (
              <button
                key={count}
                type="button"
                onClick={() => onSaveSettings({ ...settings, maxPanes: count })}
                aria-pressed={isActive}
                aria-label={`Max ${count} ${count === 1 ? 'pane' : 'panes'}`}
                className={`py-2 rounded-xl border text-xs font-bold transition-all active:scale-95 ${
                  isActive
                    ? 'bg-primary/10 border-primary text-primary-text'
                    : 'bg-surface-raised border-border-strong text-muted-foreground hover:text-foreground'
                }`}
              >
                {count}
              </button>
            );
          })}
        </div>
      </div>

      {/* Data Export / Import */}
      <ExportImportSection counts={exportCounts} onImport={onImportData} onRecipeShareFile={onRecipeShareFile} />

      {/* Setup Wizard */}
      <div className="bg-surface border border-border rounded-2xl p-4 space-y-2">
        <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">Kitchen Setup</h3>
        <p className="text-xs text-muted-foreground">
          Want to re-run the 30-second kitchen onboarding wizard to quickly select your staple ingredients and gear?
        </p>
        <button
          onClick={onRunOnboarding}
          className="mt-2 py-2 px-3 bg-surface-raised hover:bg-border-strong text-foreground rounded-xl text-xs font-semibold border border-border-strong flex items-center gap-1.5 active:scale-95"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Run Kitchen Setup Wizard
        </button>
      </div>

      {/* Danger Zone */}
      <div className="bg-danger/10 border border-danger/30 rounded-2xl p-4 space-y-2">
        <h3 className="text-xs font-bold text-danger uppercase tracking-wider">Reset Kitchen Data</h3>
        <p className="text-xs text-muted-foreground">
          Clear all pantry inventory, saved equipment, recipes, and chat history back to fresh state.
        </p>
        <button
          onClick={() => {
            if (window.confirm('Are you sure you want to reset all data? This cannot be undone.')) {
              onResetAllData();
            }
          }}
          className="mt-2 py-2 px-3 bg-danger/15 hover:bg-danger/25 text-danger rounded-xl text-xs font-semibold border border-danger/30 flex items-center gap-1.5 active:scale-95"
        >
          <Trash2 className="w-3.5 h-3.5" /> Clear All Data
        </button>
      </div>

      {/* Version tag */}
      <AboutSection />
    </div>
  );
};

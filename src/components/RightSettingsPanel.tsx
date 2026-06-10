import { useState } from "react";
import { Sliders, Shield, Code, Save, Info, AlertTriangle, Check } from "lucide-react";
import { AVAILABLE_MODELS } from "../constants";
import { SafetySetting } from "../types";

interface RightSettingsPanelProps {
  model: string;
  onModelChange: (model: string) => void;
  temperature: number;
  onTemperatureChange: (temp: number) => void;
  topK: number;
  onTopKChange: (topK: number) => void;
  topP: number;
  onTopPChange: (topP: number) => void;
  maxOutputTokens: number;
  onMaxOutputTokensChange: (tokens: number) => void;
  safetySettings: SafetySetting[];
  onSafetySettingsChange: (settings: SafetySetting[]) => void;
  onSavePreset: (name: string) => void;
  onOpenCodeExport: () => void;
  showPaidModelFlow: () => void;
}

export default function RightSettingsPanel({
  model,
  onModelChange,
  temperature,
  onTemperatureChange,
  topK,
  onTopKChange,
  topP,
  onTopPChange,
  maxOutputTokens,
  onMaxOutputTokensChange,
  safetySettings,
  onSafetySettingsChange,
  onSavePreset,
  onOpenCodeExport,
  showPaidModelFlow,
}: RightSettingsPanelProps) {
  const [saveName, setSaveName] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [expandSafety, setExpandSafety] = useState(false);

  const selectedModelInfo = AVAILABLE_MODELS.find(m => m.id === model) || AVAILABLE_MODELS[0];

  const handleSaveWorkspace = () => {
    if (!saveName.trim()) return;
    onSavePreset(saveName.trim());
    setSaveName("");
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleModelSelect = (id: string) => {
    const targetModel = AVAILABLE_MODELS.find(m => m.id === id);
    if (targetModel?.isPremium) {
      showPaidModelFlow();
    }
    onModelChange(id);
  };

  const updateSafetyThreshold = (category: string, value: string) => {
    const updated = safetySettings.map((setting) => {
      if (setting.category === category) {
        return {
          ...setting,
          threshold: value as any,
        };
      }
      return setting;
    });
    onSafetySettingsChange(updated);
  };

  const mapThresholdToText = (threshold: string) => {
    switch (threshold) {
      case "BLOCK_NONE": return "Off";
      case "BLOCK_ONLY_HIGH": return "High block";
      case "BLOCK_MEDIUM_AND_ABOVE": return "Medium & High";
      case "BLOCK_LOW_AND_ABOVE": return "Low, Med & High";
      default: return "Default";
    }
  };

  return (
    <aside id="settings-panel" className="w-[320px] bg-slate-950 border-l border-slate-800 flex flex-col h-full overflow-y-auto select-none p-5 space-y-6 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
      {/* Configuration Header */}
      <div className="flex items-center gap-2 pb-3 border-b border-slate-850">
        <Sliders size={16} className="text-blue-400" />
        <h3 className="text-xs font-semibold text-slate-100 uppercase tracking-wider">
          Prompt Settings
        </h3>
      </div>

      {/* Model Selector */}
      <div className="space-y-2">
        <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
          Model Selection
        </label>
        <div className="relative">
          <select
            value={model}
            onChange={(e) => handleModelSelect(e.target.value)}
            className="w-full text-xs bg-slate-900 text-slate-200 border border-slate-800 rounded-lg p-3 font-sans pr-8 appearance-none focus:outline-hidden focus:ring-1 focus:ring-blue-500/55 cursor-pointer"
          >
            {AVAILABLE_MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} {m.isPremium ? "★" : ""}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute right-3 top-3.5 text-slate-500 text-[10px]">
            ▼
          </div>
        </div>

        {/* Dynamic Model Specs */}
        <div className="p-3 bg-slate-900/40 border border-slate-900 rounded-lg space-y-1.5 min-h-[64px]">
          <div className="flex items-center gap-1">
            <Info size={11} className="text-blue-400/80 shrink-0" />
            <span className="text-[10px] font-bold text-slate-300">Specifications</span>
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed">
            {selectedModelInfo.desc}
          </p>
          {selectedModelInfo.isPremium && (
            <div className="flex items-center gap-1 text-[9px] text-yellow-500 mt-1">
              <AlertTriangle size={10} />
              <span>Paid model: Runs under Sandbox Premium token rules.</span>
            </div>
          )}
        </div>
      </div>

      {/* Generate code action */}
      <button
        onClick={onOpenCodeExport}
        className="flex items-center justify-center gap-2 w-full py-2.5 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-medium rounded-lg text-xs shadow-md transition-all border border-blue-550 active:scale-[0.98]"
      >
        <Code size={14} />
        <span>Get Code Boilerplate</span>
      </button>

      {/* Generation Parameters */}
      <div className="space-y-4 pt-3 border-t border-slate-900">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
          Parameters
        </span>

        {/* Temperature */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-medium">Temperature</span>
            <span className="text-blue-400 font-mono font-bold text-[11px] bg-slate-900 px-1.5 py-0.5 rounded border border-slate-850">
              {temperature.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="2"
            step="0.05"
            value={temperature}
            onChange={(e) => onTemperatureChange(parseFloat(e.target.value))}
            className="w-full accent-blue-500 h-1 bg-slate-800 rounded-lg cursor-pointer"
          />
          <div className="flex justify-between text-[9px] text-slate-500 font-mono">
            <span>Deterministic (0.0)</span>
            <span>Creative (2.0)</span>
          </div>
        </div>

        {/* Max Output Tokens */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-medium">Max Output Tokens</span>
            <span className="text-violet-400 font-mono font-bold text-[11px] bg-slate-900 px-1.5 py-0.5 rounded border border-slate-850">
              {maxOutputTokens}
            </span>
          </div>
          <input
            type="range"
            min="64"
            max="8192"
            step="64"
            value={maxOutputTokens}
            onChange={(e) => onMaxOutputTokensChange(parseInt(e.target.value))}
            className="w-full accent-violet-500 h-1 bg-slate-800 rounded-lg cursor-pointer"
          />
          <div className="flex justify-between text-[9px] text-slate-500 font-mono">
            <span>64 tokens</span>
            <span>8192 tokens</span>
          </div>
        </div>

        {/* Top-P */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-medium">Top-P (Nucleus)</span>
            <span className="text-emerald-400 font-mono font-bold text-[11px] bg-slate-900 px-1.5 py-0.5 rounded border border-slate-850">
              {topP.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={topP}
            onChange={(e) => onTopPChange(parseFloat(e.target.value))}
            className="w-full accent-emerald-500 h-1 bg-slate-800 rounded-lg cursor-pointer"
          />
        </div>

        {/* Top-K */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-medium">Top-K</span>
            <span className="text-amber-400 font-mono font-bold text-[11px] bg-slate-900 px-1.5 py-0.5 rounded border border-slate-850">
              {topK}
            </span>
          </div>
          <input
            type="range"
            min="1"
            max="100"
            step="1"
            value={topK}
            onChange={(e) => onTopKChange(parseInt(e.target.value))}
            className="w-full accent-amber-500 h-1 bg-slate-800 rounded-lg cursor-pointer"
          />
        </div>
      </div>

      {/* Safety Filters Settings */}
      <div className="border-t border-slate-900 pt-4 space-y-3">
        <button
          onClick={() => setExpandSafety(!expandSafety)}
          className="flex items-center justify-between w-full text-left text-slate-400 hover:text-slate-200 transition-colors"
        >
          <div className="flex items-center gap-1.5">
            <Shield size={13} className="text-rose-450" />
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Safety Thresholds
            </span>
          </div>
          <span className="text-xs">{expandSafety ? "▲" : "▼"}</span>
        </button>

        {expandSafety && (
          <div className="space-y-3 p-3 bg-slate-900/20 border border-slate-900 rounded-xl animate-fade-in text-[11px]">
            {safetySettings.map((categorySetting) => {
              const friendlyName = categorySetting.category
                .replace("HARM_CATEGORY_", "")
                .split("_")
                .map(w => w.charAt(0) + w.slice(1).toLowerCase())
                .join(" ");

              return (
                <div key={categorySetting.category} className="space-y-1">
                  <span className="text-slate-300 font-medium block">{friendlyName}</span>
                  <div className="grid grid-cols-4 gap-1 p-0.5 bg-slate-950 rounded border border-slate-850 text-[10px]">
                    {(["BLOCK_NONE", "BLOCK_ONLY_HIGH", "BLOCK_MEDIUM_AND_ABOVE", "BLOCK_LOW_AND_ABOVE"] as const).map((level) => (
                      <button
                        key={level}
                        onClick={() => updateSafetyThreshold(categorySetting.category, level)}
                        className={`py-1 text-center font-medium rounded-sm transition-all ${
                          categorySetting.threshold === level
                            ? "bg-rose-600/10 text-rose-400 border border-rose-500/20"
                            : "text-slate-500 hover:text-slate-300"
                        }`}
                        title={mapThresholdToText(level)}
                      >
                        {level === "BLOCK_NONE" ? "Off" : level === "BLOCK_ONLY_HIGH" ? "High" : level === "BLOCK_MEDIUM_AND_ABOVE" ? "Med" : "Low"}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Persistent Preset Saver */}
      <div className="border-t border-slate-900 pt-4 space-y-3 text-xs">
        <div className="flex items-center gap-1.5">
          <Save size={13} className="text-indigo-400" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Save Active Configuration
          </span>
        </div>
        <div className="space-y-2">
          <input
            type="text"
            placeholder="E.g., CSS Tailwind Hero Sandbox"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            className="w-full text-xs bg-slate-900 text-slate-200 border border-slate-800 rounded-lg p-2.5 font-sans focus:outline-hidden focus:ring-1 focus:ring-blue-500/50"
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSaveWorkspace();
            }}
          />
          <button
            onClick={handleSaveWorkspace}
            disabled={!saveName.trim()}
            className={`flex items-center justify-center gap-1.5 w-full py-2.5 rounded-lg text-xs font-medium transition-all border ${
              saveSuccess
                ? "bg-emerald-600/20 border-emerald-500/30 text-emerald-400 font-semibold"
                : saveName.trim()
                ? "bg-slate-900 border-slate-800 hover:bg-slate-850 text-slate-200"
                : "bg-slate-950 border-slate-900 text-slate-650 cursor-not-allowed"
            }`}
          >
            {saveSuccess ? (
              <>
                <Check size={14} className="animate-bounce" />
                <span>Sandbox Saved Successfully</span>
              </>
            ) : (
              <>
                <Save size={13} />
                <span>Save Current Sandbox Layout</span>
              </>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}

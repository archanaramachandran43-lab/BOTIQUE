import { Sparkles, MessageSquare, Code2, Plus, Terminal, Trash2, Library, Settings2 } from "lucide-react";
import { ChatSession, StarterPreset, SystemInstructionPreset } from "../types";
import { SYSTEM_INSTRUCTION_PRESETS, STARTER_PRESETS } from "../constants";

interface SidebarProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewSession: (mode: "freeform" | "chat") => void;
  onDeleteSession: (id: string) => void;
  onLoadStarterPreset: (preset: StarterPreset) => void;
  onLoadSystemPreset: (preset: SystemInstructionPreset) => void;
  appMode: "freeform" | "chat";
  onToggleAppMode: (mode: "freeform" | "chat") => void;
}

export default function Sidebar({
  sessions,
  activeSessionId,
  onSelectSession,
  onNewSession,
  onDeleteSession,
  onLoadStarterPreset,
  onLoadSystemPreset,
  appMode,
  onToggleAppMode,
}: SidebarProps) {
  return (
    <aside id="sidebar-container" className="w-[320px] bg-slate-950 border-r border-slate-800 flex flex-col h-full overflow-hidden select-none">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-850 flex items-center justify-between bg-slate-950/60">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg shadow-md text-white">
            <Sparkles size={18} className="animate-pulse" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-100 font-sans tracking-tight">
              AI Studio Sandbox
            </h1>
            <p className="text-[10px] text-slate-400 font-mono tracking-wider">
              GOOGLE GEMINI WORKSPACE
            </p>
          </div>
        </div>
        <div className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 text-[9px] font-semibold border border-blue-500/20">
          V3.5 ACTIVE
        </div>
      </div>

      {/* Main Mode Toggles */}
      <div className="p-4 border-b border-slate-900 bg-slate-950/30">
        <span className="text-[10px] font-semibold text-slate-500 tracking-wider uppercase block mb-2">
          Workspace Mode
        </span>
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-900 border border-slate-850 rounded-lg">
          <button
            onClick={() => onToggleAppMode("chat")}
            className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-md text-xs font-medium transition-all ${
              appMode === "chat"
                ? "bg-slate-800 text-slate-100 shadow-sm border border-slate-700"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <MessageSquare size={13} className={appMode === "chat" ? "text-blue-400" : ""} />
            <span>Chat Prompt</span>
          </button>
          <button
            onClick={() => onToggleAppMode("freeform")}
            className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-md text-xs font-medium transition-all ${
              appMode === "freeform"
                ? "bg-slate-800 text-slate-100 shadow-sm border border-slate-700"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Code2 size={13} className={appMode === "freeform" ? "text-violet-400" : ""} />
            <span>Freeform</span>
          </button>
        </div>
      </div>

      {/* Scrollable contents */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
        {/* Workspace Sessions list */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-semibold text-slate-500 tracking-wider uppercase">
              Recent Sandboxes
            </span>
            <button
              onClick={() => onNewSession(appMode)}
              className="flex items-center gap-0.5 p-1 rounded hover:bg-slate-850 text-blue-400 hover:text-blue-300 transition-colors"
              title="Create New Playground"
            >
              <Plus size={14} />
              <span className="text-[10px] font-medium font-sans">New</span>
            </button>
          </div>

          <div className="space-y-1">
            {sessions.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-slate-850/60 rounded-lg bg-slate-900/10">
                <Terminal size={20} className="mx-auto text-slate-600 mb-2 opacity-50" />
                <p className="text-[11px] text-slate-500 font-sans px-3">
                  No active sandboxes. Click + New or click a preset below to begin!
                </p>
              </div>
            ) : (
              sessions.map((session) => (
                <div
                  key={session.id}
                  className={`group flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-all border ${
                    activeSessionId === session.id
                      ? "bg-slate-900 border-slate-805 text-slate-100 font-medium"
                      : "border-transparent bg-transparent hover:bg-slate-950 hover:border-slate-900 hover:text-slate-200 text-slate-400"
                  }`}
                  onClick={() => onSelectSession(session.id)}
                >
                  <div className="flex items-center gap-2 overflow-hidden flex-1 select-none">
                    {session.mode === "chat" ? (
                      <MessageSquare size={13} className="text-blue-500 shrink-0" />
                    ) : (
                      <Code2 size={13} className="text-violet-500 shrink-0" />
                    )}
                    <span className="text-xs truncate font-sans">
                      {session.name || "Untitled Prompt"}
                    </span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSession(session.id);
                    }}
                    className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-slate-800 text-slate-500 hover:text-rose-450 transition-all shrink-0"
                    title="Delete Playground Session"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* System Instruction Quick Presets list */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <Settings2 size={12} className="text-slate-500" />
            <span className="text-[10px] font-semibold text-slate-500 tracking-wider uppercase">
              System Instruction Roles
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {SYSTEM_INSTRUCTION_PRESETS.map((preset) => (
              <button
                key={preset.name}
                onClick={() => onLoadSystemPreset(preset)}
                className="text-left w-full px-3 py-2 bg-slate-950/40 hover:bg-slate-900/60 active:bg-slate-900 border border-slate-900 hover:border-slate-800 rounded-lg transition-all group"
              >
                <div className="flex justify-between items-center">
                  <span className="text-xs font-medium text-slate-300 group-hover:text-slate-100 font-sans">
                    {preset.name}
                  </span>
                  <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-slate-900 group-hover:bg-slate-800 text-slate-500 group-hover:text-slate-400">
                    {preset.role}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Predefined Templates (Starter Presets) */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <Library size={12} className="text-slate-500" />
            <span className="text-[10px] font-semibold text-slate-500 tracking-wider uppercase">
              Template Blueprints
            </span>
          </div>
          <div className="space-y-2">
            {STARTER_PRESETS.map((preset) => (
              <div
                key={preset.name}
                onClick={() => onLoadStarterPreset(preset)}
                className="p-3 bg-slate-900/40 hover:bg-slate-900/90 border border-slate-850 hover:border-slate-750 rounded-xl cursor-pointer transition-all group"
              >
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-xs font-semibold text-slate-300 group-hover:text-slate-100 truncate font-sans">
                    {preset.name}
                  </h4>
                  <span className={`text-[8px] px-1 py-0.2 rounded-sm font-mono font-bold uppercase shrink-0 ${
                    preset.mode === "chat" ? "bg-blue-500/10 text-blue-400" : "bg-violet-500/10 text-violet-400"
                  }`}>
                    {preset.mode}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 group-hover:text-slate-400 line-clamp-2 leading-relaxed">
                  {preset.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Visual Sandbox Watermark (Branding Principle) */}
      <div className="p-4 bg-slate-950/80 border-t border-slate-900 flex justify-between items-center text-[10px] text-slate-600 font-mono">
        <span>UTC 2026 Sandbox</span>
        <span>Google Cloud Run CI/CD</span>
      </div>
    </aside>
  );
}

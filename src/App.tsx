import { useState, useEffect, useRef } from "react";
import Sidebar from "./components/Sidebar";
import MainWorkspace from "./components/MainWorkspace";
import RightSettingsPanel from "./components/RightSettingsPanel";
import CodeExportModal from "./components/CodeExportModal";
import { ChatSession, ChatMessage, SafetySetting, StarterPreset, SystemInstructionPreset } from "./types";
import { DEFAULT_SAFETY_SETTINGS } from "./constants";
import { AlertCircle, ShieldCheck, HelpCircle } from "lucide-react";

const STORAGE_KEY = "ai_studio_sandbox_sessions_v1";

export default function App() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [appMode, setAppMode] = useState<"freeform" | "chat">("chat");

  // Streaming & Generation status
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamText, setStreamText] = useState("");
  const [isApiKeyActive, setIsApiKeyActive] = useState<boolean | null>(null);
  const [showCodeModal, setShowCodeModal] = useState(false);

  // Abort controller ref for stream cancellation support
  const abortControllerRef = useRef<AbortController | null>(null);

  // Check if Gemini API key exists on boot
  useEffect(() => {
    async function checkConfig() {
      try {
        const response = await fetch("/api/config");
        const data = await response.json();
        setIsApiKeyActive(!!data.hasApiKey);
      } catch (err) {
        console.error("Failed to query backend config", err);
        setIsApiKeyActive(false);
      }
    }
    checkConfig();
  }, []);

  // Hydrate sessions from LocalStorage on mount
  useEffect(() => {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as ChatSession[];
        setSessions(parsed);
        if (parsed.length > 0) {
          setActiveSessionId(parsed[0].id);
          setAppMode(parsed[0].mode);
        }
      } catch (e) {
        console.error("Failed to parse cached sandbox sessions", e);
        initializeDefaultSetup();
      }
    } else {
      initializeDefaultSetup();
    }
  }, []);

  // Synchronize sessions cache to LocalStorage
  const saveToStorage = (updatedSessions: ChatSession[]) => {
    setSessions(updatedSessions);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedSessions));
  };

  const initializeDefaultSetup = () => {
    const initialSession: ChatSession = {
      id: "default-playground",
      name: "React Layout Sandbox",
      mode: "chat",
      systemInstruction: "You are an expert user interface architect specializing in React, TypeScript, and modern responsive grids.",
      model: "gemini-3.5-flash",
      temperature: 0.7,
      topK: 40,
      topP: 0.95,
      maxOutputTokens: 2048,
      safetySettings: [...DEFAULT_SAFETY_SETTINGS],
      freeformPrompt: "",
      chatHistory: [
        {
          id: "welcome-1",
          role: "model",
          text: "Welcome to your Google AI Studio Interactive Playpen! Choose another template from the sidebar or type a query inside the chatbar to begin streaming responses. Turn on 'System Instructions' above to customize my tone.",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
      ],
      timestamp: new Date().toISOString(),
    };

    saveToStorage([initialSession]);
    setActiveSessionId(initialSession.id);
    setAppMode("chat");
  };

  const getActiveSession = (): ChatSession | null => {
    return sessions.find((s) => s.id === activeSessionId) || null;
  };

  const handleUpdateSession = (updatedFields: Partial<ChatSession>) => {
    if (!activeSessionId) return;
    const updated = sessions.map((s) => {
      if (s.id === activeSessionId) {
        return {
          ...s,
          ...updatedFields,
          timestamp: new Date().toISOString(),
        };
      }
      return s;
    });
    saveToStorage(updated);
  };

  const handleNewSession = (mode: "freeform" | "chat") => {
    const id = "session-" + Math.random().toString(36).substring(4);
    const newSession: ChatSession = {
      id,
      name: `Playground #${sessions.length + 1}`,
      mode,
      systemInstruction: "You are a professional assistant designed to offer extremely detailed and code-rich answers.",
      model: "gemini-3.5-flash",
      temperature: 0.7,
      topK: 40,
      topP: 0.95,
      maxOutputTokens: 4096,
      safetySettings: [...DEFAULT_SAFETY_SETTINGS],
      freeformPrompt: "",
      chatHistory: [],
      timestamp: new Date().toISOString(),
    };

    const nextSessions = [newSession, ...sessions];
    saveToStorage(nextSessions);
    setActiveSessionId(id);
    setAppMode(mode);
    setStreamText("");
  };

  const handleDeleteSession = (id: string) => {
    const nextSessions = sessions.filter((s) => s.id !== id);
    saveToStorage(nextSessions);

    if (activeSessionId === id) {
      if (nextSessions.length > 0) {
        setActiveSessionId(nextSessions[0].id);
        setAppMode(nextSessions[0].mode);
      } else {
        setActiveSessionId(null);
      }
    }
    setStreamText("");
  };

  const handleToggleAppMode = (mode: "freeform" | "chat") => {
    setAppMode(mode);
    handleUpdateSession({ mode });
    setStreamText("");
  };

  const handleLoadSystemPreset = (preset: SystemInstructionPreset) => {
    handleUpdateSession({
      systemInstruction: preset.content,
    });
  };

  const handleLoadStarterPreset = (preset: StarterPreset) => {
    const id = "preset-" + Math.random().toString(36).substring(4);
    const newSession: ChatSession = {
      id,
      name: `${preset.name} Sandbox`,
      mode: preset.mode,
      systemInstruction: preset.systemInstruction,
      model: preset.model,
      temperature: preset.temperature,
      topK: 40,
      topP: 0.95,
      maxOutputTokens: 2048,
      safetySettings: [...DEFAULT_SAFETY_SETTINGS],
      freeformPrompt: preset.mode === "freeform" ? preset.prompt : "",
      chatHistory: preset.mode === "chat" ? [
        {
          id: "starter-prompt",
          role: "user",
          text: preset.prompt,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ] : [],
      timestamp: new Date().toISOString(),
    };

    const nextSessions = [newSession, ...sessions];
    saveToStorage(nextSessions);
    setActiveSessionId(id);
    setAppMode(preset.mode);
    setStreamText("");

    // If it's a chat, trigger automatic running
    if (preset.mode === "chat") {
      setTimeout(() => {
        runGeminiPrompt(newSession);
      }, 100);
    }
  };

  // Safe preset naming save method for right-hand settings panel
  const handleSaveActivePreset = (name: string) => {
    const active = getActiveSession();
    if (!active) return;
    handleUpdateSession({
      name,
    });
  };

  const handleCancelStream = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsGenerating(false);
    }
  };

  // Run Gemini API streaming orchestration
  const runGeminiPrompt = async (currentSessionOverride?: ChatSession) => {
    const active = currentSessionOverride || getActiveSession();
    if (!active || isGenerating) return;

    setIsGenerating(true);
    setStreamText("");

    // Set up AbortController for cancelable calls
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const mode = active.mode;
      const prompt = mode === "chat" 
        ? active.chatHistory[active.chatHistory.length - 1]?.text 
        : active.freeformPrompt;

      if (!prompt || !prompt.trim()) {
        setIsGenerating(false);
        return;
      }

      // Compile raw API payload
      const payload: any = {
        prompt,
        systemInstruction: active.systemInstruction,
        model: active.model,
        temperature: active.temperature,
        topK: active.topK,
        topP: active.topP,
        maxOutputTokens: active.maxOutputTokens,
        safetySettings: active.safetySettings,
        mode,
        chatHistory: mode === "chat" ? active.chatHistory.slice(0, -1) : [],
      };

      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let finished = false;
      let bufferText = "";

      while (!finished && reader) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunks = decoder.decode(value);
        const lines = chunks.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.slice(6).trim();
            if (dataStr === "[DONE]") {
              finished = true;
              break;
            }

            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.error) {
                throw new Error(parsed.error);
              }
              if (parsed.text) {
                bufferText += parsed.text;
                // Live visual stream rendering
                setStreamText(bufferText);
              }
            } catch (err) {
              // Ignore partial JSON parsing glitches in streaming chunk boundaries
            }
          }
        }
      }

      // Generation successful. Commit output back to persistent session history
      if (mode === "chat") {
        const newReply: ChatMessage = {
          id: Math.random().toString(36).substring(4),
          role: "model",
          text: bufferText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        const nextHistory = [...active.chatHistory, newReply];
        
        // Update active session locally
        const updated = sessions.map((s) => {
          if (s.id === active.id) {
            return {
              ...s,
              chatHistory: nextHistory,
              timestamp: new Date().toISOString(),
            };
          }
          return s;
        });
        saveToStorage(updated);
      } else {
        // Freeform mode, we can just let streamText stand or append it to cached logs
      }

    } catch (err: any) {
      if (err.name === "AbortError") {
        console.log("Stream actively canceled by user.");
      } else {
        console.error("Failed to query Gemini backend proxy", err);
        const errorPrompt = `⚠️ [API Request Error]: ${err.message || "Unable to reach Gemini proxy."}`;
        setStreamText(errorPrompt);

        // Append error statement in chat history as feedback
        if (active.mode === "chat") {
          const systemMsg: ChatMessage = {
            id: "err-" + Math.random().toString(36).substring(4),
            role: "model",
            text: errorPrompt,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
          const nextHistory = [...active.chatHistory, systemMsg];
          const updated = sessions.map((s) => {
            if (s.id === active.id) {
              return {
                ...s,
                chatHistory: nextHistory,
                timestamp: new Date().toISOString(),
              };
            }
            return s;
          });
          saveToStorage(updated);
        }
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const activeSession = getActiveSession();

  // Premium Paid-model workflow modal prompt simulation (abiding by system standards)
  const triggerPaidModelFlowNotification = () => {
    console.log("Simulating Google developer flow trigger...");
  };

  return (
    <div className="w-screen h-screen flex flex-col overflow-hidden bg-slate-900 border-t border-slate-800 text-slate-150 font-sans selection:bg-blue-600/30 selection:text-white">
      {/* Dynamic Security & API Key Attention Header */}
      {isApiKeyActive === false && (
        <div className="bg-yellow-950/40 border-b border-yellow-900/30 text-yellow-400 px-6 py-2.5 flex items-center justify-between text-xs font-sans tracking-wide animate-pulse">
          <div className="flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>
              <strong>Gemini API Key missing</strong>: Sandbox running under simulation parameters. Set your `GEMINI_API_KEY` in the secrets panel to enable real server-side connection.
            </span>
          </div>
          <div className="text-[10px] uppercase tracking-wider font-mono bg-yellow-500/10 px-2 py-0.5 rounded border border-yellow-500/20">
            WARNING ACTIVE
          </div>
        </div>
      )}

      {isApiKeyActive === true && (
        <div className="bg-slate-950 px-6 py-2 border-b border-slate-900 flex items-center justify-between text-[11px] font-mono text-slate-500 select-none">
          <div className="flex items-center gap-2">
            <ShieldCheck size={13} className="text-emerald-500" />
            <span className="text-slate-400">Gemini Pro API Key verified and active securely on Cloud Run middleware.</span>
          </div>
          <div id="connection-indicator" className="flex items-center gap-1.5 text-emerald-400 font-bold shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>PROXY ACTIVE</span>
          </div>
        </div>
      )}

      {/* Main split dashboard canvas */}
      <div className="flex-1 flex flex-row overflow-hidden">
        {/* Left pane Nav Rail */}
        <Sidebar
          sessions={sessions}
          activeSessionId={activeSessionId}
          onSelectSession={setActiveSessionId}
          onNewSession={handleNewSession}
          onDeleteSession={handleDeleteSession}
          onLoadStarterPreset={handleLoadStarterPreset}
          onLoadSystemPreset={handleLoadSystemPreset}
          appMode={appMode}
          onToggleAppMode={handleToggleAppMode}
        />

        {/* Center Sandbox Workspace Canvas */}
        <MainWorkspace
          session={activeSession}
          onUpdateSession={handleUpdateSession}
          onRunPrompt={() => runGeminiPrompt()}
          onStopPrompt={handleCancelStream}
          isGenerating={isGenerating}
          streamText={streamText}
        />

        {/* Right Parameters Settings Rail */}
        {activeSession && (
          <RightSettingsPanel
            model={activeSession.model}
            onModelChange={(model) => handleUpdateSession({ model })}
            temperature={activeSession.temperature}
            onTemperatureChange={(temperature) => handleUpdateSession({ temperature })}
            topK={activeSession.topK}
            onTopKChange={(topK) => handleUpdateSession({ topK })}
            topP={activeSession.topP}
            onTopPChange={(topP) => handleUpdateSession({ topP })}
            maxOutputTokens={activeSession.maxOutputTokens}
            onMaxOutputTokensChange={(maxOutputTokens) => handleUpdateSession({ maxOutputTokens })}
            safetySettings={activeSession.safetySettings}
            onSafetySettingsChange={(safetySettings) => handleUpdateSession({ safetySettings })}
            onSavePreset={handleSaveActivePreset}
            onOpenCodeExport={() => setShowCodeModal(true)}
            showPaidModelFlow={triggerPaidModelFlowNotification}
          />
        )}
      </div>

      {/* Code Export Portal Modal */}
      {activeSession && (
        <CodeExportModal
          isOpen={showCodeModal}
          onClose={() => setShowCodeModal(false)}
          prompt={activeSession.mode === "freeform" ? activeSession.freeformPrompt : (activeSession.chatHistory[activeSession.chatHistory.length - 1]?.text || "")}
          systemInstruction={activeSession.systemInstruction}
          model={activeSession.model}
          temperature={activeSession.temperature}
          topK={activeSession.topK}
          topP={activeSession.topP}
          maxOutputTokens={activeSession.maxOutputTokens}
        />
      )}
    </div>
  );
}

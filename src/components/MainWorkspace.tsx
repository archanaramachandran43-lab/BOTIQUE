import React, { useState, useEffect, useRef } from "react";
import { Play, Sparkles, Send, Trash, Copy, Check, MessageSquare, Terminal, Eye, HelpCircle, ChevronDown, ChevronUp } from "lucide-react";
import { ChatMessage, ChatSession } from "../types";

interface MainWorkspaceProps {
  session: ChatSession | null;
  onUpdateSession: (updated: Partial<ChatSession>) => void;
  onRunPrompt: () => void;
  onStopPrompt: () => void;
  isGenerating: boolean;
  streamText: string;
}

export default function MainWorkspace({
  session,
  onUpdateSession,
  onRunPrompt,
  onStopPrompt,
  isGenerating,
  streamText,
}: MainWorkspaceProps) {
  const [showInstructions, setShowInstructions] = useState(true);
  const [chatInput, setChatInput] = useState("");
  const [copiedBlockIndex, setCopiedBlockIndex] = useState<number | null>(null);
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat to bottom when generating or history changes
  useEffect(() => {
    if (session?.mode === "chat") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [session?.chatHistory, streamText, session?.mode]);

  if (!session) {
    return (
      <div id="empty-state-canvas" className="flex-1 flex flex-col items-center justify-center bg-slate-900/60 p-8 text-center select-none">
        <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl shadow-xl max-w-sm">
          <Terminal size={32} className="mx-auto text-blue-500 mb-4 animate-bounce" />
          <h2 className="text-sm font-bold text-slate-100 font-sans tracking-tight mb-2">
            No Sandbox Selected
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Sandbox sessions hold independent prompt histories, system settings, and templates. Click a preset or create a workspace.
          </p>
        </div>
      </div>
    );
  }

  // Predefined prompt suggestions for instant engagement
  const SUGGESTIONS = [
    { label: "Refactor to modern hooks", prompt: "Explain the hooks pattern and refactor this plain legacy component to use modern standard functional hooks." },
    { label: "Explain like I'm 5", prompt: "Please explain the difference between client-side rendering (CSR) and server-side rendering (SSR) using an easy-to-understand restaurant analogy." },
    { label: "Write Tailwind button group", prompt: "Write modern JSX for a group of three Tailwind-styled navigation buttons, including subtle hover state highlights and modern flex layouts." }
  ];

  // Lightweight custom markdown chunks parser
  interface Block {
    type: "text" | "code";
    content: string;
    language?: string;
  }

  const parseMarkdownContent = (text: string): Block[] => {
    if (!text) return [];
    
    const blocks: Block[] = [];
    const parts = text.split(/(```[\s\S]*?```)/g);

    parts.forEach((part) => {
      if (part.startsWith("```") && part.endsWith("```")) {
        const match = part.match(/```(\w*)\n([\s\S]*?)```/);
        const language = match ? match[1] : "";
        const content = match ? match[2] : part.slice(3, -3);
        blocks.push({
          type: "code",
          content: content.trim(),
          language: language || "code",
        });
      } else {
        if (part) {
          blocks.push({
            type: "text",
            content: part,
          });
        }
      }
    });

    return blocks;
  };

  const handleCopyCodeBlock = async (code: string, index: number) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedBlockIndex(index);
      setTimeout(() => setCopiedBlockIndex(null), 2500);
    } catch (err) {
      console.error("Failed to copy code block", err);
    }
  };

  // Human-legible markdown text renderer (handles list bullets, bold lines)
  const renderTextBlock = (text: string) => {
    const lines = text.split("\n");
    return lines.map((line, lid) => {
      let content = line;
      
      // Bold syntax conversion e.g. **hello**
      const boldRegex = /\*\*([\s\S]+?)\*\*/g;
      const isBoldLine = boldRegex.test(content);
      
      const elements: React.ReactNode[] = [];
      let lastIdx = 0;
      boldRegex.lastIndex = 0;
      
      let match;
      while ((match = boldRegex.exec(content)) !== null) {
        if (match.index > lastIdx) {
          elements.push(content.substring(lastIdx, match.index));
        }
        elements.push(<strong key={match.index} className="text-slate-100 font-semibold">{match[1]}</strong>);
        lastIdx = boldRegex.lastIndex;
      }
      
      if (lastIdx < content.length) {
        elements.push(content.substring(lastIdx));
      }

      const finalLine = elements.length > 0 ? elements : line;

      // Unordered list checks
      if (line.match(/^\s*[-\*]\s(.*)/)) {
        const listContent = line.replace(/^\s*[-\*]\s/, "");
        return (
          <li key={lid} className="ml-4 list-disc text-xs text-slate-350 leading-relaxed my-1 select-text">
            {isBoldLine ? finalLine : listContent}
          </li>
        );
      }

      // Ordered list checks e.g. 1. Item
      if (line.match(/^\s*\d+\.\s(.*)/)) {
        const numContent = line.replace(/^\s*\d+\.\s/, "");
        return (
          <ol key={lid} className="ml-4 list-decimal text-xs text-slate-350 leading-relaxed my-1 select-text">
            <li className="pl-1 my-0.5">{isBoldLine ? finalLine : numContent}</li>
          </ol>
        );
      }

      // Header checks
      if (line.startsWith("###")) {
        return (
          <h4 key={lid} className="text-xs font-semibold text-blue-400 font-sans tracking-tight pt-3 pb-1 uppercase tracking-wide select-text">
            {line.replace("###", "").trim()}
          </h4>
        );
      }
      if (line.startsWith("##")) {
        return (
          <h3 key={lid} className="text-sm font-bold text-slate-150 font-sans tracking-tight pt-4 pb-1.5 border-b border-slate-900 select-text">
            {line.replace("##", "").trim()}
          </h3>
        );
      }

      return (
        <p key={lid} className="text-xs text-slate-350 leading-relaxed my-2 select-text min-h-[14px]">
          {finalLine}
        </p>
      );
    });
  };

  const handleSendChat = () => {
    if (!chatInput.trim() || isGenerating) return;
    
    // Append the user message manually to state
    const userMsg: ChatMessage = {
      id: Math.random().toString(36).substring(4),
      role: "user",
      text: chatInput,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const newHistory = [...session.chatHistory, userMsg];
    onUpdateSession({
      chatHistory: newHistory,
      name: session.chatHistory.length === 0 ? chatInput.substring(0, 32) : session.name,
    });

    // Reset input and run prompt action
    setChatInput("");
    
    // Wait until parent updates, or trigger run immediately
    setTimeout(() => {
      onRunPrompt();
    }, 50);
  };

  const handleClearHistory = () => {
    onUpdateSession({
      chatHistory: [],
      freeformPrompt: "",
    });
  };

  return (
    <section id="workspace-main-panel" className="flex-1 flex flex-col h-full overflow-hidden bg-slate-900 select-none">
      {/* Accordion panel for System Instructions */}
      <div className="bg-slate-950 border-b border-slate-850 p-4 transition-all">
        <div
          onClick={() => setShowInstructions(!showInstructions)}
          className="flex items-center justify-between cursor-pointer group select-none"
        >
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full group-hover:animate-ping" />
            <span className="text-[11px] font-bold text-slate-300 group-hover:text-slate-100 uppercase tracking-wider font-sans">
              System Instruction / Chat Persona
            </span>
            <HelpCircle size={12} className="text-slate-500" title="System rules that govern backend prompt responses" />
          </div>
          <div className="text-slate-400 group-hover:text-slate-200 transition-colors">
            {showInstructions ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </div>
        </div>

        {showInstructions && (
          <div className="mt-3 space-y-2 animate-fade-in">
            <textarea
              placeholder="e.g., You are a strict JavaScript compiler. Point out semantic issues and render output inside raw JSON blocks..."
              value={session.systemInstruction}
              onChange={(e) => onUpdateSession({ systemInstruction: e.target.value })}
              className="w-full h-20 text-xs bg-slate-900 text-slate-200 border border-slate-800 rounded-lg p-3 font-sans focus:outline-hidden focus:ring-1 focus:ring-blue-500/55 resize-none leading-relaxed"
            />
            <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono">
              <span>Dynamic payload insertion active</span>
              <span>{(session.systemInstruction || "").length} characters</span>
            </div>
          </div>
        )}
      </div>

      {/* Main interactive area: splits based on mode */}
      <div className="flex-1 overflow-hidden">
        {session.mode === "freeform" ? (
          /* ==============================================
             FREEFORM MODE LAYOUT
             ============================================== */
          <div className="h-full flex flex-row divide-x divide-slate-850">
            {/* Left Prompt Editor Pane */}
            <div className="w-1/2 flex flex-col h-full bg-slate-950/25">
              <div className="px-5 py-3 border-b border-slate-900 flex justify-between items-center bg-slate-950/50">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-sans">
                  Prompt Sandbox Input
                </span>
                <button
                  onClick={handleClearHistory}
                  className="text-[10px] text-slate-500 hover:text-rose-400 flex items-center gap-1 transition-colors"
                >
                  <Trash size={11} />
                  <span>Clear sandbox</span>
                </button>
              </div>

              <div className="flex-1 p-5 flex flex-col">
                <textarea
                  placeholder="Draft your raw prompt query here... e.g., 'Write a quick function to calculate factorial.'"
                  value={session.freeformPrompt}
                  onChange={(e) => onUpdateSession({ freeformPrompt: e.target.value, name: e.target.value.substring(0, 32) || session.name })}
                  className="flex-grow w-full bg-slate-900 text-slate-200 border border-slate-800 rounded-xl p-4 font-sans text-xs focus:outline-hidden focus:ring-1 focus:ring-blue-500/50 resize-none leading-relaxed selection:bg-blue-900/40"
                />

                {/* Hot Actions Bar */}
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex gap-2">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s.label}
                        onClick={() => onUpdateSession({ freeformPrompt: s.prompt, name: s.label })}
                        className="text-[10px] px-2.5 py-1 bg-slate-900 hover:bg-slate-850 border border-slate-850 hover:border-slate-750 text-slate-400 hover:text-slate-200 rounded-md transition-all font-sans"
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    {isGenerating ? (
                      <button
                        onClick={onStopPrompt}
                        className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-755 border border-slate-700 text-rose-400 font-medium rounded-lg text-xs transition-colors shrink-0 font-sans"
                      >
                        <Trash size={12} />
                        <span>Cancel Stream</span>
                      </button>
                    ) : (
                      <button
                        onClick={onRunPrompt}
                        disabled={!session.freeformPrompt.trim()}
                        className={`flex items-center gap-1.5 px-4.5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-lg text-xs transition-all shrink-0 font-sans shadow-md border border-blue-550 ${
                          !session.freeformPrompt.trim() ? "opacity-50 cursor-not-allowed bg-slate-850 text-slate-500 border-transparent shadow-none" : ""
                        }`}
                      >
                        <Play size={12} />
                        <span>Run Prompt</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Live Stream Presentation Output Pane */}
            <div className="w-1/2 flex flex-col h-full bg-slate-950/45">
              <div className="px-5 py-3 border-b border-slate-900 flex justify-between items-center bg-slate-950/50">
                <div className="flex items-center gap-1.5">
                  <Eye size={12} className="text-indigo-400" />
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-sans">
                    Console Stream Output
                  </span>
                </div>
                {isGenerating && (
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                    <span className="text-[9px] font-mono text-blue-400 tracking-wider">GENERATING CHUNKS</span>
                  </div>
                )}
              </div>

              <div className="flex-1 p-5 overflow-y-auto space-y-4 scrollbar-thin scrollbar-thumb-slate-850 scrollbar-track-transparent">
                {!streamText ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500">
                    <Terminal size={24} className="text-slate-700 mb-2 rotate-12" />
                    <p className="text-[11px] font-mono leading-relaxed max-w-xs">
                      Press "Run Prompt" to execute request. Real-time Gemini response stream will render inside this console output window.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4 pr-1 animate-fade-in select-text">
                    {parseMarkdownContent(streamText).map((block, idx) => (
                      <div key={idx}>
                        {block.type === "code" ? (
                          <div className="border border-slate-800 rounded-xl overflow-hidden shadow-lg my-3">
                            <div className="bg-slate-950/90 px-4 py-2 border-b border-slate-850 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                              <span>{block.language.toUpperCase()}</span>
                              <button
                                onClick={() => handleCopyCodeBlock(block.content, idx)}
                                className="flex items-center gap-1 text-slate-500 hover:text-slate-200 transition-colors"
                              >
                                {copiedBlockIndex === idx ? (
                                  <>
                                    <Check size={11} className="text-green-400 animate-pulse" />
                                    <span className="text-green-400">Copied!</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy size={11} />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <pre className="p-4 bg-slate-950 font-mono text-xs text-slate-300 leading-relaxed overflow-x-auto whitespace-pre selection:bg-blue-900/30">
                              <code>{block.content}</code>
                            </pre>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            {renderTextBlock(block.content)}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* ==============================================
             CHAT PROMPT MODE LAYOUT
             ============================================== */
          <div className="h-full flex flex-col bg-slate-950/20">
            {/* Conversation list */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4 scrollbar-thin scrollbar-thumb-slate-850 scrollbar-track-transparent">
              {session.chatHistory.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto select-none mt-10">
                  <MessageSquare size={32} className="text-blue-500/40 mb-3" />
                  <h3 className="text-sm font-bold text-slate-100 font-sans tracking-tight mb-2">
                    Interactive Chat Playpen
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed mb-6">
                    Start a chat session with system instruction persona context. Use any suggestion chips below to boot-off.
                  </p>
                  
                  <div className="grid grid-cols-1 gap-2 w-full">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s.label}
                        onClick={() => {
                          setChatInput(s.prompt);
                        }}
                        className="text-left py-2.5 px-3.5 bg-slate-900 hover:bg-slate-855 border border-slate-850 hover:border-slate-750 text-slate-300 hover:text-slate-100 rounded-xl transition-all text-xs flex justify-between items-center group font-sans"
                      >
                        <span>{s.label}</span>
                        <Sparkles size={11} className="text-slate-550 group-hover:text-blue-400 transition-colors" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-5 pr-1 select-text">
                  {session.chatHistory.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.role === "user" ? "items-end" : "items-start"
                      }`}
                    >
                      {/* Badge / Avatar row */}
                      <div className="flex items-center gap-1.5 mb-1 text-[10px] font-mono text-slate-500">
                        {msg.role === "user" ? (
                          <>
                            <span>User query</span>
                            <span className="w-1 h-1 rounded-full bg-blue-500" />
                          </>
                        ) : (
                          <>
                            <Sparkles size={10} className="text-blue-400 animate-pulse" />
                            <span className="text-slate-300 font-bold">Gemini Agent</span>
                          </>
                        )}
                        <span className="text-[9px] text-slate-600 font-medium ml-1">{msg.timestamp}</span>
                      </div>

                      {/* Content Bubble */}
                      <div
                        className={`max-w-[85%] rounded-2xl p-4 shadow-md leading-relaxed border ${
                          msg.role === "user"
                            ? "bg-slate-900 border-slate-800 text-slate-100 rounded-tr-none px-4 py-3 select-text"
                            : "bg-slate-950/70 border-slate-905 text-slate-300 rounded-tl-none pr-5 pl-5 select-text"
                        }`}
                      >
                        {msg.role === "user" ? (
                          <p className="text-xs select-text">{msg.text}</p>
                        ) : (
                          <div className="space-y-3 select-text">
                            {parseMarkdownContent(msg.text).map((block, idx) => (
                              <div key={idx}>
                                {block.type === "code" ? (
                                  <div className="border border-slate-800 rounded-xl overflow-hidden my-3 shadow-lg select-text">
                                    <div className="bg-slate-950/95 px-4 py-2 border-b border-slate-850 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                                      <span>{block.language.toUpperCase()}</span>
                                      <button
                                        onClick={() => handleCopyCodeBlock(block.content, idx)}
                                        className="flex items-center gap-1 text-slate-500 hover:text-slate-200 transition-colors"
                                      >
                                        {copiedBlockIndex === idx ? (
                                          <>
                                            <Check size={11} className="text-green-400 animate-pulse" />
                                            <span className="text-green-400">Copied!</span>
                                          </>
                                        ) : (
                                          <>
                                            <Copy size={11} />
                                            <span>Copy</span>
                                          </>
                                        )}
                                      </button>
                                    </div>
                                    <pre className="p-4 bg-slate-950 font-mono text-xs text-slate-300 leading-relaxed overflow-x-auto whitespace-pre select-text">
                                      <code>{block.content}</code>
                                    </pre>
                                  </div>
                                ) : (
                                  <div className="space-y-1 select-text">
                                    {renderTextBlock(block.content)}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Incoming streaming response */}
                  {isGenerating && streamText && (
                    <div className="flex flex-col items-start">
                      <div className="flex items-center gap-1.5 mb-1 text-[10px] font-mono text-blue-400 font-bold uppercase tracking-wide">
                        <Sparkles size={11} className="animate-spin text-blue-500" />
                        <span>Incoming stream...</span>
                      </div>
                      <div className="max-w-[85%] rounded-2xl rounded-tl-none p-5 bg-slate-950/70 border border-slate-905 text-slate-350 shadow-md">
                        <div className="space-y-3">
                          {parseMarkdownContent(streamText).map((block, idx) => (
                            <div key={idx}>
                              {block.type === "code" ? (
                                <div className="border border-slate-800 rounded-xl overflow-hidden my-3">
                                  <div className="bg-slate-950 px-4 py-2 border-b border-slate-850 flex items-center justify-between text-[11px] text-slate-405 font-mono">
                                    <span>{block.language.toUpperCase()}</span>
                                  </div>
                                  <pre className="p-4 bg-slate-950 font-mono text-xs text-slate-300 leading-relaxed overflow-x-auto whitespace-pre">
                                    <code>{block.content}</code>
                                  </pre>
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  {renderTextBlock(block.content)}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>
              )}
            </div>

            {/* Bottom active chat control-bar */}
            <div className="p-4 border-t border-slate-900 bg-slate-950/50">
              <div className="max-w-4xl mx-auto flex gap-3 items-center">
                <input
                  type="text"
                  placeholder="Ask a question or request a prompt template rewrite..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !isGenerating) handleSendChat();
                  }}
                  className="flex-1 text-xs bg-slate-900 text-slate-200 border border-slate-800 rounded-xl px-4 py-3.5 focus:outline-hidden focus:ring-1 focus:ring-blue-500/50"
                  disabled={isGenerating}
                />
                
                {isGenerating ? (
                  <button
                    onClick={onStopPrompt}
                    className="p-3 bg-slate-800 hover:bg-slate-755 border border-slate-700 rounded-xl text-rose-400 transition-all select-none hover:rotate-90 duration-300 shrink-0 shadow-md"
                    title="Stop Generating Response"
                  >
                    <Trash size={16} />
                  </button>
                ) : (
                  <button
                    onClick={handleSendChat}
                    disabled={!chatInput.trim()}
                    className={`p-3 bg-blue-600 hover:bg-blue-505 active:bg-blue-700 rounded-xl text-white transition-all select-none shadow-md shrink-0 border border-blue-550 ${
                      !chatInput.trim() ? "opacity-50 cursor-not-allowed bg-slate-850 border-transparent shadow-none text-slate-500" : "active:scale-95"
                    }`}
                  >
                    <Send size={15} />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

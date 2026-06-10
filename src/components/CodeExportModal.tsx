import { useState } from "react";
import { X, Copy, Check } from "lucide-react";

interface CodeExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  prompt: string;
  systemInstruction: string;
  model: string;
  temperature: number;
  topK: number;
  topP: number;
  maxOutputTokens: number;
}

export default function CodeExportModal({
  isOpen,
  onClose,
  prompt,
  systemInstruction,
  model,
  temperature,
  topK,
  topP,
  maxOutputTokens,
}: CodeExportModalProps) {
  const [activeTab, setActiveTab] = useState<"js" | "python" | "curl">("js");
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Escape helpers for safe code presentation
  const escapeString = (str: string) => {
    return str.replace(/"/g, '\\"').replace(/\n/g, "\\n");
  };

  const getJsCode = () => {
    return `import { GoogleGenAI } from "@google/genai";

// Initialize client with named apiKey parameter
const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY 
});

async function runPrompt() {
  const response = await ai.models.generateContent({
    model: "${model}",
    contents: "${escapeString(prompt || "Your prompt here")}",
    config: {
      temperature: ${temperature},
      systemInstruction: "${escapeString(systemInstruction)}",
      topK: ${topK},
      topP: ${topP},
      maxOutputTokens: ${maxOutputTokens}
    }
  });

  console.log(response.text);
}

runPrompt();`;
  };

  const getPythonCode = () => {
    return `from google import genai
from google.genai import types

# Initialize client
client = genai.Client()

response = client.models.generate_content(
    model='${model}',
    contents='${escapeString(prompt || "Your prompt here")}',
    config=types.GenerateContentConfig(
        system_instruction='${escapeString(systemInstruction)}',
        temperature=${temperature},
        top_k=${topK},
        top_p=${topP},
        max_output_tokens=${maxOutputTokens}
    )
)

print(response.text)`;
  };

  const getCurlCode = () => {
    return `curl "https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=\${GEMINI_API_KEY}" \\
-H "Content-Type: application/json" \\
-d '{
  "contents": [{
    "parts": [{"text": "${escapeString(prompt || "Your prompt here")}"}]
  }],
  "systemInstruction": {
    "parts": [{"text": "${escapeString(systemInstruction)}"}]
  },
  "generationConfig": {
    "temperature": ${temperature},
    "topK": ${topK},
    "topP": ${topP},
    "maxOutputTokens": ${maxOutputTokens}
  }
}'`;
  };

  const getActiveCode = () => {
    if (activeTab === "js") return getJsCode();
    if (activeTab === "python") return getPythonCode();
    return getCurlCode();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getActiveCode());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy code to clipboard", err);
    }
  };

  return (
    <div id="code-export-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
      <div id="code-export-modal" className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div>
            <h3 className="text-lg font-semibold text-slate-100 font-sans tracking-tight">
              Get Code Boilerplate
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Integrate this prompt configuration into your codebase with custom parameters
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Code Tabs */}
        <div className="flex items-center justify-between px-6 py-2 bg-slate-950/40 border-b border-slate-800">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab("js")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeTab === "js"
                  ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              JavaScript SDK
            </button>
            <button
              onClick={() => setActiveTab("python")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeTab === "python"
                  ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Python Client
            </button>
            <button
              onClick={() => setActiveTab("curl")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeTab === "curl"
                  ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              cURL API
            </button>
          </div>

          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-850 rounded-md text-xs font-medium text-slate-200 transition-all border border-slate-750"
          >
            {copied ? (
              <>
                <Check size={14} className="text-green-400 animate-pulse" />
                <span className="text-green-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy size={14} />
                <span>Copy Code</span>
              </>
            )}
          </button>
        </div>

        {/* Code Body */}
        <div className="flex-1 overflow-auto bg-slate-950 p-6">
          <pre className="font-mono text-xs text-slate-300 leading-relaxed overflow-x-auto whitespace-pre select-all selection:bg-blue-900/40 selection:text-blue-200">
            <code>{getActiveCode()}</code>
          </pre>
        </div>

        {/* Info footer */}
        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 text-[11px] text-slate-500 flex justify-between items-center">
          <span>Make sure you use the modern Google Gen AI SDK (`@google/genai` or `google-genai`)</span>
          <a
            href="https://ai.google.dev/gemini-api/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-500 hover:underline"
          >
            Read API Docs
          </a>
        </div>
      </div>
    </div>
  );
}

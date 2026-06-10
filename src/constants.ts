import { SystemInstructionPreset, StarterPreset, SafetySetting } from "./types";

export const AVAILABLE_MODELS = [
  { id: "gemini-3.5-flash", name: "Gemini 3.5 Flash", desc: "Our fastest, most cost-effective model for general, speed-critical prompts." },
  { id: "gemini-3.1-pro-preview", name: "Gemini 3.1 Pro (Preview)", desc: "Outstanding reasoning, coding, and logical orchestration for complex tasks. Requires premium access.", isPremium: true },
  { id: "gemini-3.1-flash-lite", name: "Gemini 3.1 Flash Lite", desc: "Optimized for minimal latency tasks with light token capacity." }
];

export const SYSTEM_INSTRUCTION_PRESETS: SystemInstructionPreset[] = [
  {
    name: "Senior React Architect",
    role: "Architect",
    content: "You are a Senior React Developer and Front-end Architect. Provide robust, clean-code, and modular answers styled exclusively with Tailwind CSS. Incorporate TypeScript type safety at every level without shortcuts."
  },
  {
    name: "Socratic Coding Coach",
    role: "Instructor",
    content: "You are a kind Socratic coding mentor. Never simply hand out the complete code immediately. Break down the logic step-by-step, explain the conceptual underpinnings, and ask 1 or 2 targeted, guiding questions to encourage self-solving."
  },
  {
    name: "Creative Content Director",
    role: "Storyteller",
    content: "You are an expert copywriter, creative visual director, and blogger. Write engaging, warm, eye-catching copy and structured write-ups using generous modern analogies and clear markdown dividers."
  },
  {
    name: "JSON Schema Parser",
    role: "Data Parser",
    content: "You are an automated backend JSON database parser. Respond ONLY with valid, minified raw JSON that matches structural contracts, without markdown block wrappers or conversational remarks."
  }
];

export const STARTER_PRESETS: StarterPreset[] = [
  {
    name: "React Modern Card Refactor",
    description: "Transforms plain old markup to high-vibe modern styled elements.",
    mode: "freeform",
    systemInstruction: "You are a Senior React Developer and Front-end Architect. Provide robust, clean-code, and modular answers styled exclusively with Tailwind CSS. Incorporate TypeScript type safety at every level without shortcuts.",
    prompt: `Refactor this legacy component into a slick modern React & Tailwind card. Add subtle hover scaling and rich slate highlights:

function OldFeatureCard() {
  return (
    <div style={{border: '1px solid #ccc', padding: 20}}>
      <h3>Premium Feature</h3>
      <p>Activate cloud-native continuous integration and deployments instantly with single click checkout.</p>
      <button style={{background: 'blue', color: '#fff'}}>Get Started</button>
    </div>
  );
}`,
    model: "gemini-3.5-flash",
    temperature: 0.2
  },
  {
    name: "Python Bug Hunt Tutor",
    description: "Start a chat sandbox session to debug a broken sorting algorithm Socratically.",
    mode: "chat",
    systemInstruction: "You are a kind Socratic coding mentor. Never simply hand out the complete code immediately. Break down the logic step-by-step, explain the conceptual underpinnings, and ask 1 or 2 targeted, guiding questions to encourage self-solving.",
    prompt: "Hey there! I am trying to build a QuickSort function in Python but it somehow runs into infinite recursion. Here is my partition step:\n\ndef partition(arr, low, high):\n    pivot = arr[high]\n    i = low - 1\n    for j in range(low, high):\n        if arr[j] <= pivot:\n            i += 1\n            arr[i], arr[j] = arr[j], arr[i]\n    arr[i+1], arr[high] = arr[high], arr[i+1]\n    return i + 1\n\nCan you look at why this might fail or how I can trace it?",
    model: "gemini-3.5-flash",
    temperature: 0.7
  },
  {
    name: "Landing Page Copywriting",
    description: "Let Gemini compose headline layouts and subtext options.",
    mode: "freeform",
    systemInstruction: "You are an expert copywriter, creative visual director, and blogger. Write engaging, warm, eye-catching copy and structured write-ups using generous modern analogies and clear markdown dividers.",
    prompt: "Compose three bold, distinctive, highly persuasive headline-and-subheadline layouts for a luxury productivity notebook called 'Chronos'. The angle is slow, tactile crafting vs frantic digital notification clutter.",
    model: "gemini-3.5-flash",
    temperature: 0.82
  }
];

export const DEFAULT_SAFETY_SETTINGS: SafetySetting[] = [
  { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
  { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
  { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
  { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" }
];

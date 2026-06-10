export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
}

export interface ChatSession {
  id: string;
  name: string;
  mode: "freeform" | "chat";
  systemInstruction: string;
  model: string;
  temperature: number;
  topK: number;
  topP: number;
  maxOutputTokens: number;
  safetySettings: SafetySetting[];
  freeformPrompt: string;
  chatHistory: ChatMessage[];
  timestamp: string;
}

export interface SafetySetting {
  category: "HARM_CATEGORY_HARASSMENT" | "HARM_CATEGORY_HATE_SPEECH" | "HARM_CATEGORY_SEXUALLY_EXPLICIT" | "HARM_CATEGORY_DANGEROUS_CONTENT";
  threshold: "BLOCK_NONE" | "BLOCK_LOW_AND_ABOVE" | "BLOCK_MEDIUM_AND_ABOVE" | "BLOCK_ONLY_HIGH";
}

export interface SystemInstructionPreset {
  name: string;
  role: string;
  content: string;
}

export interface StarterPreset {
  name: string;
  description: string;
  mode: "freeform" | "chat";
  systemInstruction: string;
  prompt: string;
  model: string;
  temperature: number;
}

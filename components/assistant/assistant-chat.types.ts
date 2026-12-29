export type AssistantChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  private?: boolean;
  section?: import("@/lib/ai/conversation").Destination;
  project?: string;
  note?: string;
  tr?: boolean;
  source?: string;
  alternatives?: boolean;
  tokens?: number;
  modelUsage?: number;
  modelLimit?: number;
};

export type AssistantChatResponse = {
  answer: string;
  language: "tr" | "en";
  latencyMs: number;
};

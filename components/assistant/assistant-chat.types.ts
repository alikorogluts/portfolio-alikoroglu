export type AssistantChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  private?: boolean;
  section?: import("@/lib/ai/conversation").Destination;
  project?: string;
  note?: string;
  tr?: boolean;
  alternatives?: boolean;
};

export type AssistantChatResponse = {
  answer: string;
  language: "tr" | "en";
  latencyMs: number;
};

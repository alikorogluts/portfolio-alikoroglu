export type AssistantChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  private?: boolean;
  section?: import("@/lib/ai/conversation").Destination;
  tr?: boolean;
};

export type AssistantChatResponse = {
  answer: string;
  language: "tr" | "en";
  latencyMs: number;
};

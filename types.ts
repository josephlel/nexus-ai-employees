export interface VersionRecord {
  version: number;
  content: string;
  timestamp: number;
  author?: string;
}

export interface VersionedContent {
  current: string;
  history: VersionRecord[];
}

export interface ToolDefinition {
  id: string;
  name: string;
  description: string;
  parameters: string; // JSON Schema string
  isBuiltIn?: boolean; // e.g., Google Search
}

export interface AIEmployee {
  id: string;
  name: string;
  role: string;
  avatar: string;
  systemPrompt: VersionedContent;
  context: VersionedContent; // RAG or static context
  tools: string[]; // List of Tool IDs
  memoryEnabled: boolean;
  model: string;
  createdAt: number;
  updatedAt: number;
}

export interface GroundingSource {
  uri: string;
  title: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'tool';
  text?: string;
  toolCalls?: ToolCall[];
  toolResponse?: ToolResponse;
  timestamp: number;
  isError?: boolean;
  groundingSources?: GroundingSource[];
}

export interface ToolCall {
  id: string;
  name: string;
  args: Record<string, any>;
}

export interface ToolResponse {
  id: string; // Matches ToolCall id
  name: string;
  result: string; // JSON string result
}

export type View = 'dashboard' | 'editor' | 'tools' | 'settings';
import { GoogleGenAI, FunctionDeclaration, Tool } from '@google/genai';
import { AIEmployee, ToolDefinition, ChatMessage } from '../types';

export class GeminiService {
  private ai: GoogleGenAI;
  private apiKey: string | undefined;

  constructor() {
    this.apiKey = process.env.API_KEY;
    if (this.apiKey) {
      this.ai = new GoogleGenAI({ apiKey: this.apiKey });
    } else {
      console.error("API_KEY is missing from environment variables.");
    }
  }

  // Convert our internal ToolDefinition to Gemini Tool
  private mapTools(toolDefs: ToolDefinition[]): Tool[] {
    const functionDeclarations: FunctionDeclaration[] = [];
    let hasSearch = false;

    toolDefs.forEach(t => {
      if (t.isBuiltIn && t.name === 'googleSearch') {
        hasSearch = true;
      } else {
        try {
          const parameters = JSON.parse(t.parameters);
          functionDeclarations.push({
            name: t.name,
            description: t.description,
            parameters: parameters,
          });
        } catch (e) {
          console.warn(`Invalid parameters for tool ${t.name}`, e);
          functionDeclarations.push({
            name: t.name,
            description: t.description,
          });
        }
      }
    });

    const tool: Tool = {};
    if (functionDeclarations.length > 0) {
      tool.functionDeclarations = functionDeclarations;
    }
    if (hasSearch) {
      tool.googleSearch = {};
    }

    return Object.keys(tool).length > 0 ? [tool] : [];
  }

  // Safe JSON parse wrapper
  private safeParseToolResult(result: string): any {
    try {
      return JSON.parse(result);
    } catch {
      return { result };
    }
  }

  async sendMessage(
    employee: AIEmployee,
    history: ChatMessage[],
    message: string,
    activeTools: ToolDefinition[]
  ) {
    if (!this.apiKey) throw new Error("API Key not found");

    const tools = this.mapTools(activeTools);
    
    // Construct System Instruction
    const combinedSystemPrompt = `
      ROLE: ${employee.role}
      NAME: ${employee.name}
      
      INSTRUCTIONS:
      ${employee.systemPrompt.current}

      CONTEXT:
      ${employee.context.current}
    `.trim();

    const contents = [];
    
    if (employee.memoryEnabled) {
      for (const msg of history) {
        if (msg.role === 'user') {
          contents.push({ role: 'user', parts: [{ text: msg.text }] });
        } else if (msg.role === 'model' && msg.text) {
          contents.push({ role: 'model', parts: [{ text: msg.text }] });
        } else if (msg.role === 'model' && msg.toolCalls) {
            // Reconstruct tool call message
            const parts = msg.toolCalls.map(tc => ({
                functionCall: {
                    name: tc.name,
                    args: tc.args
                }
            }));
            contents.push({ role: 'model', parts });
        } else if (msg.role === 'tool' && msg.toolResponse) {
             contents.push({
                 role: 'tool',
                 parts: [{
                     functionResponse: {
                         name: msg.toolResponse.name,
                         response: this.safeParseToolResult(msg.toolResponse.result)
                     }
                 }]
             });
        }
      }
    }

    // Add current user message
    contents.push({ role: 'user', parts: [{ text: message }] });

    try {
        const response = await this.ai.models.generateContent({
            model: employee.model || 'gemini-3-flash-preview',
            contents: contents,
            config: {
                systemInstruction: combinedSystemPrompt,
                tools: tools,
            }
        });

        return response;
    } catch (error) {
        console.error("Gemini API Error:", error);
        throw error;
    }
  }

  async sendToolResponse(
    employee: AIEmployee,
    history: ChatMessage[],
    activeTools: ToolDefinition[]
  ) {
      if (!this.apiKey) throw new Error("API Key not found");
      const tools = this.mapTools(activeTools);

      const combinedSystemPrompt = `
      ROLE: ${employee.role}
      NAME: ${employee.name}
      
      INSTRUCTIONS:
      ${employee.systemPrompt.current}

      CONTEXT:
      ${employee.context.current}
    `.trim();

    const contents = [];
    
    // Always reconstruct full history for tool continuation
    for (const msg of history) {
        if (msg.role === 'user') {
          contents.push({ role: 'user', parts: [{ text: msg.text }] });
        } else if (msg.role === 'model' && msg.text) {
          contents.push({ role: 'model', parts: [{ text: msg.text }] });
        } else if (msg.role === 'model' && msg.toolCalls) {
            const parts = msg.toolCalls.map(tc => ({
                functionCall: {
                    name: tc.name,
                    args: tc.args
                }
            }));
            contents.push({ role: 'model', parts });
        } else if (msg.role === 'tool' && msg.toolResponse) {
             contents.push({
                 role: 'tool',
                 parts: [{
                     functionResponse: {
                         name: msg.toolResponse.name,
                         response: this.safeParseToolResult(msg.toolResponse.result)
                     }
                 }]
             });
        }
      }

      try {
        const response = await this.ai.models.generateContent({
            model: employee.model || 'gemini-3-flash-preview',
            contents: contents,
            config: {
                systemInstruction: combinedSystemPrompt,
                tools: tools,
            }
        });

        return response;
    } catch (error) {
        console.error("Gemini API Error:", error);
        throw error;
    }
  }
}

export const geminiService = new GeminiService();
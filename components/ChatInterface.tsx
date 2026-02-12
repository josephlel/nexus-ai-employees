import React, { useState, useRef, useEffect } from 'react';
import { AIEmployee, ChatMessage, ToolDefinition, ToolCall, GroundingSource } from '../types';
import { geminiService } from '../services/geminiService';
import { Send, Bot, User, Cpu, AlertCircle, PlayCircle, Loader2, Globe } from 'lucide-react';

interface Props {
  employee: AIEmployee;
  allTools: ToolDefinition[];
}

export const ChatInterface: React.FC<Props> = ({ employee, allTools }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [toolResultInput, setToolResultInput] = useState<Record<string, string>>({}); // Map tool call ID to input

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Active tools for this employee
  const activeTools = allTools.filter(t => employee.tools.includes(t.id));

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      text: input,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await geminiService.sendMessage(employee, messages, userMsg.text!, activeTools);
      processModelResponse(response);
    } catch (e) {
      console.error(e);
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: 'model',
        text: 'Error connecting to Gemini API. Check your API Key and network.',
        isError: true,
        timestamp: Date.now()
      }]);
      setIsLoading(false);
    }
  };

  const processModelResponse = (response: any) => {
    const candidate = response.candidates?.[0];
    if (!candidate) throw new Error("No candidate returned");

    const parts = candidate.content.parts || [];
    const textPart = parts.find((p: any) => p.text);
    const functionCallParts = parts.filter((p: any) => p.functionCall);

    // Extract grounding metadata if available
    let groundingSources: GroundingSource[] = [];
    if (candidate.groundingMetadata?.groundingChunks) {
      groundingSources = candidate.groundingMetadata.groundingChunks
        .map((chunk: any) => {
          if (chunk.web?.uri && chunk.web?.title) {
            return { uri: chunk.web.uri, title: chunk.web.title };
          }
          return null;
        })
        .filter(Boolean);
    }

    // If text exists, show it.
    if (textPart) {
        setMessages(prev => [...prev, {
            id: crypto.randomUUID(),
            role: 'model',
            text: textPart.text,
            timestamp: Date.now(),
            groundingSources: groundingSources.length > 0 ? groundingSources : undefined
        }]);
    }

    // If tool calls exist, push a "tool call" message
    if (functionCallParts.length > 0) {
        const toolCalls: ToolCall[] = functionCallParts.map((p: any, idx: number) => ({
            id: `call_${Date.now()}_${idx}`,
            name: p.functionCall.name,
            args: p.functionCall.args
        }));

        setMessages(prev => [...prev, {
            id: crypto.randomUUID(),
            role: 'model',
            toolCalls: toolCalls,
            timestamp: Date.now()
        }]);
        
        // Stop loading for manual execution
        setIsLoading(false); 
    } else {
        setIsLoading(false);
    }
  };

  const submitToolResult = async (messageId: string, toolCall: ToolCall, result: string) => {
    setIsLoading(true);
    
    // Create the tool response message
    const responseMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'tool',
        toolResponse: {
            id: toolCall.id,
            name: toolCall.name,
            result: result
        },
        timestamp: Date.now()
    };

    // Update history
    const newHistory = [...messages, responseMsg];
    setMessages(newHistory);
    
    // Send back to model
    try {
        const response = await geminiService.sendToolResponse(employee, newHistory, activeTools);
        processModelResponse(response);
    } catch (e) {
        console.error(e);
        setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 relative">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 bg-white flex justify-between items-center shadow-sm z-10">
        <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-lg">
                {employee.avatar || employee.name[0]}
            </div>
            <div>
                <h3 className="font-bold text-slate-800">{employee.name}</h3>
                <p className="text-xs text-slate-500">{employee.role} • {employee.model}</p>
            </div>
        </div>
        <div className="flex gap-2">
            <span className={`px-2 py-1 rounded text-xs font-medium border ${employee.memoryEnabled ? 'bg-green-50 text-green-700 border-green-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                {employee.memoryEnabled ? 'Memory ON' : 'Memory OFF'}
            </span>
             <button onClick={() => setMessages([])} className="text-xs text-slate-400 hover:text-red-500">Clear Chat</button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
            <div className="text-center mt-20 text-slate-400">
                <Bot size={48} className="mx-auto mb-4 opacity-20" />
                <p>Start a conversation to test {employee.name}'s capabilities.</p>
                <div className="mt-4 flex gap-2 justify-center flex-wrap">
                    {activeTools.map(t => (
                        <span key={t.id} className="text-xs bg-white border border-slate-200 px-2 py-1 rounded-full text-slate-500">
                            🛠️ {t.name}
                        </span>
                    ))}
                </div>
            </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
             
             {/* User Message */}
             {msg.role === 'user' && (
                 <div className="max-w-[80%] bg-primary-600 text-white rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm">
                     {msg.text}
                 </div>
             )}

             {/* Model Text Message */}
             {msg.role === 'model' && msg.text && (
                 <div className="flex gap-3 max-w-[85%] flex-col items-start">
                     <div className="flex gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-100 flex-shrink-0 flex items-center justify-center text-indigo-600 text-xs font-bold">AI</div>
                        <div className={`rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm ${msg.isError ? 'bg-red-50 text-red-800 border border-red-200' : 'bg-white text-slate-800 border border-slate-100'}`}>
                            <div className="prose prose-sm max-w-none text-slate-700 leading-relaxed whitespace-pre-wrap">
                                {msg.text}
                            </div>
                        </div>
                     </div>

                     {/* Grounding Sources */}
                     {msg.groundingSources && msg.groundingSources.length > 0 && (
                         <div className="ml-11 mt-2 flex flex-wrap gap-2">
                             {msg.groundingSources.map((source, idx) => (
                                 <a 
                                    key={idx} 
                                    href={source.uri} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-full text-[10px] text-slate-600 hover:bg-slate-50 hover:text-primary-600 transition-colors shadow-sm"
                                 >
                                     <Globe size={12} />
                                     <span className="truncate max-w-[150px]">{source.title}</span>
                                 </a>
                             ))}
                         </div>
                     )}
                 </div>
             )}

             {/* Model Tool Call */}
             {msg.role === 'model' && msg.toolCalls && (
                 <div className="flex gap-3 max-w-[90%] w-full">
                     <div className="w-8 h-8 rounded-full bg-amber-100 flex-shrink-0 flex items-center justify-center text-amber-600 text-xs font-bold">
                         <Cpu size={16} />
                     </div>
                     <div className="flex-1 space-y-3">
                         {msg.toolCalls.map(call => {
                             // Check if this tool call has been answered already
                             const isAnswered = messages.some(m => m.role === 'tool' && m.toolResponse?.id === call.id);

                             return (
                                <div key={call.id} className="bg-amber-50 border border-amber-200 rounded-lg p-3 shadow-sm">
                                    <div className="flex items-center gap-2 mb-2 text-amber-800 font-semibold text-sm">
                                        <Cpu size={14} /> Request: {call.name}
                                    </div>
                                    <div className="bg-white/50 p-2 rounded text-xs font-mono text-amber-900 mb-3 overflow-x-auto border border-amber-100">
                                        {JSON.stringify(call.args, null, 2)}
                                    </div>
                                    
                                    {!isAnswered ? (
                                        <div className="mt-2">
                                            <label className="block text-xs font-medium text-amber-700 mb-1">Simulate Tool Output (JSON)</label>
                                            <div className="flex gap-2">
                                                <input 
                                                    type="text" 
                                                    className="flex-1 text-sm border border-amber-300 rounded px-2 py-1 focus:outline-none focus:border-amber-500"
                                                    placeholder='{"result": "..."}'
                                                    value={toolResultInput[call.id] || ''}
                                                    onChange={(e) => setToolResultInput(prev => ({ ...prev, [call.id]: e.target.value }))}
                                                />
                                                <button 
                                                    onClick={() => submitToolResult(msg.id, call, toolResultInput[call.id] || '{}')}
                                                    className="bg-amber-600 text-white text-xs px-3 py-1 rounded hover:bg-amber-700 transition-colors flex items-center gap-1"
                                                >
                                                    <PlayCircle size={14} /> Run
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="mt-2 flex items-center gap-2 text-xs text-green-600 font-medium">
                                            <div className="w-4 h-4 rounded-full bg-green-100 flex items-center justify-center">✓</div>
                                            Executed
                                        </div>
                                    )}
                                </div>
                             );
                         })}
                     </div>
                 </div>
             )}

             {/* Tool Response Visualization (Hidden mostly, or shown as debug log) */}
             {msg.role === 'tool' && (
                 <div className="w-full flex justify-center my-2">
                     <div className="text-[10px] text-slate-400 font-mono bg-slate-100 px-2 py-1 rounded-full border border-slate-200">
                         Function Result: {msg.toolResponse?.name}
                     </div>
                 </div>
             )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-slate-200">
        <div className="flex gap-2 relative">
            <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Message your employee..."
                className="flex-1 p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-slate-50"
                disabled={isLoading}
            />
            <button 
                onClick={handleSend} 
                disabled={isLoading || !input.trim()}
                className={`p-3 rounded-lg flex items-center justify-center transition-all ${isLoading || !input.trim() ? 'bg-slate-200 text-slate-400' : 'bg-primary-600 text-white hover:bg-primary-700 shadow-md'}`}
            >
                {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
            </button>
        </div>
        <div className="mt-2 text-center">
            <p className="text-[10px] text-slate-400">Powered by Gemini 3 Flash Preview • AI can make mistakes.</p>
        </div>
      </div>
    </div>
  );
};
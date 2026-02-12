import React, { useState, useEffect } from 'react';
import { AIEmployee, ToolDefinition } from '../types';
import { Storage } from '../utils/storage';
import { VersionedTextarea } from '../components/VersionedTextarea';
import { ArrowLeft, Save, Trash2, Bot, BrainCircuit, Database, Wrench } from 'lucide-react';

interface Props {
  employeeId: string | 'new';
  onBack: () => void;
  onSave: () => void;
}

export const AgentEditor: React.FC<Props> = ({ employeeId, onBack, onSave }) => {
  const [employee, setEmployee] = useState<AIEmployee | null>(null);
  const [availableTools, setAvailableTools] = useState<ToolDefinition[]>([]);
  const [activeTab, setActiveTab] = useState<'persona' | 'knowledge' | 'capabilities'>('persona');

  useEffect(() => {
    setAvailableTools(Storage.getTools());
    
    if (employeeId === 'new') {
      setEmployee({
        id: crypto.randomUUID(),
        name: 'New Agent',
        role: 'Assistant',
        avatar: '',
        systemPrompt: { current: 'You are a helpful AI assistant.', history: [] },
        context: { current: '', history: [] },
        tools: [],
        memoryEnabled: true,
        model: 'gemini-3-flash-preview',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    } else {
      const employees = Storage.getEmployees();
      const found = employees.find(e => e.id === employeeId);
      if (found) setEmployee(found);
    }
  }, [employeeId]);

  if (!employee) return <div>Loading...</div>;

  const handleSave = () => {
    Storage.saveEmployee({ ...employee, updatedAt: Date.now() });
    onSave();
  };

  const toggleTool = (toolId: string) => {
    if (employee.tools.includes(toolId)) {
        setEmployee({ ...employee, tools: employee.tools.filter(t => t !== toolId) });
    } else {
        setEmployee({ ...employee, tools: [...employee.tools, toolId] });
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="flex justify-between items-center p-4 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors">
            <ArrowLeft size={20} />
          </button>
          <h2 className="text-lg font-bold text-slate-800">{employeeId === 'new' ? 'Create New Employee' : `Edit ${employee.name}`}</h2>
        </div>
        <div className="flex gap-2">
            {employeeId !== 'new' && (
                <button onClick={() => { Storage.deleteEmployee(employee.id); onBack(); }} className="p-2 text-red-500 hover:bg-red-50 rounded">
                    <Trash2 size={20} />
                </button>
            )}
            <button onClick={handleSave} className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 flex items-center gap-2 shadow-sm font-medium">
                <Save size={18} /> Save Employee
            </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 px-6">
          <button 
            onClick={() => setActiveTab('persona')}
            className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'persona' ? 'border-primary-500 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            <Bot size={16} /> Persona & Prompt
          </button>
          <button 
            onClick={() => setActiveTab('knowledge')}
            className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'knowledge' ? 'border-primary-500 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            <Database size={16} /> Context & Memory
          </button>
          <button 
            onClick={() => setActiveTab('capabilities')}
            className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'capabilities' ? 'border-primary-500 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            <Wrench size={16} /> Skills & Tools
          </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-8 bg-slate-50/50">
        <div className="max-w-4xl mx-auto space-y-8">
            
            {activeTab === 'persona' && (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1">Name</label>
                            <input 
                                type="text" 
                                value={employee.name} 
                                onChange={(e) => setEmployee({...employee, name: e.target.value})}
                                className="w-full p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1">Role / Title</label>
                            <input 
                                type="text" 
                                value={employee.role} 
                                onChange={(e) => setEmployee({...employee, role: e.target.value})}
                                className="w-full p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary-500"
                            />
                        </div>
                    </div>

                    <VersionedTextarea 
                        label="System Prompt (Instructions)"
                        value={employee.systemPrompt}
                        onChange={(newVal) => setEmployee({...employee, systemPrompt: newVal})}
                        placeholder="You are an expert AI..."
                        height="h-64"
                    />

                     <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Model Configuration</label>
                        <select 
                            value={employee.model}
                            onChange={(e) => setEmployee({...employee, model: e.target.value})}
                            className="w-full p-3 rounded-lg border border-slate-300 bg-white"
                        >
                            <option value="gemini-3-flash-preview">Gemini 3 Flash Preview (Fast & Intelligent)</option>
                            <option value="gemini-2.5-flash-latest">Gemini 2.5 Flash (Previous Gen)</option>
                        </select>
                    </div>
                </div>
            )}

            {activeTab === 'knowledge' && (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <VersionedTextarea 
                        label="Context / Knowledge Base"
                        value={employee.context}
                        onChange={(newVal) => setEmployee({...employee, context: newVal})}
                        placeholder="Add background information, company policies, or specific data this agent should always know..."
                        height="h-64"
                    />

                    <div className="p-4 bg-white rounded-lg border border-slate-200 flex items-center justify-between">
                        <div>
                            <h4 className="font-semibold text-slate-800">Shared Memory</h4>
                            <p className="text-sm text-slate-500">Enable session history. The agent will remember previous messages in the chat.</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" checked={employee.memoryEnabled} onChange={(e) => setEmployee({...employee, memoryEnabled: e.target.checked})} className="sr-only peer" />
                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        </label>
                    </div>
                </div>
            )}

            {activeTab === 'capabilities' && (
                <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                     <div className="mb-4">
                        <h3 className="font-semibold text-slate-800">Enable Tools</h3>
                        <p className="text-sm text-slate-500">Select which tools this agent can use to perform tasks.</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {availableTools.map(tool => (
                            <div 
                                key={tool.id}
                                onClick={() => toggleTool(tool.id)}
                                className={`p-4 rounded-lg border cursor-pointer transition-all flex items-start gap-3 ${employee.tools.includes(tool.id) ? 'bg-primary-50 border-primary-500 ring-1 ring-primary-500' : 'bg-white border-slate-200 hover:border-slate-300'}`}
                            >
                                <div className={`mt-1 w-5 h-5 rounded border flex items-center justify-center ${employee.tools.includes(tool.id) ? 'bg-primary-600 border-primary-600 text-white' : 'border-slate-300 bg-white'}`}>
                                    {employee.tools.includes(tool.id) && <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>}
                                </div>
                                <div>
                                    <div className="font-semibold text-slate-700 flex items-center gap-2">
                                        {tool.name}
                                        {tool.isBuiltIn && <span className="text-[10px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded">Built-in</span>}
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1">{tool.description}</p>
                                </div>
                            </div>
                        ))}
                        {availableTools.length === 0 && (
                            <div className="col-span-2 text-center p-8 bg-slate-100 rounded-lg text-slate-400 border border-dashed border-slate-300">
                                No tools defined. Go to the Tools Manager to create capabilities.
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

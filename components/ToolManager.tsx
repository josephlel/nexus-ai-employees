import React, { useState, useEffect } from 'react';
import { ToolDefinition } from '../types';
import { Storage } from '../utils/storage';
import { Trash2, Plus, Code, Save, Info } from 'lucide-react';

export const ToolManager: React.FC = () => {
  const [tools, setTools] = useState<ToolDefinition[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form state
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [params, setParams] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTools(Storage.getTools());
  }, []);

  const handleEdit = (tool: ToolDefinition) => {
    if (tool.isBuiltIn) return;
    setEditingId(tool.id);
    setName(tool.name);
    setDesc(tool.description);
    setParams(tool.parameters);
    setError(null);
  };

  const handleNew = () => {
    setEditingId('new');
    setName('');
    setDesc('');
    setParams('{\n  "type": "OBJECT",\n  "properties": {\n    "argName": {\n      "type": "STRING",\n      "description": "..."\n    }\n  },\n  "required": ["argName"]\n}');
    setError(null);
  };

  const handleSave = () => {
    // Validate JSON
    try {
      JSON.parse(params);
    } catch (e) {
      setError('Invalid JSON parameters');
      return;
    }

    if (!name || !desc) {
      setError('Name and Description are required');
      return;
    }

    const newTool: ToolDefinition = {
      id: editingId === 'new' ? crypto.randomUUID() : editingId!,
      name,
      description: desc,
      parameters: params,
      isBuiltIn: false,
    };

    Storage.saveTool(newTool);
    setTools(Storage.getTools());
    setEditingId(null);
  };

  const handleDelete = (id: string) => {
      if(confirm('Are you sure you want to delete this tool?')) {
        Storage.deleteTool(id);
        setTools(Storage.getTools());
        if (editingId === id) setEditingId(null);
      }
  };

  return (
    <div className="flex h-full gap-6">
      {/* Tool List */}
      <div className="w-1/3 border-r border-slate-200 pr-6 overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-slate-800">Tools Library</h2>
          <button onClick={handleNew} className="p-2 bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors">
            <Plus size={20} />
          </button>
        </div>
        
        <div className="space-y-3">
          {tools.map(tool => (
            <div 
              key={tool.id} 
              onClick={() => handleEdit(tool)}
              className={`p-4 rounded-lg border cursor-pointer transition-all ${editingId === tool.id ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500' : 'border-slate-200 bg-white hover:border-slate-300'}`}
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-700">{tool.name}</span>
                    {tool.isBuiltIn && <span className="bg-slate-100 text-slate-500 text-[10px] px-1.5 py-0.5 rounded font-medium">BUILT-IN</span>}
                </div>
                {!tool.isBuiltIn && (
                    <button onClick={(e) => { e.stopPropagation(); handleDelete(tool.id); }} className="text-slate-400 hover:text-red-500">
                    <Trash2 size={16} />
                    </button>
                )}
              </div>
              <p className="text-sm text-slate-500 mt-1 line-clamp-2">{tool.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 flex flex-col h-full">
        {editingId ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col h-full overflow-hidden">
             <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
                <h3 className="text-lg font-bold text-slate-800">{editingId === 'new' ? 'Create New Tool' : 'Edit Tool'}</h3>
                <div className="flex gap-2">
                    <button onClick={() => setEditingId(null)} className="px-4 py-2 text-slate-600 hover:bg-slate-50 rounded">Cancel</button>
                    <button onClick={handleSave} className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 flex items-center gap-2">
                        <Save size={18} /> Save Tool
                    </button>
                </div>
             </div>
             
             <div className="space-y-4 overflow-y-auto pr-2 pb-2">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Tool Name (Function Name)</label>
                    <input 
                        type="text" 
                        value={name} 
                        onChange={(e) => setName(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-primary-500"
                        placeholder="e.g., getStockPrice"
                    />
                    <p className="text-xs text-slate-400 mt-1">Must be unique and alphanumeric (a-z, 0-9, _).</p>
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                    <textarea 
                        value={desc} 
                        onChange={(e) => setDesc(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-primary-500 h-20"
                        placeholder="Describe what this tool does so the AI knows when to use it."
                    />
                </div>

                <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-2">
                        Parameters (JSON Schema)
                        <a href="https://json-schema.org/learn/getting-started-step-by-step" target="_blank" className="text-primary-500 hover:underline">
                            <Info size={14} />
                        </a>
                    </label>
                    <div className="relative h-64 md:h-80">
                         <textarea 
                            value={params} 
                            onChange={(e) => setParams(e.target.value)}
                            className="w-full h-full p-4 bg-slate-900 text-green-400 font-mono text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                        <div className="absolute top-2 right-2 text-slate-500 pointer-events-none">
                            <Code size={16} />
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="bg-red-50 text-red-600 p-3 rounded text-sm border border-red-200">
                        {error}
                    </div>
                )}
             </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 bg-slate-50/50 rounded-xl border-2 border-dashed border-slate-200">
            <Code size={48} className="mb-4 text-slate-300" />
            <p className="text-lg font-medium">Select a tool to edit or create a new one</p>
          </div>
        )}
      </div>
    </div>
  );
};

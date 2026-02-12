import React, { useState } from 'react';
import { Layout, Users, Wrench, Settings, Menu, X, Plus, PlayCircle } from 'lucide-react';
import { View, AIEmployee } from './types';
import { Storage } from './utils/storage';
import { AgentEditor } from './views/AgentEditor';
import { ToolManager } from './components/ToolManager';
import { ChatInterface } from './components/ChatInterface';

const App = () => {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [isSidebarOpen, setSidebarOpen] = useState(true);

  // Derived state to get the agent for chat
  const employees = Storage.getEmployees();
  const selectedAgent = selectedAgentId ? employees.find(e => e.id === selectedAgentId) : null;
  const tools = Storage.getTools();

  const handleCreateAgent = () => {
    setSelectedAgentId('new');
    setCurrentView('editor');
  };

  const handleEditAgent = (id: string) => {
    setSelectedAgentId(id);
    setCurrentView('editor');
  };

  const handleTestAgent = (id: string) => {
    setSelectedAgentId(id);
    setCurrentView('dashboard'); // We show chat in dashboard view if agent selected
  };

  const renderContent = () => {
    if (currentView === 'editor' && selectedAgentId) {
      return (
        <AgentEditor 
          employeeId={selectedAgentId} 
          onBack={() => { setSelectedAgentId(null); setCurrentView('dashboard'); }}
          onSave={() => { setSelectedAgentId(null); setCurrentView('dashboard'); }}
        />
      );
    }

    if (currentView === 'tools') {
      return <ToolManager />;
    }

    if (currentView === 'dashboard') {
        if (selectedAgentId && selectedAgent) {
            // Test Mode (Chat)
            return (
                <div className="flex h-full gap-4">
                    <div className="w-1/3 min-w-[300px] hidden lg:block overflow-y-auto pr-2">
                         <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-4">
                            <h3 className="font-bold text-slate-800 mb-2">Configuration</h3>
                            <div className="space-y-3 text-sm">
                                <div>
                                    <span className="text-slate-500 block text-xs">System Prompt (Current)</span>
                                    <div className="bg-slate-50 p-2 rounded text-slate-700 line-clamp-6 font-mono text-xs border border-slate-100">
                                        {selectedAgent.systemPrompt.current}
                                    </div>
                                </div>
                                <div>
                                    <span className="text-slate-500 block text-xs">Active Tools</span>
                                    <div className="flex flex-wrap gap-1 mt-1">
                                        {selectedAgent.tools.map(tid => {
                                            const t = tools.find(tool => tool.id === tid);
                                            return t ? (
                                                <span key={tid} className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded text-xs border border-indigo-100">{t.name}</span>
                                            ) : null;
                                        })}
                                        {selectedAgent.tools.length === 0 && <span className="text-slate-400 italic">None</span>}
                                    </div>
                                </div>
                            </div>
                            <button onClick={() => setCurrentView('editor')} className="mt-4 w-full py-2 border border-slate-200 rounded text-slate-600 hover:bg-slate-50 text-sm font-medium">
                                Edit Configuration
                            </button>
                         </div>
                    </div>
                    <div className="flex-1 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <ChatInterface employee={selectedAgent} allTools={tools} />
                    </div>
                </div>
            );
        }

        // Dashboard List
        return (
            <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">Your Workforce</h1>
                        <p className="text-slate-500">Manage and monitor your AI employees.</p>
                    </div>
                    <button onClick={handleCreateAgent} className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 shadow-sm flex items-center gap-2 font-medium transition-transform active:scale-95">
                        <Plus size={20} /> Create Employee
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {employees.map(emp => (
                        <div key={emp.id} className="bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow p-6 flex flex-col">
                            <div className="flex justify-between items-start mb-4">
                                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-100 to-primary-100 flex items-center justify-center text-primary-700 font-bold text-xl">
                                    {emp.name[0]}
                                </div>
                                <div className={`w-3 h-3 rounded-full ${emp.memoryEnabled ? 'bg-green-500 ring-4 ring-green-100' : 'bg-slate-300'}`} title="Memory Status" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-800 mb-1">{emp.name}</h3>
                            <p className="text-sm text-slate-500 mb-4 font-medium">{emp.role}</p>
                            
                            <div className="flex gap-2 mb-6">
                                <span className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded">v{emp.systemPrompt.history.length + 1}</span>
                                <span className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded">{emp.tools.length} Tools</span>
                            </div>

                            <div className="mt-auto flex gap-2 pt-4 border-t border-slate-100">
                                <button onClick={() => handleTestAgent(emp.id)} className="flex-1 bg-primary-50 text-primary-700 py-2 rounded-lg text-sm font-medium hover:bg-primary-100 transition-colors flex items-center justify-center gap-2">
                                    <PlayCircle size={16} /> Test Chat
                                </button>
                                <button onClick={() => handleEditAgent(emp.id)} className="px-3 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors">
                                    <Settings size={18} />
                                </button>
                            </div>
                        </div>
                    ))}
                    {employees.length === 0 && (
                        <div className="col-span-full py-20 text-center bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                            <div className="inline-block p-4 rounded-full bg-slate-100 text-slate-400 mb-4">
                                <Users size={48} />
                            </div>
                            <h3 className="text-lg font-medium text-slate-700">No employees yet</h3>
                            <p className="text-slate-500 mb-6">Get started by creating your first AI agent.</p>
                            <button onClick={handleCreateAgent} className="text-primary-600 font-medium hover:underline">Create Employee &rarr;</button>
                        </div>
                    )}
                </div>
            </div>
        );
    }
    
    return null;
  };

  return (
    <div className="flex h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className={`${isSidebarOpen ? 'w-64' : 'w-20'} bg-slate-900 text-slate-300 transition-all duration-300 flex flex-col shrink-0 z-20`}>
        <div className="p-6 flex items-center justify-between">
            <div className={`font-bold text-white text-xl flex items-center gap-2 ${!isSidebarOpen && 'justify-center w-full'}`}>
                <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center text-white shrink-0">N</div>
                {isSidebarOpen && <span>Nexus AI</span>}
            </div>
        </div>

        <nav className="flex-1 px-3 space-y-2 mt-4">
            <button 
                onClick={() => { setCurrentView('dashboard'); setSelectedAgentId(null); }}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-colors ${currentView === 'dashboard' ? 'bg-primary-600 text-white' : 'hover:bg-slate-800'}`}
                title="Dashboard"
            >
                <Layout size={20} />
                {isSidebarOpen && <span className="font-medium">Dashboard</span>}
            </button>
            <button 
                onClick={() => setCurrentView('tools')}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-colors ${currentView === 'tools' ? 'bg-primary-600 text-white' : 'hover:bg-slate-800'}`}
                title="Tools & Skills"
            >
                <Wrench size={20} />
                {isSidebarOpen && <span className="font-medium">Tools & Skills</span>}
            </button>
        </nav>

        <div className="p-4 border-t border-slate-800">
             <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="w-full flex items-center justify-center p-2 text-slate-500 hover:text-white transition-colors">
                <Menu size={20} />
             </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
          <div className="flex-1 overflow-auto p-6 md:p-8">
            {renderContent()}
          </div>
      </main>
    </div>
  );
};

export default App;

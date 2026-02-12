import React, { useState } from 'react';
import { VersionedContent } from '../types';
import { History, RotateCcw, Save } from 'lucide-react';

interface Props {
  label: string;
  value: VersionedContent;
  onChange: (newValue: VersionedContent) => void;
  placeholder?: string;
  height?: string;
}

export const VersionedTextarea: React.FC<Props> = ({ label, value, onChange, placeholder, height = 'h-48' }) => {
  const [showHistory, setShowHistory] = useState(false);
  const [draft, setDraft] = useState(value.current);

  const handleSave = () => {
    if (draft === value.current) return;
    
    const newRecord = {
      version: value.history.length + 1,
      content: value.current, // Save OLD content to history
      timestamp: Date.now(),
    };

    onChange({
      current: draft,
      history: [newRecord, ...value.history], // Newest history first
    });
  };

  const handleRestore = (content: string) => {
    setDraft(content);
    setShowHistory(false);
  };

  return (
    <div className="flex flex-col gap-2 relative">
      <div className="flex justify-between items-center">
        <label className="text-sm font-semibold text-slate-700">{label}</label>
        <div className="flex gap-2">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className={`p-1.5 rounded hover:bg-slate-200 transition-colors ${showHistory ? 'bg-slate-200 text-primary-600' : 'text-slate-500'}`}
            title="Version History"
          >
            <History size={16} />
          </button>
        </div>
      </div>

      <div className="relative">
        <textarea
          className={`w-full ${height} p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white resize-none font-mono text-sm`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          onBlur={handleSave} // Auto-save version on blur if changed
        />
        
        {draft !== value.current && (
           <div className="absolute bottom-2 right-2">
               <span className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded border border-amber-200">Unsaved changes</span>
           </div>
        )}
      </div>

      {showHistory && (
        <div className="absolute top-8 right-0 z-20 w-80 bg-white rounded-lg shadow-xl border border-slate-200 max-h-80 overflow-y-auto">
            <div className="p-3 border-b border-slate-100 bg-slate-50 sticky top-0">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Version History</h4>
            </div>
            {value.history.length === 0 ? (
                <div className="p-4 text-center text-slate-400 text-sm">No history yet</div>
            ) : (
                <ul className="divide-y divide-slate-100">
                    {value.history.map((rec) => (
                        <li key={rec.version} className="p-3 hover:bg-slate-50 transition-colors group">
                            <div className="flex justify-between items-start mb-1">
                                <span className="text-xs font-medium text-slate-700">v{rec.version}</span>
                                <span className="text-[10px] text-slate-400">{new Date(rec.timestamp).toLocaleString()}</span>
                            </div>
                            <p className="text-xs text-slate-500 line-clamp-2 mb-2 font-mono bg-slate-100 p-1 rounded">{rec.content.substring(0, 100)}...</p>
                            <button 
                                onClick={() => handleRestore(rec.content)}
                                className="text-xs flex items-center gap-1 text-primary-600 hover:text-primary-700 font-medium"
                            >
                                <RotateCcw size={12} /> Restore this version
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
      )}
    </div>
  );
};

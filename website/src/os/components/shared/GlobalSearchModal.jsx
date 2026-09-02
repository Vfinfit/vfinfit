import React, { useState, useEffect } from 'react';
import { useOS } from '../../context/OSContext';
import { Search, X, User, FileText, CheckSquare, Megaphone, FolderGit2, AlertCircle, ArrowRight } from 'lucide-react';

export default function GlobalSearchModal() {
  const { isSearchOpen, setIsSearchOpen, searchEverything, setSelectedClientFor360, setSelectedTaskForEdit, setIsTaskModalOpen } = useOS();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);

  useEffect(() => {
    if (query.trim().length >= 2) {
      setResults(searchEverything(query));
    } else {
      setResults([]);
    }
  }, [query, searchEverything]);

  if (!isSearchOpen) return null;

  const handleSelect = (item) => {
    setIsSearchOpen(false);
    if (item.type === 'Customer') {
      setSelectedClientFor360(item.data);
    } else if (item.type === 'Task') {
      setSelectedTaskForEdit(item.data);
      setIsTaskModalOpen(true);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'Customer': return <User className="w-4 h-4 text-blue-600" />;
      case 'Application': return <FileText className="w-4 h-4 text-emerald-600" />;
      case 'Task': return <CheckSquare className="w-4 h-4 text-purple-600" />;
      case 'Campaign': return <Megaphone className="w-4 h-4 text-amber-600" />;
      case 'Project': return <FolderGit2 className="w-4 h-4 text-indigo-600" />;
      case 'Bug': return <AlertCircle className="w-4 h-4 text-rose-600" />;
      default: return <Search className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Search Header */}
        <div className="relative flex items-center px-4 border-b border-slate-100">
          <Search className="w-5 h-5 text-slate-400 mr-3" />
          <input
            type="text"
            placeholder="Search clients, applications, tasks, campaigns, bugs, projects... (e.g. 'Rahul', 'VF-APP', 'ITR')"
            className="w-full py-4 text-slate-800 placeholder-slate-400 bg-transparent text-base focus:outline-none"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          {query && (
            <button onClick={() => setQuery('')} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg mr-2">
              <X className="w-4 h-4" />
            </button>
          )}
          <button onClick={() => setIsSearchOpen(false)} className="px-2 py-1 text-xs font-semibold text-slate-500 bg-slate-100 rounded-md border border-slate-200">
            ESC
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-2">
          {query.trim().length < 2 ? (
            <div className="py-12 text-center text-slate-400 text-sm">
              Type at least 2 characters to search the entire VFinFit Company Operating System across all authorized objects.
            </div>
          ) : results.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">
              No matching records found for "{query}".
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((item) => (
                <div
                  key={`${item.type}_${item.id}`}
                  onClick={() => handleSelect(item)}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-100 cursor-pointer transition-all group"
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="p-2 bg-slate-100 rounded-lg group-hover:bg-white group-hover:shadow-sm transition-all">
                      {getIcon(item.type)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-semibold text-slate-900 truncate">{item.title}</span>
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-slate-100 text-slate-600 uppercase tracking-wider">
                          {item.type}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate">{item.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0 ml-4">
                    {item.badge && (
                      <span className="px-2 py-0.5 text-xs font-semibold rounded-md bg-blue-50 text-blue-700 border border-blue-100">
                        {item.badge}
                      </span>
                    )}
                    <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 transition-colors" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Search index is strictly permission-gated to your active role.</span>
          <span className="font-mono">Press <strong>ESC</strong> to close</span>
        </div>
      </div>
    </div>
  );
}

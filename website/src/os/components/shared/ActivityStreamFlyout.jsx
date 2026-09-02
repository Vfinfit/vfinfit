import React from 'react';
import { useOS } from '../../context/OSContext';
import { Activity, X, Clock, CheckCircle2, FileText, DollarSign, Megaphone, User, CheckSquare } from 'lucide-react';

export default function ActivityStreamFlyout() {
  const { isActivityOpen, setIsActivityOpen, activityLogs } = useOS();

  if (!isActivityOpen) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'PAYMENT': return <DollarSign className="w-3.5 h-3.5 text-emerald-600" />;
      case 'APPLICATION': return <FileText className="w-3.5 h-3.5 text-blue-600" />;
      case 'TASK': return <CheckSquare className="w-3.5 h-3.5 text-purple-600" />;
      case 'APPROVAL': return <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />;
      case 'CUSTOMER': return <User className="w-3.5 h-3.5 text-indigo-600" />;
      case 'CAMPAIGN': return <Megaphone className="w-3.5 h-3.5 text-rose-600" />;
      default: return <Activity className="w-3.5 h-3.5 text-slate-500" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md bg-white shadow-2xl border-l border-slate-200 flex flex-col h-full animate-slideLeft">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Company Activity Stream</h3>
              <p className="text-xs text-slate-500">Live chronological cross-department events</p>
            </div>
          </div>
          <button onClick={() => setIsActivityOpen(false)} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Timeline Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
            {activityLogs.map((item) => (
              <div key={item.id} className="relative group">
                {/* Dot */}
                <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-white border-2 border-blue-500 flex items-center justify-center shadow-sm">
                  {getIcon(item.entityType)}
                </div>
                <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl hover:bg-white hover:border-slate-200 hover:shadow-sm transition-all">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-900">{item.actor}</span>
                    <span className="text-slate-400 font-mono flex items-center">
                      <Clock className="w-3 h-3 mr-1" /> {item.timestamp}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{item.action}</p>
                  {item.entityId && (
                    <div className="mt-2 flex items-center space-x-2">
                      <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-slate-200/70 text-slate-700">
                        {item.entityType}: {item.entityId}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 text-xs text-slate-500 text-center">
          Connected directly to the VFinFit Event Bus • Instant synchronization
        </div>
      </div>
    </div>
  );
}

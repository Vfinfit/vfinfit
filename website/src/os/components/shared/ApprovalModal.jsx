import React, { useState } from 'react';
import { useOS } from '../../context/OSContext';
import { X, CheckCircle2, XCircle, AlertCircle, HelpCircle, DollarSign, User } from 'lucide-react';

export default function ApprovalModal({ approval, onClose }) {
  const { dispatchEvent, activeRole } = useOS();
  const [decisionNote, setDecisionNote] = useState('');

  if (!approval) return null;

  const handleDecision = (decision) => {
    dispatchEvent('approval.decided', {
      approvalId: approval.id,
      decision,
      decisionNote,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-amber-100 text-amber-600 rounded-lg">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Executive Approval Request</h3>
              <span className="text-xs font-mono text-slate-500">#{approval.id} • {approval.approvalType}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-slate-900">{approval.title}</h4>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
              {approval.reason}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-500 block mb-1">Requested By</span>
              <span className="font-semibold text-slate-800 flex items-center">
                <User className="w-3.5 h-3.5 mr-1 text-slate-400" /> {approval.requestedBy}
              </span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-500 block mb-1">Financial Impact</span>
              <span className="font-bold text-slate-900">
                {approval.amount > 0 ? `₹${approval.amount.toLocaleString()}` : 'Non-Financial (Release)'}
              </span>
            </div>
          </div>

          {/* Decision Note Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Decision Note / Remarks
            </label>
            <input
              type="text"
              placeholder="e.g. Approved. Verified Q3 ROI targets."
              value={decisionNote}
              onChange={(e) => setDecisionNote(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <button
            onClick={() => handleDecision('CHANGES_REQUESTED')}
            className="flex items-center space-x-1 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-xl transition-all"
          >
            <HelpCircle className="w-4 h-4 text-slate-400" />
            <span>Request Changes</span>
          </button>

          <div className="flex space-x-2">
            <button
              onClick={() => handleDecision('REJECTED')}
              className="flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-all"
            >
              <XCircle className="w-4 h-4" />
              <span>Reject</span>
            </button>
            <button
              onClick={() => handleDecision('APPROVED')}
              className="flex items-center space-x-1.5 px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md shadow-emerald-600/20 transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Approve Request</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

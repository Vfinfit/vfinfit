import React, { useState, useEffect } from 'react';
import { useOS } from '../../context/OSContext';
import { X, CheckSquare, Calendar, User, Building, AlertTriangle, Link2, Send } from 'lucide-react';

export default function UniversalTaskModal() {
  const {
    isTaskModalOpen,
    setIsTaskModalOpen,
    selectedTaskForEdit,
    setSelectedTaskForEdit,
    createTask,
    dispatchEvent,
    users,
    customers,
    applications,
    marketingCampaigns,
    projects,
  } = useOS();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [department, setDepartment] = useState('OPS');
  const [priority, setPriority] = useState('HIGH');
  const [dueDate, setDueDate] = useState('');
  const [relatedEntityType, setRelatedEntityType] = useState('NONE');
  const [relatedEntityId, setRelatedEntityId] = useState('');
  const [newComment, setNewComment] = useState('');

  useEffect(() => {
    if (selectedTaskForEdit) {
      setTitle(selectedTaskForEdit.title || '');
      setDescription(selectedTaskForEdit.description || '');
      setAssignedTo(selectedTaskForEdit.assignedTo || '');
      setDepartment(selectedTaskForEdit.department || 'OPS');
      setPriority(selectedTaskForEdit.priority || 'MEDIUM');
      setDueDate(selectedTaskForEdit.dueDate || '');
      setRelatedEntityType(selectedTaskForEdit.relatedEntityType || 'NONE');
      setRelatedEntityId(selectedTaskForEdit.relatedEntityId || '');
    } else {
      setTitle('');
      setDescription('');
      setAssignedTo(users[3]?.name || 'CA Amit Verma');
      setDepartment('OPS');
      setPriority('HIGH');
      const d = new Date();
      d.setDate(d.getDate() + 2);
      setDueDate(d.toISOString().slice(0, 10));
      setRelatedEntityType('NONE');
      setRelatedEntityId('');
    }
  }, [selectedTaskForEdit, users]);

  if (!isTaskModalOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (selectedTaskForEdit) {
      // Edit existing task
      dispatchEvent('task.status_changed', {
        taskId: selectedTaskForEdit.id,
        newStatus: selectedTaskForEdit.status,
        comment: newComment,
      });
    } else {
      // Create new task
      createTask({
        title,
        description,
        assignedTo,
        department,
        priority,
        dueDate,
        relatedEntityType,
        relatedEntityId,
      });
    }

    setIsTaskModalOpen(false);
    setSelectedTaskForEdit(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {selectedTaskForEdit ? `Task Details — #${selectedTaskForEdit.id}` : 'Create Universal Task'}
              </h3>
              <p className="text-xs text-slate-500">Cross-department assignment with automated notifications</p>
            </div>
          </div>
          <button
            onClick={() => {
              setIsTaskModalOpen(false);
              setSelectedTaskForEdit(null);
            }}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Task Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Follow up on 2B ITC mismatch for client Priya Mukherjee"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Description & Context
            </label>
            <textarea
              rows={3}
              placeholder="Provide context, required evidence attachments, or expected deliverables..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
            />
          </div>

          {/* Assignee & Department */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                <User className="w-3.5 h-3.5 inline mr-1 text-slate-400" /> Assign To
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.name}>
                    {u.name} ({u.designation})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                <Building className="w-3.5 h-3.5 inline mr-1 text-slate-400" /> Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="OPS">Tax Operations & CA</option>
                <option value="MKTG">Growth & Marketing</option>
                <option value="TECH">Engineering & Tech</option>
                <option value="KIOSK_NETWORK">Kiosk Operations</option>
                <option value="EXEC">Executive</option>
              </select>
            </div>
          </div>

          {/* Priority & Due Date */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                <AlertTriangle className="w-3.5 h-3.5 inline mr-1 text-slate-400" /> Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
              >
                <option value="LOW">🟢 Low</option>
                <option value="MEDIUM">🟡 Medium</option>
                <option value="HIGH">🟠 High</option>
                <option value="CRITICAL">🔴 Critical (Immediate Escalation)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                <Calendar className="w-3.5 h-3.5 inline mr-1 text-slate-400" /> Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Related Business Object Linkage */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              <Link2 className="w-3.5 h-3.5 inline mr-1 text-slate-400" /> Attach Related Business Object
            </label>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={relatedEntityType}
                onChange={(e) => {
                  setRelatedEntityType(e.target.value);
                  setRelatedEntityId('');
                }}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
              >
                <option value="NONE">No Linked Entity</option>
                <option value="APPLICATION">Service Application</option>
                <option value="CLIENT">Customer / Client</option>
                <option value="CAMPAIGN">Marketing Campaign</option>
                <option value="PROJECT">Tech Project</option>
              </select>

              {relatedEntityType === 'APPLICATION' && (
                <select
                  value={relatedEntityId}
                  onChange={(e) => setRelatedEntityId(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                >
                  <option value="">Select Application...</option>
                  {applications.map((app) => (
                    <option key={app.id} value={app.id}>
                      {app.id} ({app.customerName})
                    </option>
                  ))}
                </select>
              )}

              {relatedEntityType === 'CLIENT' && (
                <select
                  value={relatedEntityId}
                  onChange={(e) => setRelatedEntityId(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                >
                  <option value="">Select Client...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.phone})
                    </option>
                  ))}
                </select>
              )}

              {relatedEntityType === 'CAMPAIGN' && (
                <select
                  value={relatedEntityId}
                  onChange={(e) => setRelatedEntityId(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                >
                  <option value="">Select Campaign...</option>
                  {marketingCampaigns.map((cmp) => (
                    <option key={cmp.id} value={cmp.id}>
                      {cmp.name}
                    </option>
                  ))}
                </select>
              )}

              {relatedEntityType === 'PROJECT' && (
                <select
                  value={relatedEntityId}
                  onChange={(e) => setRelatedEntityId(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                >
                  <option value="">Select Project...</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Comments if editing */}
          {selectedTaskForEdit && (
            <div className="pt-2 border-t border-slate-100">
              <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">Activity & Comments ({selectedTaskForEdit.comments?.length || 0})</h4>
              <div className="space-y-2 mb-3 max-h-32 overflow-y-auto">
                {(selectedTaskForEdit.comments || []).map((cm) => (
                  <div key={cm.id} className="p-2.5 bg-slate-50 rounded-lg text-xs">
                    <div className="flex justify-between text-slate-500 font-semibold mb-1">
                      <span>{cm.author}</span>
                      <span>{cm.timestamp ? new Date(cm.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Today'}</span>
                    </div>
                    <p className="text-slate-800">{cm.text}</p>
                  </div>
                ))}
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  placeholder="Add a comment or evidence note..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newComment.trim()) return;
                    selectedTaskForEdit.comments = [
                      ...(selectedTaskForEdit.comments || []),
                      { id: `cm_${Date.now()}`, author: 'You', text: newComment, timestamp: new Date().toISOString() },
                    ];
                    setNewComment('');
                  }}
                  className="px-3 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Footer Submit */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={() => {
                setIsTaskModalOpen(false);
                setSelectedTaskForEdit(null);
              }}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-500/20"
            >
              {selectedTaskForEdit ? 'Save Changes' : 'Assign Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

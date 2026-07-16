import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FolderGit2, Plus, Trash2, ArrowRight, X, Loader } from 'lucide-react';
import api from '@/services/api';

export default function EmailGroupListPage() {
  const [addOpen, setAddOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const queryClient = useQueryClient();

  // Query groups list
  const { data: groups = [], isLoading } = useQuery({
    queryKey: ['email-groups'],
    queryFn: async () => {
      const res = await api.get('/email/groups');
      return res.data.data;
    }
  });

  // Create group
  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/email/groups', {
        name: newGroupName,
        description: newGroupDesc
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-groups'] });
      setNewGroupName('');
      setNewGroupDesc('');
      setAddOpen(false);
      setErrorMsg('');
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'Failed to create group');
    }
  });

  // Delete group
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/email/groups/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-groups'] });
    }
  });

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this group? All relationships will be removed, but recipients will remain in the database.')) {
      deleteMutation.mutate(id);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName) return;
    createMutation.mutate();
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-100">Recipient Groups</h1>
          <p className="text-sm text-slate-400 mt-1">Organize your contacts into target audience lists.</p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors self-start sm:self-auto"
        >
          <Plus className="h-5 w-5" />
          Create Group
        </button>
      </div>

      {/* Add Group Modal Dialog */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
              <h3 className="text-lg font-bold text-slate-200">Create Recipient Group</h3>
              <button 
                onClick={() => { setAddOpen(false); setErrorMsg(''); }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="rounded bg-red-500/10 border border-red-500/20 p-3 text-xs text-red-400 mb-4">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Group Name *</label>
                <input
                  type="text"
                  required
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                  placeholder="e.g. VIP Customers"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Description</label>
                <textarea
                  rows={3}
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                  placeholder="Briefly describe who belongs in this group list..."
                />
              </div>

              <button
                type="submit"
                disabled={createMutation.isPending}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors mt-6"
              >
                {createMutation.isPending && <Loader className="h-4 w-4 animate-spin" />}
                Create Group
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Grid of Groups */}
      {isLoading ? (
        <div className="flex h-[45vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
        </div>
      ) : groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 p-16 text-center">
          <FolderGit2 className="h-12 w-12 text-slate-700 mb-4 animate-bounce" />
          <h3 className="text-lg font-semibold text-slate-300">No recipient groups</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm">
            Create recipient groups to categorize contact emails and send targeted campaigns.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {groups.map((group: any) => (
            <div 
              key={group.id}
              className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/40 p-6 hover:border-slate-700 transition-all duration-200 shadow-lg"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600/10 border border-indigo-500/20 text-indigo-400">
                    <FolderGit2 className="h-5 w-5" />
                  </span>
                  <button
                    onClick={() => handleDelete(group.id)}
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                    title="Delete Group"
                  >
                    <Trash2 className="h-4.5 w-4.5" />
                  </button>
                </div>
                <h3 className="font-semibold text-slate-200 truncate">{group.name}</h3>
                {group.description && (
                  <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">{group.description}</p>
                )}
              </div>

              <div className="border-t border-slate-850 mt-6 pt-4 flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-400">
                  {group.recipient_count ?? 0} Recipients
                </span>
                <Link
                  to={`/groups/${group.id}`}
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-indigo-300 transition-colors"
                >
                  Manage Group
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

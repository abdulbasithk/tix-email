import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Users, 
  Upload, 
  Trash2, 
  Search, 
  Plus, 
  X,
  Filter,
  CheckCircle2,
  XCircle,
  AlertCircle
} from 'lucide-react';
import api from '@/services/api';

export default function EmailRecipientListPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  
  const [addOpen, setAddOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const queryClient = useQueryClient();

  // Query recipients
  const { data, isLoading } = useQuery({
    queryKey: ['email-recipients', page, search, status],
    queryFn: async () => {
      const res = await api.get('/email/recipients', {
        params: { page, limit, search, status }
      });
      return res.data;
    }
  });

  const recipients = data?.data || [];
  const pagination = data?.pagination || { total: 0, totalPages: 1 };

  // Manual create recipient
  const addMutation = useMutation({
    mutationFn: async () => {
      await api.post('/email/recipients', {
        email: newEmail,
        name: newName,
        phone: newPhone,
        company: newCompany
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-recipients'] });
      setNewEmail('');
      setNewName('');
      setNewPhone('');
      setNewCompany('');
      setAddOpen(false);
      setErrorMsg('');
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'Failed to add recipient');
    }
  });

  // Delete recipient
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/email/recipients/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-recipients'] });
    }
  });

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this recipient?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail) return;
    addMutation.mutate();
  };

  const getStatusBadge = (recStatus: string) => {
    switch (recStatus) {
      case 'active':
        return <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-2 py-1 text-xs font-semibold text-emerald-400 border border-emerald-500/10"><CheckCircle2 className="h-3 w-3" /> Active</span>;
      case 'unsubscribed':
        return <span className="inline-flex items-center gap-1 rounded bg-amber-500/10 px-2 py-1 text-xs font-semibold text-amber-400 border border-amber-500/10"><AlertCircle className="h-3 w-3" /> Unsubscribed</span>;
      case 'bounced':
        return <span className="inline-flex items-center gap-1 rounded bg-rose-500/10 px-2 py-1 text-xs font-semibold text-rose-400 border border-rose-500/10"><XCircle className="h-3 w-3" /> Bounced</span>;
      default:
        return <span className="inline-flex items-center gap-1 rounded bg-slate-500/10 px-2 py-1 text-xs font-semibold text-slate-400 border border-slate-500/10">Invalid</span>;
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-100">Recipients</h1>
          <p className="text-sm text-slate-400 mt-1">Manage global email lists and upload contact records.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/recipients/import"
            className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
          >
            <Upload className="h-5 w-5" />
            Import Excel
          </Link>
          <button
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            <Plus className="h-5 w-5" />
            Add Recipient
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full rounded-lg border border-slate-800 bg-slate-900/60 py-2 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            placeholder="Search email, name, company..."
          />
        </div>

        <div className="flex items-center gap-3">
          <Filter className="h-5 w-5 text-slate-500" />
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="rounded-lg border border-slate-800 bg-slate-900 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="unsubscribed">Unsubscribed</option>
            <option value="bounced">Bounced</option>
            <option value="invalid">Invalid</option>
          </select>
        </div>
      </div>

      {/* Manual Recipient Modal Dialog */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
              <h3 className="text-lg font-bold text-slate-200">Add New Recipient</h3>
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

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Email Address *</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                  placeholder="e.g. name@company.com"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Full Name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                  placeholder="e.g. Abdul"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Phone</label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                    placeholder="+62..."
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Company</label>
                  <input
                    type="text"
                    value={newCompany}
                    onChange={(e) => setNewCompany(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                    placeholder="e.g. SOD Corp"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={addMutation.isPending}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors mt-6"
              >
                {addMutation.isPending && <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>}
                Add Recipient
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Data Table */}
      {isLoading ? (
        <div className="flex h-[40vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
        </div>
      ) : recipients.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 p-16 text-center">
          <Users className="h-12 w-12 text-slate-700 mb-4 animate-bounce" />
          <h3 className="text-lg font-semibold text-slate-300">No recipients found</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm">
            Import an Excel file or create a recipient record manually to start building your audience.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/20">
            <table className="w-full border-collapse text-left text-sm text-slate-300">
              <thead className="bg-slate-900/60 border-b border-slate-850 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Phone</th>
                  <th className="px-6 py-4">Company</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {recipients.map((rec: any) => (
                  <tr key={rec.id} className="hover:bg-slate-900/30 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-200">{rec.email}</td>
                    <td className="px-6 py-4">{rec.name || '-'}</td>
                    <td className="px-6 py-4">{rec.phone || '-'}</td>
                    <td className="px-6 py-4">{rec.company || '-'}</td>
                    <td className="px-6 py-4">{getStatusBadge(rec.status)}</td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleDelete(rec.id)}
                        className="rounded p-2 text-slate-500 hover:bg-slate-800 hover:text-red-400 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-4.5 w-4.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-800 pt-6">
              <span className="text-xs text-slate-500">
                Page {page} of {pagination.totalPages} ({pagination.total} total recipients)
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                  className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-50 transition-colors"
                >
                  Previous
                </button>
                <button
                  disabled={page === pagination.totalPages}
                  onClick={() => setPage(page + 1)}
                  className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-50 transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

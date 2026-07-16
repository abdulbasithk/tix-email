import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  ArrowLeft, 
  FolderGit2, 
  Trash2, 
  Plus, 
  Search, 
  X, 
  Check, 
  Loader,
  UserPlus,
  Download
} from 'lucide-react';
import api from '@/services/api';

export default function EmailGroupDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Sync globalSearch to debouncedSearch with 400ms debounce timeout
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(globalSearch);
    }, 400);

    return () => {
      clearTimeout(handler);
    };
  }, [globalSearch]);

  // 1. Get group details & members
  const { data: groupRes, isLoading: groupLoading } = useQuery({
    queryKey: ['email-group', id],
    queryFn: async () => {
      const res = await api.get(`/email/groups/${id}`);
      return res.data.data;
    }
  });

  const group = groupRes || { name: '', description: '', members: [] };

  // Export Group Contacts to CSV (Frontend Exporter)
  const exportToCSV = () => {
    if (!group.members || group.members.length === 0) return;
    
    // Extract unique custom field keys
    const customFieldKeys = new Set<string>();
    group.members.forEach((m: any) => {
      if (m.custom_fields) {
        Object.keys(m.custom_fields).forEach(k => customFieldKeys.add(k));
      }
    });
    const customKeysArray = Array.from(customFieldKeys);
    
    // Combine standard fields and custom keys
    const headers = ['email', 'name', 'phone', 'company', 'status', ...customKeysArray];
    const csvRows = [headers.join(',')];
    
    group.members.forEach((m: any) => {
      const rowValues = headers.map(header => {
        let val = '';
        if (['email', 'name', 'phone', 'company', 'status'].includes(header)) {
          val = m[header] || '';
        } else {
          val = m.custom_fields?.[header] || '';
        }
        // Escape values containing commas or quotes
        const escaped = String(val).replace(/"/g, '""');
        return `"${escaped}"`;
      });
      csvRows.push(rowValues.join(','));
    });
    
    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    const filename = `${group.name.replace(/\s+/g, '_')}_contacts.csv`;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 2. Query global recipients for the "Add member" search dropdown
  const { data: globalRecData, isLoading: globalLoading } = useQuery({
    queryKey: ['global-recipients', debouncedSearch],
    queryFn: async () => {
      const res = await api.get('/email/recipients', {
        params: { limit: 50, search: debouncedSearch, status: 'active' }
      });
      return res.data.data;
    },
    enabled: addOpen
  });

  const globalRecipients = globalRecData || [];

  // Add members mutation
  const addMembersMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/email/groups/${id}/recipients`, {
        recipientIds: selectedIds
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-group', id] });
      queryClient.invalidateQueries({ queryKey: ['email-groups'] });
      setSelectedIds([]);
      setAddOpen(false);
    }
  });

  // Remove members mutation
  const removeMembersMutation = useMutation({
    mutationFn: async (recipientId: number) => {
      await api.delete(`/email/groups/${id}/recipients`, {
        data: { recipientIds: [recipientId] }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-group', id] });
      queryClient.invalidateQueries({ queryKey: ['email-groups'] });
    }
  });

  const handleAddSelect = (recId: number) => {
    if (selectedIds.includes(recId)) {
      setSelectedIds(selectedIds.filter(id => id !== recId));
    } else {
      setSelectedIds([...selectedIds, recId]);
    }
  };

  const handleRemove = (recipientId: number) => {
    if (confirm('Remove this contact from the group? The contact will not be deleted from the database.')) {
      removeMembersMutation.mutate(recipientId);
    }
  };

  // Filter members list by search keyword
  const filteredMembers = group.members?.filter((m: any) =>
    m.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (m.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (m.company || '').toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  // Exclude contacts that are already group members from the add list preview
  const unassignedGlobalRecipients = globalRecipients.filter(
    (gr: any) => !group.members?.some((m: any) => m.id === gr.id)
  );

  if (groupLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/groups')}
            className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-100">{group.name}</h1>
            {group.description && <p className="text-sm text-slate-400 mt-1">{group.description}</p>}
          </div>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          {group.members && group.members.length > 0 && (
            <button
              onClick={exportToCSV}
              className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
            >
              <Download className="h-4.5 w-4.5 text-slate-400" />
              Export CSV
            </button>
          )}
          <button
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            <Plus className="h-5 w-5" />
            Add Contacts
          </button>
        </div>
      </div>

      {/* Group Members Filter */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full rounded-lg border border-slate-800 bg-slate-900/60 py-2 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          placeholder="Search members in this group..."
        />
      </div>

      {/* Members Table */}
      {filteredMembers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 p-16 text-center">
          <FolderGit2 className="h-12 w-12 text-slate-700 mb-4 animate-bounce" />
          <h3 className="text-lg font-semibold text-slate-300">No members in group</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm">
            Click 'Add Contacts' above to assign contacts from your recipient list to this group.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/20">
          <table className="w-full border-collapse text-left text-sm text-slate-300">
            <thead className="bg-slate-900/60 border-b border-slate-850 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Company</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredMembers.map((rec: any) => (
                <tr key={rec.id} className="hover:bg-slate-900/30 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-200">{rec.email}</td>
                  <td className="px-6 py-4">{rec.name || '-'}</td>
                  <td className="px-6 py-4">{rec.company || '-'}</td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleRemove(rec.id)}
                      className="rounded p-2 text-slate-500 hover:bg-slate-800 hover:text-red-400 transition-colors"
                      title="Remove from group"
                    >
                      <Trash2 className="h-4.5 w-4.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Members Modal Dropdown Search */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl flex flex-col h-[75vh] animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-indigo-400" /> Add Contacts to Group
              </h3>
              <button 
                onClick={() => { setAddOpen(false); setSelectedIds([]); }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Global Contacts Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                placeholder="Search global contact database..."
              />
            </div>

            {/* List of unassigned contacts */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-2 border border-slate-800/60 rounded-lg p-3 bg-slate-950/40">
              {globalLoading || globalSearch !== debouncedSearch ? (
                <div className="flex py-12 justify-center"><Loader className="h-6 w-6 animate-spin text-indigo-500" /></div>
              ) : unassignedGlobalRecipients.length === 0 ? (
                <p className="text-center text-xs text-slate-500 py-12">No unassigned active contacts found matching search.</p>
              ) : (
                unassignedGlobalRecipients.map((rec: any) => {
                  const isChecked = selectedIds.includes(rec.id);
                  return (
                    <div
                      key={rec.id}
                      onClick={() => handleAddSelect(rec.id)}
                      className={`flex items-center justify-between border rounded-lg p-3 cursor-pointer transition-colors ${
                        isChecked 
                          ? 'border-indigo-500/40 bg-indigo-600/10' 
                          : 'border-slate-850 bg-slate-900/25 hover:bg-slate-900/60'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-semibold text-slate-200">{rec.email}</p>
                        {rec.name && <p className="text-[10px] text-slate-500 mt-0.5">{rec.name} {rec.company ? `(${rec.company})` : ''}</p>}
                      </div>
                      <div className={`flex h-5.5 w-5.5 items-center justify-center rounded-md border transition-colors ${
                        isChecked ? 'bg-indigo-600 border-indigo-500 text-white' : 'border-slate-700'
                      }`}>
                        {isChecked && <Check className="h-3.5 w-3.5" />}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Actions Footer */}
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800 mt-4">
              <button
                onClick={() => { setAddOpen(false); setSelectedIds([]); }}
                className="rounded-lg border border-slate-800 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => addMembersMutation.mutate()}
                disabled={selectedIds.length === 0 || addMembersMutation.isPending}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors flex items-center gap-2"
              >
                {addMembersMutation.isPending && <Loader className="h-4.5 w-4.5 animate-spin" />}
                Add Selected ({selectedIds.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

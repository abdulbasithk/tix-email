import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  FileText, 
  Plus, 
  Trash2, 
  Copy, 
  Eye, 
  Edit3, 
  Search,
  X
} from 'lucide-react';
import api from '@/services/api';

export default function EmailTemplateListPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPreview, setSelectedPreview] = useState<{ name: string; html: string } | null>(null);
  
  const queryClient = useQueryClient();

  // Get templates
  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['email-templates'],
    queryFn: async () => {
      const res = await api.get('/email/templates');
      return res.data.data;
    }
  });

  // Delete template
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/email/templates/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-templates'] });
      // Call Sonner or simple alerts
    }
  });

  // Duplicate template
  const duplicateMutation = useMutation({
    mutationFn: async (template: any) => {
      const uniqueName = `${template.name} (Copy ${Date.now().toString().slice(-4)})`;
      await api.post('/email/templates', {
        name: uniqueName,
        subject: template.subject,
        htmlContent: template.html_content,
        description: template.description
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-templates'] });
    }
  });

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this template?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleDuplicate = (template: any) => {
    duplicateMutation.mutate(template);
  };

  const filteredTemplates = templates.filter((t: any) => 
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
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
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-100">Templates</h1>
          <p className="text-sm text-slate-400 mt-1">Create and manage your campaign email layout designs.</p>
        </div>
        <Link
          to="/templates/create"
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors self-start sm:self-auto"
        >
          <Plus className="h-5 w-5" />
          Create Template
        </Link>
      </div>

      {/* Search & Actions Bar */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full rounded-lg border border-slate-800 bg-slate-900/60 py-2 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          placeholder="Search templates by name or subject..."
        />
      </div>

      {filteredTemplates.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 p-16 text-center">
          <FileText className="h-12 w-12 text-slate-700 mb-4 animate-bounce" />
          <h3 className="text-lg font-semibold text-slate-300">No templates found</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm">
            Create an email template or change your search filter parameters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredTemplates.map((template: any) => (
            <div 
              key={template.id}
              className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/40 p-6 hover:border-slate-700 transition-all duration-200 shadow-lg"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600/10 border border-indigo-500/20 text-indigo-400">
                    <FileText className="h-5 w-5" />
                  </span>
                  <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleDuplicate(template)}
                      className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-indigo-400 transition-colors"
                      title="Duplicate"
                    >
                      <Copy className="h-4.5 w-4.5" />
                    </button>
                    <Link
                      to={`/templates/${template.id}`}
                      className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors"
                      title="Edit"
                    >
                      <Edit3 className="h-4.5 w-4.5" />
                    </Link>
                    <button
                      onClick={() => handleDelete(template.id)}
                      className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-red-400 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="h-4.5 w-4.5" />
                    </button>
                  </div>
                </div>
                <h3 className="font-semibold text-slate-200 truncate">{template.name}</h3>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                  <span className="font-semibold text-slate-300">Subject:</span> {template.subject}
                </p>
                {template.description && (
                  <p className="text-xs text-slate-500 mt-2 italic truncate">{template.description}</p>
                )}
              </div>

              <div className="border-t border-slate-800/80 mt-6 pt-4 flex items-center justify-between">
                <span className="text-[10px] text-slate-500">
                  Last updated: {new Date(template.updated_at).toLocaleDateString()}
                </span>
                <button
                  onClick={() => setSelectedPreview({ name: template.name, html: template.html_content })}
                  className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  <Eye className="h-4 w-4" />
                  Preview
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preview Dialog Modal */}
      {selectedPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-4xl rounded-2xl border border-slate-800 bg-slate-900 flex flex-col h-[85vh] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
              <h3 className="font-bold text-slate-200">{selectedPreview.name} - HTML Preview</h3>
              <button 
                onClick={() => setSelectedPreview(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 bg-white p-4">
              <iframe
                title="Email Template Preview"
                srcDoc={selectedPreview.html}
                className="h-full w-full border-none bg-white rounded"
                sandbox="allow-same-origin"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

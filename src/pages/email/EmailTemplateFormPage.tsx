import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as zod from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, Eye, EyeOff, Loader, HelpCircle } from 'lucide-react';
import api from '@/services/api';
import EmailTemplateAttachments, { Attachment } from '@/components/EmailTemplateAttachments';

const templateSchema = zod.object({
  name: zod.string().min(1, 'Name is required'),
  subject: zod.string().min(1, 'Subject is required'),
  description: zod.string().optional(),
  htmlContent: zod.string().min(1, 'HTML Content is required'),
});

type TemplateFields = zod.infer<typeof templateSchema>;

const STANDARD_VARIABLES = [
  { name: 'name', label: 'Full Name ({{name}})' },
  { name: 'email', label: 'Email Address ({{email}})' },
  { name: 'phone', label: 'Phone Number ({{phone}})' },
  { name: 'company', label: 'Company ({{company}})' },
];

export default function EmailTemplateFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = !!id;

  const [previewMode, setPreviewMode] = useState(true);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [removeAttachmentIds, setRemoveAttachmentIds] = useState<number[]>([]);

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<TemplateFields>({
    resolver: zodResolver(templateSchema),
    defaultValues: {
      name: '',
      subject: '',
      description: '',
      htmlContent: '<!DOCTYPE html>\n<html>\n<head>\n  <meta charset="UTF-8">\n</head>\n<body style="font-family: Arial, sans-serif; padding: 20px;">\n  <h2>Hello {{name}}!</h2>\n  <p>Welcome to our platform. We are glad to contact you at {{email}}.</p>\n</body>\n</html>'
    }
  });

  const htmlContentVal = watch('htmlContent');

  // Load existing template if editing
  const { isLoading: loadingTemplate } = useQuery({
    queryKey: ['email-template', id],
    queryFn: async () => {
      const res = await api.get(`/email/templates/${id}`);
      const t = res.data.data;
      setValue('name', t.name);
      setValue('subject', t.subject);
      setValue('description', t.description || '');
      setValue('htmlContent', t.html_body);
      setAttachments(t.attachments || []);
      return t;
    },
    enabled: isEdit
  });

  // Save template mutation
  const saveMutation = useMutation({
    mutationFn: async (data: TemplateFields) => {
      const formData = new FormData();
      formData.append('name', data.name);
      formData.append('subject', data.subject);
      formData.append('html_body', data.htmlContent);
      formData.append('variables', JSON.stringify([]));

      // Add new attachments
      pendingFiles.forEach((file) => {
        formData.append('attachments', file);
      });

      // Add attachments to remove
      if (removeAttachmentIds.length > 0) {
        formData.append('removeAttachmentIds', JSON.stringify(removeAttachmentIds));
      }

      if (isEdit) {
        await api.put(`/email/templates/${id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        await api.post('/email/templates', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-templates'] });
      setSuccessMsg('Template saved successfully!');
      setTimeout(() => navigate('/templates'), 1500);
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'Failed to save template');
    }
  });

  const onSubmit = (data: TemplateFields) => {
    setErrorMsg('');
    setSuccessMsg('');
    saveMutation.mutate(data);
  };

  const insertVariable = (variable: string) => {
    const textarea = document.getElementById('htmlContent') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentText = htmlContentVal;
    
    const inserted = `{{${variable}}}`;
    const newText = currentText.substring(0, start) + inserted + currentText.substring(end);
    
    setValue('htmlContent', newText);
    
    // Reset cursor focus
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + inserted.length, start + inserted.length);
    }, 50);
  };

  const handleFilesSelected = (files: File[]) => {
    setPendingFiles(prev => [...prev, ...files]);
    setAttachments(prev => [
      ...prev,
      ...files.map((file, idx) => ({
        id: -(Date.now() + idx),
        original_filename: file.name,
        mime_type: file.type,
        file_size: file.size,
        created_at: new Date().toISOString()
      }))
    ]);
  };

  const handleAttachmentRemove = (attachmentId: number) => {
    if (attachmentId < 0) {
      // New file not yet saved
      setPendingFiles(prev => {
        const index = attachments.findIndex(a => a.id === attachmentId);
        if (index >= 0) {
          return prev.filter((_, idx) => idx !== index);
        }
        return prev;
      });
    } else {
      // Existing saved attachment
      setRemoveAttachmentIds(prev => [...prev, attachmentId]);
    }
    
    setAttachments(prev => prev.filter(a => a.id !== attachmentId));
  };

  const handleDownloadAttachment = (attachmentId: number) => {
    if (attachmentId > 0 && id) {
      const link = document.createElement('a');
      link.href = `/api/v1/email-templates/${id}/attachments/${attachmentId}`;
      link.download = '';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (isEdit && loadingTemplate) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/templates')}
            className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-100">{isEdit ? 'Edit Template' : 'New Template'}</h1>
            <p className="text-xs text-slate-400">Design dynamic layouts using placeholder tags.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPreviewMode(!previewMode)}
            className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
          >
            {previewMode ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
            {previewMode ? 'Hide Preview' : 'Show Preview'}
          </button>
          <button
            onClick={handleSubmit(onSubmit)}
            disabled={saveMutation.isPending}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {saveMutation.isPending ? <Loader className="h-4.5 w-4.5 animate-spin" /> : <Save className="h-4.5 w-4.5" />}
            Save Template
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-4 text-xs text-emerald-400">
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-4 text-xs text-red-400">
          {errorMsg}
        </div>
      )}

      {/* Editor & Preview Workspace */}
      <div className={`grid grid-cols-1 ${previewMode ? 'lg:grid-cols-2' : ''} gap-8`}>
        {/* Editor Panel */}
        <div className="space-y-6 rounded-xl border border-slate-800 bg-slate-900/40 p-6 shadow-xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Template Name</label>
              <input
                {...register('name')}
                type="text"
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                placeholder="e.g. Welcome Broadcast"
              />
              {errors.name && <p className="text-[10px] text-red-400 mt-1">{errors.name.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Email Subject</label>
              <input
                {...register('subject')}
                type="text"
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                placeholder="e.g. Welcome {{name}} to our platform!"
              />
              {errors.subject && <p className="text-[10px] text-red-400 mt-1">{errors.subject.message}</p>}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Description (Optional)</label>
            <input
              {...register('description')}
              type="text"
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
              placeholder="Short internal description about this template"
            />
          </div>

          {/* Attachments Section */}
          <div className="rounded-lg border border-slate-700 bg-slate-950/40 p-4 space-y-3">
            <h3 className="text-xs font-semibold text-slate-300">Email Attachments (Max 100KB each)</h3>
            <EmailTemplateAttachments
              attachments={attachments}
              onFilesSelected={handleFilesSelected}
              onAttachmentRemove={handleAttachmentRemove}
              onDownload={handleDownloadAttachment}
              templateId={id}
            />
          </div>

          {/* Variables Injection Helper */}
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center gap-2 mb-3 text-xs font-semibold text-slate-300">
              <HelpCircle className="h-4.5 w-4.5 text-indigo-400" />
              <span>Insert Dynamic Recipient Variables</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {STANDARD_VARIABLES.map((v) => (
                <button
                  key={v.name}
                  type="button"
                  onClick={() => insertVariable(v.name)}
                  className="rounded bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-700 hover:text-indigo-400 transition-colors"
                >
                  {v.name}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 mt-3">
              Click any button above to insert the placeholder tags directly into your editor cursor position.
            </p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">HTML Source Code</label>
            <textarea
              {...register('htmlContent')}
              id="htmlContent"
              rows={16}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-slate-300 focus:border-indigo-500 focus:outline-none"
              placeholder="Write raw HTML email body template..."
            />
            {errors.htmlContent && <p className="text-[10px] text-red-400 mt-1">{errors.htmlContent.message}</p>}
          </div>
        </div>

        {/* Live Preview Panel */}
        {previewMode && (
          <div className="flex flex-col h-full rounded-xl border border-slate-800 bg-slate-900/40 p-6 shadow-xl">
            <h3 className="text-sm font-semibold text-slate-300 mb-4">Real-time Layout Preview</h3>
            <div className="flex-1 min-h-[450px] bg-white rounded-lg border border-slate-800 p-2">
              <iframe
                title="Template visual rendering preview"
                srcDoc={htmlContentVal}
                className="h-full w-full border-none bg-white rounded"
                sandbox="allow-same-origin"
              />
            </div>
            <div className="mt-4 rounded-lg bg-indigo-600/5 border border-indigo-500/10 p-3 text-[10px] text-slate-400 leading-relaxed">
              <strong>Preview Info:</strong> Placed placeholders like <code>{"{{name}}"}</code> will be dynamically replaced when scheduling campaign sends to actual audience members.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
    
    // Reset cursor focus
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + inserted.length, start + inserted.length);
    }, 50);
  };

  if (isEdit && loadingTemplate) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/templates')}
            className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-100">{isEdit ? 'Edit Template' : 'New Template'}</h1>
            <p className="text-xs text-slate-400">Design dynamic layouts using placeholder tags.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPreviewMode(!previewMode)}
            className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
          >
            {previewMode ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
            {previewMode ? 'Hide Preview' : 'Show Preview'}
          </button>
          <button
            onClick={handleSubmit(onSubmit)}
            disabled={saveMutation.isPending}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {saveMutation.isPending ? <Loader className="h-4.5 w-4.5 animate-spin" /> : <Save className="h-4.5 w-4.5" />}
            Save Template
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-4 text-xs text-emerald-400">
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-4 text-xs text-red-400">
          {errorMsg}
        </div>
      )}

      {/* Editor & Preview Workspace */}
      <div className={`grid grid-cols-1 ${previewMode ? 'lg:grid-cols-2' : ''} gap-8`}>
        {/* Editor Panel */}
        <div className="space-y-6 rounded-xl border border-slate-800 bg-slate-900/40 p-6 shadow-xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Template Name</label>
              <input
                {...register('name')}
                type="text"
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                placeholder="e.g. Welcome Broadcast"
              />
              {errors.name && <p className="text-[10px] text-red-400 mt-1">{errors.name.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Email Subject</label>
              <input
                {...register('subject')}
                type="text"
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                placeholder="e.g. Welcome {{name}} to our platform!"
              />
              {errors.subject && <p className="text-[10px] text-red-400 mt-1">{errors.subject.message}</p>}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Description (Optional)</label>
            <input
              {...register('description')}
              type="text"
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
              placeholder="Short internal description about this template"
            />
          </div>

          {/* Variables Injection Helper */}
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center gap-2 mb-3 text-xs font-semibold text-slate-300">
              <HelpCircle className="h-4.5 w-4.5 text-indigo-400" />
              <span>Insert Dynamic Recipient Variables</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {STANDARD_VARIABLES.map((v) => (
                <button
                  key={v.name}
                  type="button"
                  onClick={() => insertVariable(v.name)}
                  className="rounded bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-700 hover:text-indigo-400 transition-colors"
                >
                  {v.name}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 mt-3">
              Click any button above to insert the placeholder tags directly into your editor cursor position.
            </p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">HTML Source Code</label>
            <textarea
              {...register('htmlContent')}
              id="htmlContent"
              rows={16}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-slate-300 focus:border-indigo-500 focus:outline-none"
              placeholder="Write raw HTML email body template..."
            />
            {errors.htmlContent && <p className="text-[10px] text-red-400 mt-1">{errors.htmlContent.message}</p>}
          </div>
        </div>

        {/* Live Preview Panel */}
        {previewMode && (
          <div className="flex flex-col h-full rounded-xl border border-slate-800 bg-slate-900/40 p-6 shadow-xl">
            <h3 className="text-sm font-semibold text-slate-300 mb-4">Real-time Layout Preview</h3>
            <div className="flex-1 min-h-[450px] bg-white rounded-lg border border-slate-800 p-2">
              <iframe
                title="Template visual rendering preview"
                srcDoc={htmlContentVal}
                className="h-full w-full border-none bg-white rounded"
                sandbox="allow-same-origin"
              />
            </div>
            <div className="mt-4 rounded-lg bg-indigo-600/5 border border-indigo-500/10 p-3 text-[10px] text-slate-400 leading-relaxed">
              <strong>Preview Info:</strong> Placed placeholders like <code>{"{{name}}"}</code> will be dynamically replaced when scheduling campaign sends to actual audience members.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

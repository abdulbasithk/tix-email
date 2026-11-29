import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as zod from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, Eye, EyeOff, Loader, HelpCircle } from 'lucide-react';
import api from '@/services/api';
import { buildTemplatePayload, validateAttachment } from './templateAttachment';
import type { AttachmentChange } from './templateAttachment';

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
  const [attachmentChange, setAttachmentChange] = useState<AttachmentChange>({ kind: 'keep' });
  const [attachmentError, setAttachmentError] = useState('');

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
  const { data: template, isLoading: loadingTemplate, isError: templateLoadError, refetch } = useQuery({
    queryKey: ['email-template', id],
    queryFn: async () => {
      const res = await api.get(`/email/templates/${id}`);
      const t = res.data.data;
      setValue('name', t.name);
      setValue('subject', t.subject);
      setValue('description', t.description || '');
      setValue('htmlContent', t.html_content);
      return t;
    },
    enabled: isEdit
  });

  // Save template mutation
  const saveMutation = useMutation({
    mutationFn: async (data: TemplateFields) => {
      const payload = buildTemplatePayload(data, attachmentChange);
      if (isEdit) {
        await api.put(`/email/templates/${id}`, payload);
      } else {
        await api.post('/email/templates', payload);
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
    if (attachmentError) return;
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

  if (isEdit && loadingTemplate) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  if (isEdit && templateLoadError) {
    return (
      <div role="alert" className="space-y-3 text-sm text-red-400">
        <p>Failed to load the template. Changes cannot be saved.</p>
        <button type="button" onClick={() => refetch()} className="underline">Try again</button>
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
            disabled={saveMutation.isPending || !!attachmentError}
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

          <div className="space-y-2">
            <label htmlFor="attachment" className="text-xs font-semibold text-slate-300">Attachment (optional)</label>
            <p className="text-xs text-slate-400">One file, up to 100 KiB. It will be included in campaign and test emails.</p>
            <input
              id="attachment"
              type="file"
              disabled={saveMutation.isPending}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (!file) return;
                const error = validateAttachment(file);
                setAttachmentError(error || '');
                if (!error) setAttachmentChange({ kind: 'replace', file });
              }}
              className="block w-full text-xs text-slate-300 file:mr-3 file:rounded file:border-0 file:bg-slate-800 file:px-3 file:py-2 file:text-slate-200"
            />
            {attachmentError && (
              <div role="alert" className="text-xs text-red-400">
                {attachmentError}{' '}
                <button type="button" onClick={() => setAttachmentError('')} className="underline">Dismiss</button>
              </div>
            )}
            {attachmentChange.kind === 'replace' ? (
              <div className="flex items-center gap-3 text-xs text-slate-300">
                <span>New: {attachmentChange.file.name} ({attachmentChange.file.size} bytes)</span>
                <button type="button" disabled={saveMutation.isPending} onClick={() => { setAttachmentChange({ kind: 'keep' }); setAttachmentError(''); }} className="text-indigo-400 underline">Discard</button>
              </div>
            ) : template?.attachment && attachmentChange.kind === 'keep' ? (
              <div className="flex items-center gap-3 text-xs text-slate-300">
                <span>Current: {template.attachment.filename} ({template.attachment.size} bytes)</span>
                <button type="button" disabled={saveMutation.isPending} onClick={() => { setAttachmentChange({ kind: 'remove' }); setAttachmentError(''); }} className="text-red-400 underline">Remove</button>
              </div>
            ) : attachmentChange.kind === 'remove' ? (
              <div className="flex items-center gap-3 text-xs text-slate-300">
                <span>Attachment will be removed when saved.</span>
                <button type="button" disabled={saveMutation.isPending} onClick={() => setAttachmentChange({ kind: 'keep' })} className="text-indigo-400 underline">Undo</button>
              </div>
            ) : null}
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

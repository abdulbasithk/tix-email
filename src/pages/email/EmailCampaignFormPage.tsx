import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as zod from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, Loader } from 'lucide-react';
import api from '@/services/api';

const campaignSchema = zod.object({
  name: zod.string().min(1, 'Campaign Name is required'),
  subject: zod.string().min(1, 'Email Subject is required'),
  templateId: zod.coerce.number().min(1, 'Please select a template'),
  senderEmail: zod.string().email('Invalid email address').or(zod.literal('')),
  senderName: zod.string().optional(),
  replyTo: zod.string().email('Invalid email address').or(zod.literal('')),
  scheduledAt: zod.string().optional()
});

type CampaignFields = zod.infer<typeof campaignSchema>;

export default function EmailCampaignFormPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedGroups, setSelectedGroups] = useState<number[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  const { register, handleSubmit, formState: { errors } } = useForm<CampaignFields>({
    resolver: zodResolver(campaignSchema)
  });

  // Query templates list
  const { data: templates = [] } = useQuery({
    queryKey: ['email-templates'],
    queryFn: async () => {
      const res = await api.get('/email/templates');
      return res.data.data;
    }
  });

  // Query groups list
  const { data: groups = [] } = useQuery({
    queryKey: ['email-groups'],
    queryFn: async () => {
      const res = await api.get('/email/groups');
      return res.data.data;
    }
  });

  // Create campaign draft
  const createMutation = useMutation({
    mutationFn: async (data: CampaignFields) => {
      if (selectedGroups.length === 0) {
        throw new Error('Please select at least one recipient group');
      }
      await api.post('/email/campaigns', {
        ...data,
        groupIds: selectedGroups,
        senderEmail: data.senderEmail || null,
        senderName: data.senderName || null,
        replyTo: data.replyTo || null,
        scheduledAt: data.scheduledAt || null
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-campaigns'] });
      navigate('/campaigns');
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || err.message || 'Failed to create campaign');
    }
  });

  const onSubmit = (data: CampaignFields) => {
    setErrorMsg('');
    createMutation.mutate(data);
  };

  const handleGroupToggle = (groupId: number) => {
    if (selectedGroups.includes(groupId)) {
      setSelectedGroups(selectedGroups.filter(id => id !== groupId));
    } else {
      setSelectedGroups([...selectedGroups, groupId]);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button 
          onClick={() => navigate('/campaigns')}
          className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Create Campaign</h1>
          <p className="text-xs text-slate-400">Configure email layout and select target recipients groups.</p>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-4 text-xs text-red-400">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 rounded-xl border border-slate-800 bg-slate-900/40 p-8 shadow-xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Campaign Name *</label>
            <input
              {...register('name')}
              type="text"
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
              placeholder="e.g. July Newsletter Promo"
            />
            {errors.name && <p className="text-[10px] text-red-400 mt-1">{errors.name.message}</p>}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Email Subject *</label>
            <input
              {...register('subject')}
              type="text"
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
              placeholder="e.g. Special discounts just for {{name}}!"
            />
            {errors.subject && <p className="text-[10px] text-red-400 mt-1">{errors.subject.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Template *</label>
            <select
              {...register('templateId')}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">-- Select HTML Template --</option>
              {templates.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            {errors.templateId && <p className="text-[10px] text-red-400 mt-1">{errors.templateId.message}</p>}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Scheduled Date (Optional)</label>
            <input
              {...register('scheduledAt')}
              type="datetime-local"
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-400 focus:border-indigo-500 focus:outline-none"
            />
            <p className="text-[10px] text-slate-500 mt-1">Leave blank to launch campaign immediately.</p>
          </div>
        </div>

        <div className="space-y-3 pt-4 border-t border-slate-800">
          <h4 className="text-sm font-semibold text-slate-200">Sender Details (Optional overrides)</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Custom Sender Email</label>
              <input
                {...register('senderEmail')}
                type="text"
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                placeholder="e.g. promo@sodtix.com"
              />
              {errors.senderEmail && <p className="text-[10px] text-red-400 mt-1">{errors.senderEmail.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Custom Sender Name</label>
              <input
                {...register('senderName')}
                type="text"
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                placeholder="e.g. SODTix Promo Team"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Custom Reply-To Email</label>
              <input
                {...register('replyTo')}
                type="text"
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                placeholder="e.g. support@sodtix.com"
              />
              {errors.replyTo && <p className="text-[10px] text-red-400 mt-1">{errors.replyTo.message}</p>}
            </div>
          </div>
        </div>

        {/* Group target selections */}
        <div className="space-y-3 pt-4 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-200">Target Recipient Groups *</h4>
            <span className="text-xs font-semibold text-indigo-400">{selectedGroups.length} Selected</span>
          </div>
          {groups.length === 0 ? (
            <p className="text-xs text-slate-500 italic">No recipient groups configured in the system. Create a group first.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-48 overflow-y-auto pr-2">
              {groups.map((group: any) => {
                const isSelected = selectedGroups.includes(group.id);
                return (
                  <div
                    key={group.id}
                    onClick={() => handleGroupToggle(group.id)}
                    className={`flex items-center justify-between border rounded-lg p-3.5 cursor-pointer transition-colors ${
                      isSelected 
                        ? 'border-indigo-500/40 bg-indigo-600/10' 
                        : 'border-slate-850 bg-slate-950/20 hover:bg-slate-900/40'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-200 truncate">{group.name}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">{group.recipient_count ?? 0} recipients</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      readOnly
                      className="h-4.5 w-4.5 rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-0 cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={createMutation.isPending}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors mt-6"
        >
          {createMutation.isPending ? <Loader className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
          Save Campaign Draft
        </button>
      </form>
    </div>
  );
}

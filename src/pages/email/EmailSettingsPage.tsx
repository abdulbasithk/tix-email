import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as zod from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Settings, Save, Loader, HelpCircle, ShieldAlert } from 'lucide-react';
import api from '@/services/api';

const configSchema = zod.object({
  emailsPerSecond: zod.coerce.number().min(1, 'Must send at least 1 email per second').max(1000, 'Max 1000 emails per second'),
  batchSize: zod.coerce.number().min(1, 'Batch size must be at least 1').max(10000, 'Max batch size is 10,000'),
  retryCount: zod.coerce.number().min(0, 'Retry count cannot be negative').max(10, 'Max 10 retries'),
  retryDelay: zod.coerce.number().min(1, 'Retry delay must be at least 1 second').max(3600, 'Max 1 hour delay'),
  concurrency: zod.coerce.number().min(1, 'Concurrency must be at least 1').max(50, 'Max concurrency is 50'),
});

type ConfigFields = zod.infer<typeof configSchema>;

export default function EmailSettingsPage() {
  const queryClient = useQueryClient();
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<ConfigFields>({
    resolver: zodResolver(configSchema)
  });

  // Get current configuration settings
  const { isLoading } = useQuery({
    queryKey: ['email-config'],
    queryFn: async () => {
      const res = await api.get('/email/config');
      const data = res.data.data;
      setValue('emailsPerSecond', data.emails_per_second);
      setValue('batchSize', data.batch_size);
      setValue('retryCount', data.retry_count);
      setValue('retryDelay', data.retry_delay);
      setValue('concurrency', data.concurrency);
      return data;
    }
  });

  // Save/Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: ConfigFields) => {
      await api.put('/email/config', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-config'] });
      setSuccessMsg('Configuration limits updated successfully! The queue rate limiter has adjusted settings dynamically.');
      setErrorMsg('');
      setTimeout(() => setSuccessMsg(''), 4000);
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'Failed to update configurations');
    }
  });

  const onSubmit = (data: ConfigFields) => {
    setSuccessMsg('');
    setErrorMsg('');
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-100">Settings</h1>
        <p className="text-sm text-slate-400 mt-1">Configure rate limiters and processing speeds for email dispatches.</p>
      </div>

      {successMsg && (
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-4 text-xs text-emerald-400">
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-4 text-xs text-red-400 flex items-center gap-3">
          <ShieldAlert className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 rounded-xl border border-slate-800 bg-slate-900/40 p-8 shadow-xl">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3 mb-6">
          <Settings className="h-5 w-5 text-indigo-400" />
          <h3 className="text-md font-semibold text-slate-200">Bull Queue Rate Limiter</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Sending Rate Limit (Emails / Second) *</label>
            <input
              {...register('emailsPerSecond')}
              type="number"
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
              placeholder="e.g. 10"
            />
            {errors.emailsPerSecond && <p className="text-[10px] text-red-400 mt-1">{errors.emailsPerSecond.message}</p>}
            <p className="text-[9px] text-slate-500">Limits the maximum dispatch checks to prevent SendGrid spam reports.</p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Concurrency (Parallel Workers) *</label>
            <input
              {...register('concurrency')}
              type="number"
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
              placeholder="e.g. 5"
            />
            {errors.concurrency && <p className="text-[10px] text-red-400 mt-1">{errors.concurrency.message}</p>}
            <p className="text-[9px] text-slate-500">Sets the active concurrent threads executing pops simultaneously.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Job Batch Size *</label>
            <input
              {...register('batchSize')}
              type="number"
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
              placeholder="e.g. 100"
            />
            {errors.batchSize && <p className="text-[10px] text-red-400 mt-1">{errors.batchSize.message}</p>}
            <p className="text-[9px] text-slate-500">Controls the query batch size loaded to Redis memory per campaign prep block.</p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Maximum Retries *</label>
            <input
              {...register('retryCount')}
              type="number"
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
              placeholder="e.g. 3"
            />
            {errors.retryCount && <p className="text-[10px] text-red-400 mt-1">{errors.retryCount.message}</p>}
            <p className="text-[9px] text-slate-500">Number of automatic send attempts if SendGrid encounters network dropouts.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Retry Delay Backoff (Seconds) *</label>
            <input
              {...register('retryDelay')}
              type="number"
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
              placeholder="e.g. 5"
            />
            {errors.retryDelay && <p className="text-[10px] text-red-400 mt-1">{errors.retryDelay.message}</p>}
            <p className="text-[9px] text-slate-500">Waiting duration multiplier before triggering the next email attempt.</p>
          </div>
        </div>

        <div className="rounded-lg bg-indigo-600/5 border border-indigo-500/10 p-4 flex gap-3 mt-6">
          <HelpCircle className="h-5 w-5 text-indigo-400 shrink-0" />
          <div className="text-[10px] text-slate-400 leading-relaxed">
            <strong>Dynamic Rate Throttling Note:</strong> Updates saved to the database are synced to the active Bull queue worker instance instantly. Limiter parameters will be updated in memory without requiring server restarts or docker deployments.
          </div>
        </div>

        <button
          type="submit"
          disabled={updateMutation.isPending}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors mt-6"
        >
          {updateMutation.isPending ? <Loader className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
          Update Sending Limits
        </button>
      </form>
    </div>
  );
}

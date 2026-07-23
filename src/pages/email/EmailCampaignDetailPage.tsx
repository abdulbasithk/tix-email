import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  ArrowLeft, 
  Send, 
  Pause, 
  Play, 
  XOctagon, 
  CheckCircle, 
  XCircle, 
  RefreshCcw
} from 'lucide-react';
import api from '@/services/api';

export default function EmailCampaignDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Query campaign details and status logs
  const { data: details, isLoading, refetch } = useQuery({
    queryKey: ['email-campaign-detail', id],
    queryFn: async () => {
      const res = await api.get(`/email/campaigns/${id}`);
      return res.data.data;
    },
    // Poll every 5 seconds if the campaign is actively sending/processing
    refetchInterval: (query) => {
      const status = query.state.data?.campaign?.status;
      return status === 'processing' ? 5000 : false;
    }
  });

  const campaign = details?.campaign || {};
  const stats = details?.stats || { total: 0, pending: 0, processing: 0, sent: 0, failed: 0, skipped: 0 };
  const logs = details?.logs || [];

  const processed = stats.sent + stats.failed;
  const progress = stats.total > 0 ? Math.round((processed / stats.total) * 100) : 0;

  // Mutations for control states
  const sendMutation = useMutation({
    mutationFn: async () => await api.post(`/email/campaigns/${id}/send`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-campaign-detail', id] });
    }
  });

  const pauseMutation = useMutation({
    mutationFn: async () => await api.post(`/email/campaigns/${id}/pause`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-campaign-detail', id] });
    }
  });

  const resumeMutation = useMutation({
    mutationFn: async () => await api.post(`/email/campaigns/${id}/resume`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-campaign-detail', id] });
    }
  });

  const cancelMutation = useMutation({
    mutationFn: async () => await api.post(`/email/campaigns/${id}/cancel`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-campaign-detail', id] });
    }
  });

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
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/campaigns')}
            className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-100">{campaign.name}</h1>
            <p className="text-sm text-slate-400 mt-1">Campaign Detail, Delivery Stats, and Logs.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => refetch()}
            className="rounded-lg border border-slate-800 bg-slate-900 p-2.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            title="Refresh Status"
          >
            <RefreshCcw className="h-4.5 w-4.5" />
          </button>

          {campaign.status === 'draft' && (
            <button
              onClick={() => sendMutation.mutate()}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              <Send className="h-4 w-4" />
              Send Campaign Now
            </button>
          )}

          {campaign.status === 'processing' && (
            <button
              onClick={() => pauseMutation.mutate()}
              className="flex items-center gap-1.5 rounded-lg bg-slate-800 border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
            >
              <Pause className="h-4 w-4" />
              Pause Send
            </button>
          )}

          {campaign.status === 'paused' && (
            <button
              onClick={() => resumeMutation.mutate()}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600/10 border border-emerald-500/20 px-4 py-2 text-xs font-semibold text-emerald-400 hover:bg-emerald-600 hover:text-white transition-colors"
            >
              <Play className="h-4 w-4" />
              Resume Send
            </button>
          )}

          {['processing', 'paused', 'scheduled'].includes(campaign.status) && (
            <button
              onClick={() => {
                if (confirm('Cancel this campaign? This action is irreversible.')) {
                  cancelMutation.mutate();
                }
              }}
              className="flex items-center gap-1.5 rounded-lg bg-rose-600/10 border border-rose-500/20 px-4 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-600 hover:text-white transition-colors"
            >
              <XOctagon className="h-4 w-4" />
              Cancel Campaign
            </button>
          )}
        </div>
      </div>

      {/* Progress Card */}
      {campaign.status !== 'draft' && campaign.status !== 'scheduled' && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between text-sm font-semibold text-slate-300">
            <span>Blast Sending Progress ({progress}%)</span>
            <span>{processed} / {stats.total} Emails Processed</span>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-950 overflow-hidden">
            <div 
              className={`h-full rounded-full transition-all duration-300 ${
                campaign.status === 'completed' 
                  ? 'bg-emerald-500' 
                  : campaign.status === 'paused' 
                    ? 'bg-indigo-500' 
                    : 'bg-amber-500 animate-pulse'
              }`}
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
        <div className="rounded-lg bg-slate-900/50 border border-slate-850 p-4 text-center">
          <p className="text-xs text-slate-500 uppercase font-medium">Recipients</p>
          <p className="text-xl font-bold text-slate-200 mt-1">{stats.total}</p>
        </div>
        <div className="rounded-lg bg-slate-900/50 border border-slate-850 p-4 text-center">
          <p className="text-xs text-slate-500 uppercase font-medium">Queued (Pending)</p>
          <p className="text-xl font-bold text-indigo-400 mt-1">{stats.pending + stats.processing}</p>
        </div>
        <div className="rounded-lg bg-slate-900/50 border border-slate-850 p-4 text-center">
          <p className="text-xs text-slate-500 uppercase font-medium">Sent Successfully</p>
          <p className="text-xl font-bold text-emerald-400 mt-1">{stats.sent}</p>
        </div>
        <div className="rounded-lg bg-slate-900/50 border border-slate-850 p-4 text-center">
          <p className="text-xs text-slate-500 uppercase font-medium">Failed Attempts</p>
          <p className="text-xl font-bold text-rose-400 mt-1">{stats.failed}</p>
        </div>
        <div className="rounded-lg bg-slate-900/50 border border-slate-850 p-4 text-center">
          <p className="text-xs text-slate-500 uppercase font-medium">Skipped/Stopped</p>
          <p className="text-xl font-bold text-slate-400 mt-1">{stats.skipped}</p>
        </div>
      </div>

      {/* Campaign Details Info & Subject Preview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1 space-y-6 rounded-xl border border-slate-800 bg-slate-900/40 p-6 shadow-xl">
          <h3 className="text-md font-semibold text-slate-200 border-b border-slate-800 pb-3">Campaign Info</h3>
          
          <div className="space-y-4 text-xs">
            <div>
              <p className="text-slate-500 font-semibold uppercase">Email Subject</p>
              <p className="text-slate-200 font-medium mt-1">{campaign.subject}</p>
            </div>
            <div>
              <p className="text-slate-500 font-semibold uppercase">HTML Template Layout</p>
              <p className="text-slate-200 mt-1">{campaign.template_name || 'N/A'}</p>
            </div>
            <div>
              <p className="text-slate-500 font-semibold uppercase">Target Group IDs</p>
              <p className="text-indigo-400 mt-1 font-medium">{campaign.group_ids?.join(', ')}</p>
            </div>
            <div>
              <p className="text-slate-500 font-semibold uppercase">Sender Coordinates</p>
              <p className="text-slate-300 mt-1">
                {campaign.sender_name || 'Default Name'} &lt;{campaign.sender_email || 'Default Email'}&gt;
              </p>
            </div>
            {campaign.reply_to && (
              <div>
                <p className="text-slate-500 font-semibold uppercase">Reply-To Email</p>
                <p className="text-slate-300 mt-1">{campaign.reply_to}</p>
              </div>
            )}
            <div>
              <p className="text-slate-500 font-semibold uppercase">Campaign Created</p>
              <p className="text-slate-300 mt-1">{new Date(campaign.created_at).toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* HTML Content Preview Iframe */}
        <div className="md:col-span-2 space-y-4 rounded-xl border border-slate-800 bg-slate-900/40 p-6 shadow-xl flex flex-col">
          <h3 className="text-md font-semibold text-slate-200 border-b border-slate-800 pb-3">Email Template Rendering</h3>
          <div className="flex-1 min-h-[300px] bg-white rounded-lg border border-slate-800 p-2">
            <iframe
              title="Campaign HTML Template View"
              srcDoc={campaign.html_content}
              className="h-full w-full border-none bg-white rounded"
              sandbox="allow-same-origin"
            />
          </div>
        </div>
      </div>

      {/* Sending Logs Table */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-6 shadow-xl space-y-4">
        <h3 className="text-md font-semibold text-slate-200">Recent Dispatch Attempts</h3>
        {logs.length === 0 ? (
          <p className="text-xs text-slate-500 italic py-6 text-center">No logs generated for this campaign yet. Trigger sending to get started.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-850 bg-slate-950">
            <table className="w-full text-left text-xs border-collapse text-slate-300">
              <thead className="bg-slate-900 border-b border-slate-800 font-semibold text-slate-400">
                <tr>
                  <th className="px-6 py-3">Recipient Email</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Failure Details</th>
                  <th className="px-6 py-3 text-right">Time Attempted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900">
                {logs.map((log: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-900/20">
                    <td className="px-6 py-3 font-medium text-slate-200">{log.email}</td>
                    <td className="px-6 py-3">
                      {log.status === 'sent' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400"><CheckCircle className="h-3.5 w-3.5" /> Sent</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-400"><XCircle className="h-3.5 w-3.5" /> Failed</span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-slate-500 max-w-sm truncate" title={log.error_message}>{log.error_message || '-'}</td>
                    <td className="px-6 py-3 text-right text-slate-500">{new Date(log.sent_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

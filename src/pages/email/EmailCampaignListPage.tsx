import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Mail, 
  Plus, 
  Send, 
  Pause, 
  Play, 
  XOctagon, 
  ArrowRight,
  Loader2,
  Calendar
} from 'lucide-react';
import api from '@/services/api';

export default function EmailCampaignListPage() {
  const queryClient = useQueryClient();

  // Get campaigns list
  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ['email-campaigns'],
    queryFn: async () => {
      const res = await api.get('/email/campaigns');
      return res.data.data;
    },
    refetchInterval: 8000 // Poll every 8 seconds for real-time progress bar updating
  });

  // Mutate: Trigger Send
  const sendMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.post(`/email/campaigns/${id}/send`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-campaigns'] });
    }
  });

  // Mutate: Pause Campaign
  const pauseMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.post(`/email/campaigns/${id}/pause`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-campaigns'] });
    }
  });

  // Mutate: Resume Campaign
  const resumeMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.post(`/email/campaigns/${id}/resume`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-campaigns'] });
    }
  });

  // Mutate: Cancel Campaign
  const cancelMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.post(`/email/campaigns/${id}/cancel`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-campaigns'] });
    }
  });

  const getStatusBadge = (status: string) => {
    const base = "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border";
    switch (status) {
      case 'draft':
        return <span className={`${base} bg-slate-500/10 text-slate-400 border-slate-500/15`}>Draft</span>;
      case 'scheduled':
        return <span className={`${base} bg-sky-500/10 text-sky-400 border-sky-500/15`}><Calendar className="h-3 w-3" /> Scheduled</span>;
      case 'processing':
        return <span className={`${base} bg-amber-500/10 text-amber-400 border-amber-500/15`}><Loader2 className="h-3 w-3 animate-spin" /> Processing</span>;
      case 'completed':
        return <span className={`${base} bg-emerald-500/10 text-emerald-400 border-emerald-500/15`}>Completed</span>;
      case 'paused':
        return <span className={`${base} bg-indigo-500/10 text-indigo-400 border-indigo-500/15`}><Pause className="h-3 w-3" /> Paused</span>;
      case 'cancelled':
        return <span className={`${base} bg-rose-500/10 text-rose-400 border-rose-500/15`}>Cancelled</span>;
      default:
        return <span className={`${base} bg-slate-500/10 text-slate-400 border-slate-500/15`}>{status}</span>;
    }
  };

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
          <h1 className="text-3xl font-bold tracking-tight text-slate-100">Campaigns</h1>
          <p className="text-sm text-slate-400 mt-1">Schedule and monitor bulk email campaigns.</p>
        </div>
        <Link
          to="/campaigns/create"
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors self-start sm:self-auto"
        >
          <Plus className="h-5 w-5" />
          Create Campaign
        </Link>
      </div>

      {campaigns.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 p-16 text-center">
          <Mail className="h-12 w-12 text-slate-700 mb-4 animate-bounce" />
          <h3 className="text-lg font-semibold text-slate-300">No campaigns created</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm">
            Create an email campaign draft to start sending marketing emails.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {campaigns.map((camp: any) => {
            const total = camp.total_recipients || 0;
            const sent = camp.sent_count || 0;
            const failed = camp.failed_count || 0;
            const processed = sent + failed;
            const progress = total > 0 ? Math.round((processed / total) * 100) : 0;

            return (
              <div 
                key={camp.id}
                className="rounded-xl border border-slate-800 bg-slate-900/40 p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-6 shadow-lg"
              >
                {/* Info block */}
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold text-slate-200 truncate">{camp.name}</h3>
                    {getStatusBadge(camp.status)}
                  </div>
                  <div className="text-xs text-slate-400 space-y-1">
                    <p><span className="font-semibold text-slate-300">Subject:</span> {camp.subject}</p>
                    <p><span className="font-semibold text-slate-300">Template:</span> {camp.template_name || 'N/A'}</p>
                    {camp.scheduled_at && (
                      <p className="text-sky-400 font-medium">
                        Scheduled for: {new Date(camp.scheduled_at).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                {camp.status !== 'draft' && camp.status !== 'scheduled' && (
                  <div className="w-full md:w-64 space-y-1.5 shrink-0">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                      <span>Sending Progress ({progress}%)</span>
                      <span>{processed} / {total}</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-850 overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-300 ${
                          camp.status === 'completed' 
                            ? 'bg-emerald-500' 
                            : camp.status === 'paused' 
                              ? 'bg-indigo-500' 
                              : 'bg-amber-500 animate-pulse'
                        }`}
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex items-center gap-2 self-end md:self-auto">
                  {camp.status === 'draft' && (
                    <button
                      onClick={() => sendMutation.mutate(camp.id)}
                      disabled={sendMutation.isPending}
                      className="flex items-center gap-1.5 rounded-lg bg-indigo-600/10 border border-indigo-500/20 px-3.5 py-2 text-xs font-semibold text-indigo-400 hover:bg-indigo-600 hover:text-white transition-all disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" />
                      Send Now
                    </button>
                  )}

                  {camp.status === 'processing' && (
                    <button
                      onClick={() => pauseMutation.mutate(camp.id)}
                      className="flex items-center gap-1.5 rounded-lg bg-slate-800 border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white transition-all"
                    >
                      <Pause className="h-4 w-4" />
                      Pause
                    </button>
                  )}

                  {camp.status === 'paused' && (
                    <button
                      onClick={() => resumeMutation.mutate(camp.id)}
                      className="flex items-center gap-1.5 rounded-lg bg-emerald-600/10 border border-emerald-500/20 px-3.5 py-2 text-xs font-semibold text-emerald-400 hover:bg-emerald-600 hover:text-white transition-all"
                    >
                      <Play className="h-4 w-4" />
                      Resume
                    </button>
                  )}

                  {['processing', 'paused', 'scheduled'].includes(camp.status) && (
                    <button
                      onClick={() => {
                        if (confirm('Cancel this campaign? Pending emails will be skipped.')) {
                          cancelMutation.mutate(camp.id);
                        }
                      }}
                      className="flex items-center gap-1.5 rounded-lg bg-rose-600/10 border border-rose-500/20 px-3.5 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-600 hover:text-white transition-all"
                    >
                      <XOctagon className="h-4 w-4" />
                      Cancel
                    </button>
                  )}

                  <Link
                    to={`/campaigns/${camp.id}`}
                    className="flex items-center gap-1.5 rounded-lg bg-slate-800 border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white transition-all"
                  >
                    Details
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

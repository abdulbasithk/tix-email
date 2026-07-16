import { useQuery } from '@tanstack/react-query';
import { 
  Users, 
  FolderGit2, 
  Mail, 
  Send, 
  CheckCircle2, 
  AlertTriangle, 
  Layers, 
  Play
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from 'recharts';
import api from '@/services/api';

export default function EmailDashboardPage() {
  // Query dashboard stats
  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const res = await api.get('/email/dashboard/stats');
      return res.data.data;
    },
    refetchInterval: 10000 // Polling every 10 seconds for real-time queue/sending updates
  });

  // Query chart data
  const { data: chartsData, isLoading: chartsLoading } = useQuery({
    queryKey: ['dashboard-charts'],
    queryFn: async () => {
      const res = await api.get('/email/dashboard/charts');
      return res.data.data;
    }
  });

  const cards = [
    { 
      title: 'Total Recipients', 
      value: statsData?.totalRecipients ?? 0, 
      icon: Users, 
      color: 'text-indigo-400 border-indigo-500/10 bg-indigo-500/5' 
    },
    { 
      title: 'Audience Groups', 
      value: statsData?.totalGroups ?? 0, 
      icon: FolderGit2, 
      color: 'text-sky-400 border-sky-500/10 bg-sky-500/5' 
    },
    { 
      title: 'Total Campaigns', 
      value: statsData?.totalCampaigns ?? 0, 
      icon: Mail, 
      color: 'text-violet-400 border-violet-500/10 bg-violet-500/5' 
    },
    { 
      title: 'Sent Today', 
      value: statsData?.sentToday ?? 0, 
      icon: Send, 
      color: 'text-emerald-400 border-emerald-500/10 bg-emerald-500/5' 
    },
    { 
      title: 'Delivery Success Rate', 
      value: `${statsData?.successRate ?? 100}%`, 
      icon: CheckCircle2, 
      color: 'text-teal-400 border-teal-500/10 bg-teal-500/5' 
    },
    { 
      title: 'Failed Emails', 
      value: statsData?.failedEmails ?? 0, 
      icon: AlertTriangle, 
      color: 'text-rose-400 border-rose-500/10 bg-rose-500/5' 
    },
    { 
      title: 'Active Queue Size', 
      value: statsData?.queueSize ?? 0, 
      icon: Layers, 
      color: 'text-amber-400 border-amber-500/10 bg-amber-500/5' 
    },
    { 
      title: 'Campaigns Processing', 
      value: statsData?.currentlyProcessing ?? 0, 
      icon: Play, 
      color: 'text-purple-400 border-purple-500/10 bg-purple-500/5' 
    },
  ];

  if (statsLoading || chartsLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  // Format date labels for charts
  const sendingTrendData = chartsData?.sendingTrend?.map((t: any) => ({
    ...t,
    day: new Date(t.day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  })) || [];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-100">Overview</h1>
        <p className="text-sm text-slate-400 mt-1">Real-time statistics and delivery performance metrics.</p>
      </div>

      {/* Grid of Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div 
              key={index}
              className={`rounded-xl border p-6 flex items-center justify-between shadow-lg backdrop-blur-md transition-all duration-300 hover:scale-[1.02] hover:-translate-y-0.5 ${card.color}`}
            >
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{card.title}</p>
                <p className="text-2xl font-bold text-slate-100">{card.value}</p>
              </div>
              <div className="rounded-lg p-2 bg-slate-900/60 border border-slate-800">
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Trend Area Chart */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-6 shadow-xl">
          <h3 className="text-lg font-semibold text-slate-200 mb-6">Email Sending Trend (Last 7 Days)</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sendingTrendData}>
                <defs>
                  <linearGradient id="colorSent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorFailed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="day" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f1f5f9' }} 
                  itemStyle={{ fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', marginTop: '10px' }} />
                <Area type="monotone" dataKey="sent" name="Successful Sends" stroke="#10b981" fillOpacity={1} fill="url(#colorSent)" />
                <Area type="monotone" dataKey="failed" name="Failed Sends" stroke="#f43f5e" fillOpacity={1} fill="url(#colorFailed)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Campaign Bar Chart */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-6 shadow-xl">
          <h3 className="text-lg font-semibold text-slate-200 mb-6">Recent Campaigns Performance</h3>
          <div className="h-80 w-full">
            {chartsData?.campaignPerformance?.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-slate-500">
                <Mail className="h-12 w-12 text-slate-700 mb-2 animate-bounce" />
                <p className="text-sm">No completed campaigns to display performance.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartsData?.campaignPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f1f5f9' }}
                    itemStyle={{ fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', marginTop: '10px' }} />
                  <Bar dataKey="sent" name="Sent Successfully" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="failed" name="Failed" fill="#ec4899" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

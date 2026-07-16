import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Mail, 
  FileText, 
  Users, 
  FolderGit2, 
  Settings, 
  LogOut, 
  Menu, 
  X,
  User
} from 'lucide-react';

export function EmailLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  
  const username = localStorage.getItem('admin_username') || 'Administrator';
  const roleId = localStorage.getItem('admin_role_id');
  const roleName = roleId === '3' ? 'Super Admin' : 'Admin';

  const menuItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Campaigns', path: '/campaigns', icon: Mail },
    { name: 'Templates', path: '/templates', icon: FileText },
    { name: 'Recipients', path: '/recipients', icon: Users },
    { name: 'Groups', path: '/groups', icon: FolderGit2 },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_username');
    localStorage.removeItem('admin_role_id');
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950 text-slate-100 font-sans">
      {/* Sidebar */}
      <aside 
        className={`fixed inset-y-0 left-0 z-20 flex flex-col border-r border-slate-800 bg-slate-900 transition-all duration-300 ${
          sidebarOpen ? 'w-64' : 'w-20'
        } lg:static`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-6">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg text-indigo-400">
            <Mail className="h-6 w-6 text-indigo-500 animate-pulse" />
            {sidebarOpen && <span>SOD Email Blast</span>}
          </Link>
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 hidden lg:block"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-4 py-4">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path || 
              (item.path !== '/' && location.pathname.startsWith(item.path));
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-4 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/20' 
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100 border border-transparent'
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'text-indigo-400' : 'text-slate-400'}`} />
                {sidebarOpen && <span>{item.name}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="flex items-center justify-between">
            {sidebarOpen && (
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 border border-slate-700">
                  <User className="h-5 w-5 text-indigo-400" />
                </div>
                <div className="overflow-hidden">
                  <p className="truncate text-xs font-semibold text-slate-200">{username}</p>
                  <p className="truncate text-[10px] text-slate-500">{roleName}</p>
                </div>
              </div>
            )}
            <button 
              onClick={handleLogout}
              className="rounded p-2 text-slate-400 hover:bg-slate-800 hover:text-red-400 transition-colors"
              title="Logout"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-16 items-center justify-between border-b border-slate-800 bg-slate-900/50 px-6 backdrop-blur">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 lg:hidden"
            >
              <Menu className="h-6 w-6" />
            </button>
            <h2 className="text-xl font-semibold text-slate-100">
              {menuItems.find(item => item.path !== '/' && location.pathname.startsWith(item.path))?.name || 'Dashboard'}
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span>System Status:</span>
            <span className="flex items-center gap-1.5 font-medium text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Operational
            </span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-slate-950 p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

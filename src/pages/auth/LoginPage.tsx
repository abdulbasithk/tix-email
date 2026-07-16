import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as zod from 'zod';
import axios from 'axios';
import { Mail, Lock, ShieldAlert, Loader } from 'lucide-react';

const loginSchema = zod.object({
  username: zod.string().min(1, 'Username is required'),
  password: zod.string().min(1, 'Password is required'),
});

type LoginFields = zod.infer<typeof loginSchema>;

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();

  const { register, handleSubmit, formState: { errors } } = useForm<LoginFields>({
    resolver: zodResolver(loginSchema)
  });

  const onSubmit = async (data: LoginFields) => {
    setLoading(true);
    setErrorMsg('');
    try {
      // Direct call to proxy endpoint or backend base
      const response = await axios.post('/api/v1/auth/signin', {
        username: data.username,
        password: data.password
      });

      const { success, access_token, data: userData, error } = response.data;

      if (!success) {
        throw new Error(error || 'Failed to authenticate');
      }

      // Check role authorization (must be role 1 or 3)
      const roleId = Number(userData?.role_id);
      if (![1, 3].includes(roleId)) {
        throw new Error('Access denied: Unauthorized role');
      }

      // Save token and info
      localStorage.setItem('admin_token', access_token);
      localStorage.setItem('admin_username', userData.username);
      localStorage.setItem('admin_role_id', String(roleId));

      navigate('/');
    } catch (err: any) {
      console.error('Login error:', err);
      setErrorMsg(err.response?.data?.error || err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-6 font-sans">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
        <div className="flex flex-col items-center gap-3 text-center mb-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400">
            <Mail className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-100">SOD Email Blast</h1>
          <p className="text-sm text-slate-400">Sign in to manage marketing campaigns</p>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-3 rounded-lg bg-red-500/10 border border-red-500/20 p-4 text-xs text-red-400 mb-6">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Username</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                {...register('username')}
                type="text"
                className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-600 focus:border-indigo-500 focus:outline-none transition-colors"
                placeholder="Enter username"
              />
            </div>
            {errors.username && <p className="text-[10px] text-red-400 mt-1">{errors.username.message}</p>}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                {...register('password')}
                type="password"
                className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-600 focus:border-indigo-500 focus:outline-none transition-colors"
                placeholder="Enter password"
              />
            </div>
            {errors.password && <p className="text-[10px] text-red-400 mt-1">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {loading ? <Loader className="h-4 w-4 animate-spin" /> : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}

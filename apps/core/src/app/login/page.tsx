'use client';
import { useState } from 'react';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { Building2, Eye, EyeOff, Lock, Mail, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const googleProvider = new GoogleAuthProvider();

// Google Icon SVG
const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden>
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
  </svg>
);

export default function LoginPage() {
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPwd,  setShowPwd]  = useState(false);
  const [loading,  setLoading]  = useState<'email' | 'google' | null>(null);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading('email');
    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.replace('/dashboard');
    } catch (err: any) {
      const msg =
        err.code === 'auth/invalid-credential' ? 'Неверный email или пароль' :
        err.code === 'auth/too-many-requests'   ? 'Слишком много попыток. Попробуйте позже' :
        'Ошибка входа. Проверьте данные.';
      toast.error(msg);
    } finally {
      setLoading(null);
    }
  };

  const handleGoogle = async () => {
    setLoading('google');
    try {
      await signInWithPopup(auth, googleProvider);
      router.replace('/dashboard');
    } catch (err: any) {
      if (err.code !== 'auth/popup-closed-by-user') {
        toast.error('Ошибка входа через Google');
      }
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col w-1/2 bg-gradient-to-br from-brand-50 via-white to-slate-100 p-12 relative overflow-hidden border-r border-slate-200 shadow-sm">
        {/* Background grid */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.8) 1px, transparent 1px),
                              linear-gradient(90deg, rgba(15, 23, 42, 0.8) 1px, transparent 1px)`,
            backgroundSize: '40px 40px',
          }}
        />
        {/* Glow blobs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-300/30 rounded-full blur-[80px]" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-300/30 rounded-full blur-[80px]" />

        {/* Logo */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 flex items-center justify-center shadow-md shadow-brand-500/20">
            <Building2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-lg font-bold text-slate-900 tracking-tight">PBG ERP</p>
            <p className="text-xs font-medium text-slate-500">Корпоративная платформа</p>
          </div>
        </div>

        {/* Hero text */}
        <div className="flex-1 flex flex-col justify-center relative z-10">
          <h2 className="text-4xl lg:text-5xl font-extrabold text-slate-900 leading-tight mb-6 tracking-tight">
            Единая система<br />
            <span className="bg-gradient-to-r from-brand-600 to-indigo-600 bg-clip-text text-transparent">
              управления холдингом
            </span>
          </h2>
          <p className="text-slate-600 text-lg leading-relaxed max-w-md">
            Управление проектами, финансами, персоналом и HSE в одной платформе. 
            Концепция «Single Source of Truth» для EPC-подрядчика.
          </p>

          <div className="grid grid-cols-2 gap-4 mt-12">
            {[
              { value: '27 модулей', label: 'Функциональных блоков' },
              { value: 'Real-time',  label: 'Данные с объектов' },
              { value: 'AI Copilot', label: 'RAG-ассистент' },
              { value: 'E-IMZO',     label: 'ЭЦП и ЭДО РУз' },
            ].map((s) => (
              <div key={s.label} className="bg-white/60 backdrop-blur-md border border-white/80 p-5 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                <p className="text-2xl font-bold text-brand-600">{s.value}</p>
                <p className="text-sm font-medium text-slate-500 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-sm font-medium text-slate-500 relative z-10">© 2025 PBG. Все права защищены.</p>
      </div>

      {/* Right panel — login form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-slate-50">
        <div className="w-full max-w-sm bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 flex items-center justify-center shadow-md">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-bold text-slate-900 leading-none">PBG ERP</span>
              <span className="text-xs font-medium text-slate-500 mt-0.5">Корпоративная платформа</span>
            </div>
          </div>

          <div className="text-center lg:text-left mb-8">
            <h1 className="text-2xl font-bold text-slate-900 mb-2 tracking-tight">Вход в систему</h1>
            <p className="text-slate-500 text-sm">
              Используйте корпоративный аккаунт Google или email
            </p>
          </div>

          {/* Google sign-in button */}
          <button
            type="button"
            onClick={handleGoogle}
            disabled={!!loading}
            className="w-full flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl
                       bg-white border border-slate-200 text-slate-700
                       text-sm font-semibold transition-all duration-200
                       hover:bg-slate-50 hover:border-slate-300 hover:shadow-sm
                       active:bg-slate-100 active:scale-[0.98] 
                       disabled:opacity-50 disabled:cursor-not-allowed
                       mb-6"
          >
            {loading === 'google'
              ? <Loader2 className="w-5 h-5 animate-spin" />
              : <GoogleIcon />
            }
            Войти через Google
          </button>

          {/* Divider */}
          <div className="relative flex items-center mb-6">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="px-3 text-xs font-medium text-slate-400 bg-white">или через email</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          {/* Email/password form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@pbg.uz"
                  required
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">Пароль</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="input-field pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={!!loading}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl
                       bg-brand-600 text-white text-sm font-semibold
                       transition-all duration-200 shadow-sm shadow-brand-600/20
                       hover:bg-brand-700 hover:shadow-md hover:shadow-brand-600/30
                       active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading === 'email' ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Вход...</>
              ) : (
                'Войти через Email'
              )}
            </button>
          </form>

          <p className="text-xs font-medium text-slate-500 text-center mt-8">
            Проблемы со входом? Обратитесь к системному администратору.
          </p>
        </div>
      </div>
    </div>
  );
}

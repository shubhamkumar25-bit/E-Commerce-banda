import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { api } from '../services/api';

interface CustomerSession {
  token: string;
  user: { name: string; email: string; mobile: string };
}

const sessionKey = 'jeevan_shaili_customer_session';

const readSession = (): CustomerSession | null => {
  try {
    const value = localStorage.getItem(sessionKey);
    return value ? JSON.parse(value) as CustomerSession : null;
  } catch {
    return null;
  }
};

export const CustomerAccount: React.FC = () => {
  const [session, setSession] = useState<CustomerSession | null>(readSession);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = mode === 'register'
        ? await api.registerCustomer({ name, email, mobile, password })
        : await api.customerLogin({ email, password });
      const nextSession: CustomerSession = result;
      localStorage.setItem(sessionKey, JSON.stringify(nextSession));
      setSession(nextSession);
      setPassword('');
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Unable to continue. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(sessionKey);
    setSession(null);
  };

  return (
    <main className="mx-auto max-w-xl px-4 py-12 sm:px-6 sm:py-16">
      <section className="rounded-3xl border border-cream-dark bg-white p-6 shadow-sm sm:p-9">
        <div className="mb-7 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-forest/10 text-forest">
            <UserRound className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-serif text-3xl font-bold text-forest">Jeevan Shaili Ayurveda Account</h1>
          {session ? (
            <p className="mt-2 text-sm text-slate-600">You are signed in as {session.user.name}.</p>
          ) : (
            <p className="mt-2 text-sm text-slate-600">Sign in or create an account to shop with us.</p>
          )}
        </div>

        {session ? (
          <div className="space-y-5 text-center">
            <div className="rounded-2xl bg-cream-light p-4 text-sm text-slate-700">
              <p className="font-semibold">{session.user.email}</p>
              <p className="mt-1">{session.user.mobile}</p>
            </div>
            <div className="flex flex-col justify-center gap-3 sm:flex-row">
              <Link to="/shop" className="rounded-full bg-forest px-6 py-3 text-sm font-bold text-white hover:bg-forest-dark">
                Continue shopping
              </Link>
              <button type="button" onClick={handleLogout} className="rounded-full border border-cream-dark px-6 py-3 text-sm font-bold text-forest hover:bg-cream">
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6 grid grid-cols-2 rounded-full bg-cream p-1">
              <button type="button" onClick={() => { setMode('login'); setError(''); }} className={`rounded-full px-4 py-2.5 text-sm font-bold ${mode === 'login' ? 'bg-white text-forest shadow-sm' : 'text-slate-500'}`}>
                Sign in
              </button>
              <button type="button" onClick={() => { setMode('register'); setError(''); }} className={`rounded-full px-4 py-2.5 text-sm font-bold ${mode === 'register' ? 'bg-white text-forest shadow-sm' : 'text-slate-500'}`}>
                Create account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <label className="block text-xs font-bold text-forest">
                    Full name
                    <span className="relative mt-1 block">
                      <UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input required minLength={2} maxLength={80} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-xl border border-cream-dark py-3 pl-10 pr-3 text-sm font-normal text-slate-800 outline-none focus:border-forest" />
                    </span>
                  </label>
                  <label className="block text-xs font-bold text-forest">
                    Mobile number
                    <input required type="tel" minLength={8} maxLength={20} autoComplete="tel" value={mobile} onChange={(event) => setMobile(event.target.value)} className="mt-1 w-full rounded-xl border border-cream-dark px-3 py-3 text-sm font-normal text-slate-800 outline-none focus:border-forest" />
                  </label>
                </>
              )}
              <label className="block text-xs font-bold text-forest">
                Email address
                <span className="relative mt-1 block">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-xl border border-cream-dark py-3 pl-10 pr-3 text-sm font-normal text-slate-800 outline-none focus:border-forest" />
                </span>
              </label>
              <label className="block text-xs font-bold text-forest">
                Password
                <span className="relative mt-1 block">
                  <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input required type="password" minLength={8} maxLength={72} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-cream-dark py-3 pl-10 pr-3 text-sm font-normal text-slate-800 outline-none focus:border-forest" />
                </span>
                {mode === 'register' && <span className="mt-1 block font-normal text-slate-500">Use at least 8 characters.</span>}
              </label>

              {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

              <button type="submit" disabled={loading} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-6 py-3.5 text-sm font-bold text-white transition hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-60">
                {loading ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
};

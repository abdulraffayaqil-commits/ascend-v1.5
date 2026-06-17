import { useState, FormEvent, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchApi, setToken, getToken } from '../lib/api';
import { motion, AnimatePresence } from 'motion/react';

export default function Auth() {
  const [isSignup, setIsSignup] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (getToken()) {
      navigate('/dashboard');
    }
  }, [navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    
    try {
      const endpoint = isSignup ? '/auth/signup' : '/auth/signin';
      const data = await fetchApi(endpoint, {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      setToken(data.token);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-void text-bone font-sans flex flex-col min-h-screen">
      <header className="px-4 lg:px-6 py-4 border-b border-line flex items-center justify-between bg-void">
        <div className="flex items-center gap-6">
          <div className="w-9 h-9 bg-ascent-2 rounded transform rotate-45 flex items-center justify-center shadow-lg shadow-ascent-2/20">
            <span className="font-black text-xl italic text-void transform -rotate-45">A</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-[0.3em] uppercase text-white -mr-[0.3em]">ASCEND</h1>
        </div>
        {!showForm && (
          <button onClick={() => setShowForm(true)} className="px-4 py-2 border border-line text-sm font-mono tracking-widest uppercase hover:bg-white/5 transition-colors">
            Initialize
          </button>
        )}
      </header>

      <main className="flex-1 flex flex-col pt-12 pb-24 items-center">
        {!showForm ? (
          <motion.div 
             initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
             className="w-full max-w-2xl px-6 flex flex-col items-center justify-center mt-8 lg:mt-12 text-center"
          >
            <div className="border border-ascent/30 text-ascent font-mono text-[10px] tracking-widest px-3 py-1 uppercase rounded mb-8 shadow-[0_0_10px_rgba(249,115,22,0.1)]">
              Protocol Active
            </div>
            <h1 className="text-6xl sm:text-7xl md:text-8xl font-black uppercase leading-[0.85] tracking-tight text-white mb-1">
              Real Life.
            </h1>
            <h1 className="text-6xl sm:text-7xl md:text-8xl font-black uppercase italic leading-[0.85] tracking-tight text-ascent mb-8">
              Gamified.
            </h1>
            <p className="text-sm sm:text-base font-mono mb-12 max-w-lg leading-relaxed text-fog uppercase tracking-wider mx-auto">
              Ascend is a real-life progression engine. Upload proof, earn XP, level up, and evolve your character. Stop tracking habits. Start building an identity.
            </p>
            <button 
              onClick={() => setShowForm(true)}
              className="w-full sm:w-auto bg-ascent hover:bg-ascent-2 text-void px-12 py-4 rounded font-black text-sm uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(249,115,22,0.3)] hover:shadow-[0_0_30px_rgba(249,115,22,0.5)]"
            >
              Enter Protocol
            </button>

            <div className="w-full max-w-md mx-auto mt-24 space-y-4 text-left">
               <div className="bg-slate-2 border border-line rounded-xl p-6">
                 <div className="w-10 h-10 rounded border border-ascent/20 flex items-center justify-center text-ascent mb-4">
                   <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                 </div>
                 <h3 className="text-sm font-black uppercase tracking-widest text-white mb-2">Secure XP</h3>
                 <p className="text-[10px] font-mono text-fog uppercase leading-relaxed tracking-wider">Missions verified via cloud logic. No fake progress. No cheating.</p>
               </div>
               <div className="bg-slate-2 border border-line rounded-xl p-6">
                 <div className="w-10 h-10 rounded border border-ascent/20 flex items-center justify-center text-ascent mb-4">
                   <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
                 </div>
                 <h3 className="text-sm font-black uppercase tracking-widest text-white mb-2">Daily Missions</h3>
                 <p className="text-[10px] font-mono text-fog uppercase leading-relaxed tracking-wider">Log in daily. Complete objectives. Protect your streak.</p>
               </div>
               <div className="bg-slate-2 border border-line rounded-xl p-6">
                 <div className="w-10 h-10 rounded border border-ascent/20 flex items-center justify-center text-ascent mb-4">
                   <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
                 </div>
                 <h3 className="text-sm font-black uppercase tracking-widest text-white mb-2">Evolution</h3>
                 <p className="text-[10px] font-mono text-fog uppercase leading-relaxed tracking-wider">From F-Rank to Mythic. Visual progression based entirely on discipline.</p>
               </div>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-sm px-6 mt-12"
          >
            <div className="text-center mb-8">
              <h2 className="text-2xl font-black uppercase tracking-widest mb-1">Link Account</h2>
              <p className="text-[10px] font-mono text-fog uppercase tracking-widest">Connect to Protocol</p>
            </div>
            
            <div className="panel p-6 shadow-2xl">
              <div className="flex mb-6 rounded border border-line p-1">
                <button 
                  type="button"
                  onClick={() => setIsSignup(false)}
                  className={`flex-1 py-2 text-xs font-black uppercase tracking-widest transition-colors ${!isSignup ? 'bg-ascent text-void rounded' : 'bg-transparent text-fog hover:text-white'}`}
                >
                  Sign In
                </button>
                <button 
                  type="button"
                  onClick={() => setIsSignup(true)}
                  className={`flex-1 py-2 text-xs font-black uppercase tracking-widest transition-colors ${isSignup ? 'bg-ascent text-void rounded' : 'bg-transparent text-fog hover:text-white'}`}
                >
                   Sign Up
                </button>
              </div>

              {error && (
                <div className="mb-4 px-3 py-2 rounded text-[10px] font-mono bg-peril/10 text-peril border border-peril/30">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest mb-2 text-fog">EMAIL</label>
                  <input 
                    type="email" 
                    required 
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full px-3 py-3 rounded text-sm bg-void border border-line text-white focus:outline-none focus:border-ascent transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest mb-2 text-fog">PASSWORD</label>
                  <input 
                    type="password" 
                    required 
                    minLength={6}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full px-3 py-3 rounded text-sm bg-void border border-line text-white focus:outline-none focus:border-ascent transition-colors"
                  />
                </div>
                <button 
                  type="submit" 
                  disabled={busy} 
                  className="w-full py-3 rounded text-xs mt-4 font-black uppercase tracking-widest bg-ascent text-void hover:bg-ascent-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {busy ? 'Working...' : (isSignup ? 'Initialize Account' : 'Authenticate')}
                </button>
                <button 
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="w-full py-3 mt-2 text-[10px] font-bold uppercase tracking-widest text-fog hover:text-white transition-colors"
                >
                  Cancel
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}

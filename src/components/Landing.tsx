import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../lib/api';
import { useEffect } from 'react';
import { ArrowRight, Download, Activity, Zap, Shield, TrendingUp } from 'lucide-react';

export default function Landing() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard');
    }
  }, [user, loading, navigate]);

  if (loading) return <div className="min-h-screen bg-void flex items-center justify-center font-mono text-fog text-sm">Loading...</div>;

  return (
    <div className="bg-void text-bone min-h-screen font-sans selection:bg-ascent selection:text-void flex flex-col">
      {/* Navigation */}
      <nav className="border-b border-line bg-void/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-ascent-2 rounded flex items-center justify-center font-black text-void italic text-lg leading-none transform -skew-x-12">
              A
            </div>
            <span className="font-black tracking-widest text-white uppercase italic text-xl">ASCEND</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/auth" className="text-sm font-bold text-fog hover:text-white transition-colors">LOGIN</Link>
            <Link to="/auth" className="text-xs font-black tracking-widest bg-white text-void px-4 py-2 hover:bg-ascent-2 transition-colors uppercase">
              Start
            </Link>
          </div>
        </div>
      </nav>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="py-24 px-6 md:py-32 relative overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-ascent-2/10 rounded-full blur-[100px] pointer-events-none"></div>
          
          <div className="max-w-4xl mx-auto text-center relative z-10">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-full text-xs font-mono text-fog mb-8">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              V1.0 NOW LIVE
            </motion.div>
            
            <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-5xl md:text-7xl font-black italic text-white uppercase leading-[1.1] mb-6">
              Level Up Your <span className="text-ascent-2">Real Life</span>
            </motion.h1>
            
            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="text-lg text-fog max-w-2xl mx-auto mb-10 leading-relaxed">
              Turn your real life into an RPG. Complete missions. Gain XP. Level up. Build your character. The ultimate gamified self-improvement engine.
            </motion.p>
            
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/auth" className="w-full sm:w-auto flex items-center justify-center gap-2 bg-ascent-2 text-void px-8 py-4 font-black uppercase tracking-widest hover:bg-white transition-colors">
                Start Ascending <ArrowRight className="w-5 h-5" />
              </Link>
            </motion.div>
          </div>
        </section>

        {/* Feature Grid */}
        <section className="py-24 px-6 bg-slate-2 border-y border-line">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-black italic text-white uppercase">The Protocol</h2>
              <p className="text-fog mt-2">Core systems driving your progression.</p>
            </div>
            
            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-void border border-line p-8 rounded-xl shadow-lg group hover:border-ascent-2/50 transition-colors">
                <div className="w-12 h-12 bg-white/5 flex items-center justify-center rounded-lg mb-6 group-hover:bg-ascent-2/10 transition-colors">
                  <Activity className="w-6 h-6 text-ascent-2" />
                </div>
                <h3 className="text-lg font-black uppercase text-white mb-2">Daily Missions</h3>
                <p className="text-sm text-fog leading-relaxed">Required routines and optional quests. Strict XP algorithms reward consistency and punish failure.</p>
              </div>

              <div className="bg-void border border-line p-8 rounded-xl shadow-lg group hover:border-gold/50 transition-colors">
                <div className="w-12 h-12 bg-white/5 flex items-center justify-center rounded-lg mb-6 group-hover:bg-gold/10 transition-colors">
                  <TrendingUp className="w-6 h-6 text-gold" />
                </div>
                <h3 className="text-lg font-black uppercase text-white mb-2">Attribute Scaling</h3>
                <p className="text-sm text-fog leading-relaxed">Your actions map directly to Strength, Intelligence, Endurance, Wealth, Aura, and Discipline.</p>
              </div>

              <div className="bg-void border border-line p-8 rounded-xl shadow-lg group hover:border-indigo-500/50 transition-colors">
                <div className="w-12 h-12 bg-white/5 flex items-center justify-center rounded-lg mb-6 group-hover:bg-indigo-500/10 transition-colors">
                  <Shield className="w-6 h-6 text-indigo-400" />
                </div>
                <h3 className="text-lg font-black uppercase text-white mb-2">Accountability</h3>
                <p className="text-sm text-fog leading-relaxed">Proof-based mission completion. No fake progress. Rank up on the global leaderboard legitimately.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Paths */}
        <section className="py-24 px-6 overflow-hidden">
          <div className="max-w-6xl mx-auto text-center">
             <h2 className="text-3xl font-black italic text-white uppercase mb-16">Choose Your Class</h2>
             
             <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                {['Warrior', 'Scholar', 'Builder', 'Monk', 'Jack'].map((p) => (
                   <div key={p} className="p-6 border border-line bg-slate-2 rounded-xl text-center">
                      <div className="text-sm font-black uppercase tracking-widest text-white">{p}</div>
                   </div>
                ))}
                <div className="p-6 border border-line bg-slate-2 rounded-xl text-center relative overflow-hidden group">
                   <div className="absolute inset-0 bg-ascent-2/10 translate-y-full group-hover:translate-y-0 transition-transform"></div>
                   <div className="text-sm font-black uppercase tracking-widest text-ascent-2 relative z-10">Secret</div>
                </div>
             </div>
          </div>
        </section>
      </main>

      <footer className="py-8 text-center text-xs font-mono text-fog border-t border-line bg-slate-2">
        ASCEND PROTOCOL v1.0. ALL RIGHTS RESERVED.
      </footer>
    </div>
  );
}

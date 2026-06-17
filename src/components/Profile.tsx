import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth, fetchApi } from '../lib/api';
import { motion } from 'motion/react';
import { ArrowLeft, Clock, Zap, Target, Star, Shield, Play, Trophy } from 'lucide-react';

const STATS_META: any = {
  strength: { icon: '🏋️', color: 'text-ascent-2', barColor: 'bg-ascent-2' },
  intelligence: { icon: '📖', color: 'text-indigo-400', barColor: 'bg-indigo-500' },
  discipline: { icon: '✅', color: 'text-emerald-400', barColor: 'bg-emerald-500' },
  endurance: { icon: '🔥', color: 'text-peril', barColor: 'bg-peril' },
  wealth: { icon: '💰', color: 'text-gold', barColor: 'bg-gold' },
  aura: { icon: '✦', color: 'text-purple-400', barColor: 'bg-purple-500' }
};

export default function Profile() {
  const { user, stats, achievements, loading } = useAuth();
  const navigate = useNavigate();
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    if (!loading && !user) navigate('/auth');
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchApi('/history').then(setHistory).catch(console.error);
    }
  }, [user]);

  if (loading || !user) return <div className="min-h-screen flex items-center justify-center font-mono text-sm text-fog bg-void">Loading...</div>;

  return (
    <div className="bg-void text-bone font-sans flex flex-col min-h-screen overflow-x-hidden">
      <div className="border-b border-line bg-void/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/dashboard" className="p-1 hover:bg-white/5 rounded text-fog hover:text-white transition-colors border border-transparent hover:border-white/10">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <span className="font-black uppercase tracking-widest text-lg">Character Profile</span>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8 w-full grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Identity & Rank */}
        <div className="md:col-span-1 space-y-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-slate-2 border border-line rounded-2xl p-6 text-center shadow-lg relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-ascent-2 via-gold to-ascent-2"></div>
            
            <div className="w-32 h-32 mx-auto bg-void border-4 border-line rounded-full flex items-center justify-center mb-6 shadow-inner relative mt-4">
               <span className="text-5xl font-black uppercase text-white">{user.username[0]}</span>
               <div className="absolute -bottom-3 bg-ascent-2 text-void text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border-2 border-void">
                 Level {user.level}
               </div>
            </div>
            
            <h1 className="text-3xl font-black italic mt-2 text-white">{user.username}</h1>
            <p className="text-sm text-fog uppercase tracking-widest font-bold mb-4 font-mono">{user.class} Path</p>
            
            <div className="bg-void rounded-xl border border-line p-4 mt-6">
              <div className="text-[10px] font-mono text-fog uppercase mb-1 font-bold">Current Rank</div>
              <div className="text-4xl font-black italic text-gold">{user.rank}</div>
            </div>
          </motion.div>

          {/* Core Stats overview */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-slate-2 border border-line rounded-2xl p-6 shadow-lg">
            <h3 className="text-xs font-black uppercase tracking-widest text-ascent-2 mb-6">Attribute Distribution</h3>
            <div className="space-y-4">
              {stats && Object.entries(STATS_META).map(([key, meta]: any) => {
                const statVal = stats[key] || 0;
                const statLvl = Math.floor(statVal / 10) || 1;
                const progress = (statVal % 10) / 10 * 100;
                return (
                  <div key={key}>
                    <div className="flex justify-between items-end mb-1">
                      <span className="text-xs font-mono uppercase text-fog flex items-center gap-2"><span className="text-sm">{meta.icon}</span> {key}</span>
                      <span className="text-xs font-bold text-white">LVL {statLvl}</span>
                    </div>
                    <div className="h-1.5 w-full bg-void rounded-full overflow-hidden border border-line">
                      <div className={`h-full ${meta.barColor} transition-all`} style={{ width: `${progress}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>

        {/* Details & History */}
        <div className="md:col-span-2 space-y-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-slate-2 border border-line p-4 rounded-xl flex flex-col items-center justify-center text-center shadow-lg">
              <Zap className="w-5 h-5 text-gold mb-2 opacity-80" />
              <div className="text-[10px] uppercase font-bold text-fog tracking-widest mb-1">Experience</div>
              <div className="font-mono text-lg font-bold text-white w-full truncate">{user.xp.toLocaleString()}</div>
            </div>
            <div className="bg-slate-2 border border-line p-4 rounded-xl flex flex-col items-center justify-center text-center shadow-lg">
              <Target className="w-5 h-5 text-ascent-2 mb-2 opacity-80" />
              <div className="text-[10px] uppercase font-bold text-fog tracking-widest mb-1">Current Streak</div>
              <div className="font-mono text-lg font-bold text-white">{user.current_streak}</div>
            </div>
            <div className="bg-slate-2 border border-line p-4 rounded-xl flex flex-col items-center justify-center text-center shadow-lg">
              <Star className="w-5 h-5 text-green-500 mb-2 opacity-80" />
              <div className="text-[10px] uppercase font-bold text-fog tracking-widest mb-1">Best Streak</div>
              <div className="font-mono text-lg font-bold text-white">{user.best_streak || 0}</div>
            </div>
            <div className="bg-slate-2 border border-line p-4 rounded-xl flex flex-col items-center justify-center text-center shadow-lg">
              <Clock className="w-5 h-5 text-indigo-400 mb-2 opacity-80" />
              <div className="text-[10px] uppercase font-bold text-fog tracking-widest mb-1">Join Date</div>
              <div className="font-mono text-xs font-bold text-white mt-1 w-full truncate border-t border-transparent pt-1">
                {new Date(user.id).toLocaleDateString() === 'Invalid Date' ? 'ACTIVE' : new Date(user.id).toLocaleDateString()}
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-slate-2 border border-line rounded-2xl shadow-lg overflow-hidden flex flex-col h-[500px] mb-6">
            <div className="p-6 border-b border-line flex items-center justify-between bg-white/5">
              <h3 className="text-sm font-black uppercase tracking-widest flex items-center gap-2"><Trophy className="w-4 h-4 text-gold"/> Achievements</h3>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {achievements?.map((a: any) => (
                  <div key={a.id} className={`p-4 border rounded-xl flex items-start gap-4 transition-all ${a.unlocked ? 'bg-ascent-2/5 border-ascent-2/30' : 'bg-void/50 border-line/50 opacity-60 grayscale'}`}>
                     <div className="text-3xl">{a.badge_icon}</div>
                     <div>
                       <div className={`font-bold text-sm ${a.unlocked ? 'text-white' : 'text-fog'}`}>{a.title}</div>
                       <div className="text-xs text-fog max-w-[200px]">{a.description}</div>
                     </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-slate-2 border border-line rounded-2xl shadow-lg overflow-hidden flex flex-col h-[500px]">
            <div className="p-6 border-b border-line flex items-center justify-between bg-white/5">
              <h3 className="text-sm font-black uppercase tracking-widest flex items-center gap-2"><Play className="w-4 h-4 text-ascent-2"/> Recent Activity</h3>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2">
              {history.length > 0 ? (
                <div className="space-y-1">
                  {history.map((event: any) => (
                    <div key={event.id} className="flex items-center gap-4 p-4 hover:bg-white/5 rounded-xl transition-colors border border-transparent hover:border-white/5">
                      <div className="w-10 h-10 rounded bg-ascent-2/10 border border-ascent-2/20 flex items-center justify-center text-ascent-2 font-black italic">
                        {event.amount > 0 ? '+' : ''}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-sm text-white truncate flex items-center gap-2">
                          <span className="text-gold font-mono uppercase bg-gold/10 px-2 py-0.5 rounded text-[10px]">+{event.amount} XP</span>
                          {event.reason.replace(/_/g, ' ')}
                        </div>
                        <div className="text-xs text-fog font-mono mt-1 opacity-70">
                          {new Date(event.created_at).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-fog font-mono text-sm opacity-50 p-6 text-center">
                  <Shield className="w-12 h-12 mb-4 opacity-50" />
                  <p>No activity recorded yet.</p>
                  <p className="mt-2 text-xs">Complete missions to log experience.</p>
                </div>
              )}
            </div>
          </motion.div>
          
        </div>
      </div>
    </div>
  );
}

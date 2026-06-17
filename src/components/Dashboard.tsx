import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { fetchApi, useAuth, clearToken } from '../lib/api';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut, Activity, Flame } from 'lucide-react';

const STATS_META: any = {
  strength: { icon: '🏋️', color: 'text-ascent-2', bgColor: 'bg-ascent-2' },
  intelligence: { icon: '📖', color: 'text-indigo-400', bgColor: 'bg-indigo-500' },
  discipline: { icon: '✅', color: 'text-emerald-400', bgColor: 'bg-emerald-500' },
  endurance: { icon: '🔥', color: 'text-peril', bgColor: 'bg-peril' },
  wealth: { icon: '💰', color: 'text-gold', bgColor: 'bg-gold' },
  aura: { icon: '✦', color: 'text-purple-400', bgColor: 'bg-purple-500' }
};

export default function Dashboard() {
  const { user, stats, hasOnboarded, aiFeedback, loading } = useAuth();
  const navigate = useNavigate();
  
  const [missions, setMissions] = useState<any[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [sortMode, setSortMode] = useState('xp');
  
  const [levelUpEvent, setLevelUpEvent] = useState<any>(null);

  const [pendingMissionId, setPendingMissionId] = useState<string | null>(null);
  const [proofText, setProofText] = useState("");
  const [proofImage, setProofImage] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) navigate('/auth');
    if (!loading && user && hasOnboarded === false) navigate('/onboarding');
  }, [loading, user, hasOnboarded, navigate]);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    try {
      const [m, l] = await Promise.all([
        fetchApi('/missions/today'),
        fetchApi(`/leaderboard?sort=${sortMode}`)
      ]);
      setMissions(m);
      setLeaderboard(l);
    } catch {}
  };

  useEffect(() => {
    if (user) {
      fetchApi(`/leaderboard?sort=${sortMode}`).then(setLeaderboard);
    }
  }, [sortMode]);

  const handleCompletePrompt = (umId: string) => {
    setPendingMissionId(umId);
    setProofText("");
    setProofImage(null);
  };

  const handleImageUpload = (e: any) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProofImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const submitCompletion = async () => {
    if (!pendingMissionId || (!proofText.trim() && !proofImage)) return;
    const umId = pendingMissionId;
    
    // Optimistic UI for checkbox 
    setMissions(prev => prev.map(m => m.user_mission_id === umId ? { ...m, completed: 1 } : m));
    setPendingMissionId(null);
    
    try {
      const res = await fetchApi('/missions/complete', {
        method: 'POST',
        body: JSON.stringify({ user_mission_id: umId, proof_text: proofText, proof_image: proofImage })
      });
      setLevelUpEvent(res);
      // Reload stats after closing overlay, or we can just optimistically update. 
    } catch(err) {
      setMissions(prev => prev.map(m => m.user_mission_id === umId ? { ...m, completed: 0 } : m));
    }
  };

  if (loading || !user) return <div className="min-h-screen flex items-center justify-center font-mono text-sm text-fog bg-void">Loading...</div>;

  const required = missions.filter(m => m.is_required);
  const optional = missions.filter(m => !m.is_required);

  const handleSignOut = () => {
    clearToken();
    window.location.href = '/';
  }

  return (
    <div className="bg-void text-bone font-sans flex flex-col min-h-screen overflow-x-hidden">
      {/* Top Navigation Bar */}
      <header className="px-4 lg:px-6 py-4 border-b border-line flex items-center justify-between bg-void">
        <div className="flex items-center gap-6">
          <div className="w-9 h-9 bg-ascent-2 rounded transform rotate-45 flex items-center justify-center shadow-lg shadow-ascent-2/20">
            <span className="font-black text-xl italic text-void transform -rotate-45">A</span>
          </div>
          <h1 className="hidden sm:block text-2xl font-black tracking-[0.3em] uppercase text-white -mr-[0.3em]">ASCEND</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block flex flex-col items-end">
             <div className="text-sm font-bold text-white uppercase tracking-wider">{user.username}</div>
             <div className="text-[10px] text-ascent-2 font-bold font-mono py-0.5 uppercase tracking-widest">
                LEVEL {user.level} &bull; {user.class}
             </div>
          </div>
          <button className="w-10 h-10 border border-line rounded flex items-center justify-center text-fog hover:text-white hover:border-fog transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
          </button>
          <div className="w-10 h-10 rounded-full bg-slate-2 border border-line flex items-center justify-center font-bold text-white uppercase ml-1">
            {user.username[0]}
          </div>
        </div>
      </header>

      {/* Main Interface */}
      <main className="flex-1 flex flex-col xl:flex-row p-4 lg:p-6 gap-6 max-w-[1400px] w-full mx-auto pb-20">
        
        {/* Left Column: Character Stats & Rank */}
        <section className="w-full xl:w-80 flex flex-col gap-6">
          <div className="bg-slate-2 border border-line p-6 rounded-2xl shadow-lg relative overflow-hidden">
            <h3 className="text-xs font-black uppercase text-ascent tracking-widest mb-1 shadow-sm">Archetype Profile</h3>
            <h2 className="text-4xl font-sans italic text-white mb-2">{user.username}</h2>
            <p className="text-sm text-fog mb-8">Class: <span className="capitalize">{user.class}</span></p>

            <div className="absolute top-4 right-4 text-[120px] font-black italic text-white/5 leading-none select-none pointer-events-none">
              {user.rank}
            </div>

            <div className="flex flex-col items-center justify-center gap-4 text-center py-6 mb-6">
              <div className="w-40 h-40 rounded-full border-2 border-line flex items-center justify-center p-2 relative">
                <div className="absolute inset-0 rounded-full border-4 border-ascent/60 rounded-full border-l-transparent animate-spin-slow"></div>
                <div className="w-full h-full bg-void rounded-full flex items-center justify-center">
                   <span className="text-6xl font-black italic text-white transform -skew-x-6">{user.rank}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-8">
               <div className="bg-void border border-line rounded-xl p-4 flex flex-col">
                  <span className="text-[10px] text-fog uppercase font-bold tracking-widest mb-2">Current XP</span>
                  <div className="text-lg font-mono text-white mb-2">{user.xp.toLocaleString()} <span className="text-fog">/ {user.nextLevelXp?.toLocaleString()}</span></div>
                  <div className="h-1 w-full bg-line rounded-full overflow-hidden mt-auto">
                    <div className="h-full bg-ascent-2 transition-all" style={{ width: `${Math.min(100, Math.max(0, (user.xpInCurrentLevel / user.xpToNextLevel) * 100))}%` }}></div>
                  </div>
               </div>
               <div className="bg-void border border-line rounded-xl p-4 flex flex-col">
                  <span className="text-[10px] text-fog uppercase font-bold tracking-widest mb-2">Daily Streak</span>
                  <div className="text-lg font-mono text-ascent-2 mb-2">{user.current_streak} DAYS</div>
                  <div className="text-xs text-green-500 mt-auto font-mono">BEST: {user.best_streak || 0}</div>
               </div>
            </div>

            <h3 className="text-xs font-black uppercase text-ascent tracking-widest mb-4">Core Attributes</h3>
            <div className="space-y-4">
               {stats && Object.entries(STATS_META).map(([key, meta]: any) => (
                 <div key={key} className="flex justify-between items-center text-sm font-mono uppercase text-fog">
                   <span>{key}</span>
                   <span className="text-white">LVL {Math.floor(stats[key] / 10) || 1}</span>
                 </div>
               ))}
            </div>
          </div>
        </section>

        {/* Middle Column: Daily Missions */}
        <section className="flex-1 flex flex-col gap-6">
          {aiFeedback && (
            <div className="bg-ascent-2/10 border border-ascent-2/30 p-4 rounded-xl flex items-start gap-4 animate-fade-in">
              <div className="w-8 h-8 rounded-full bg-ascent-2/20 flex items-center justify-center shrink-0">
                🤖
              </div>
              <div>
                 <h3 className="text-[10px] font-black uppercase text-ascent-2 tracking-widest mb-1">AI Coach</h3>
                 <p className="text-sm text-bone font-mono">{aiFeedback}</p>
              </div>
            </div>
          )}

          <div className="bg-slate-2/50 backdrop-blur-md border border-ascent-2/30 px-5 py-6 lg:p-6 rounded-xl relative shadow-[0_0_30px_rgba(34,211,238,0.05)] flex-1 overflow-hidden">
            <div className="absolute top-0 right-0 p-4">
              <div className="text-[10px] bg-ascent-2/10 text-ascent-2 px-2 py-1 rounded border border-ascent-2/20 font-mono font-bold uppercase hidden sm:block">
                Assigned
              </div>
            </div>
            
            <div className="mb-8 text-center sm:text-left">
              <h2 className="text-xl lg:text-2xl font-black uppercase tracking-widest mb-1 text-white">Daily Quest</h2>
              <div className="text-xs font-mono font-bold uppercase tracking-widest text-peril mb-2 animate-pulse mt-2">
                CAUTION!
              </div>
              <p className="text-[10px] font-mono uppercase text-fog tracking-wider">
                If daily quest remains incomplete,<br className="sm:hidden" /> penalties will be given accordingly.
              </p>
            </div>
            
            <div className="space-y-3 relative z-10 w-full xl:w-[95%]">
              {required.map(m => <MissionRow key={m.user_mission_id} m={m} onComplete={handleCompletePrompt} />)}
              {optional.map(m => <MissionRow key={m.user_mission_id} m={m} onComplete={handleCompletePrompt} />)}
              {missions.length === 0 && <div className="text-xs text-ascent-2 font-mono p-4 border border-ascent-2/20 bg-ascent-2/5 rounded">All daily quests cleared. Rest well, player.</div>}
            </div>
            
            <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 text-9xl text-ascent-2/5 font-black uppercase blur-sm pointer-events-none select-none">
              QUEST
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-slate-2 border border-line p-5 rounded-xl shadow-lg">
              <h3 className="text-xs font-black uppercase text-fog mb-4 tracking-widest">Platform Info</h3>
              <div className="space-y-2">
                <Link to="/history" className="flex justify-between border-b border-white/5 pb-2 hover:bg-white/5 rounded px-2 -mx-2 transition-colors">
                  <span className="text-[10px] text-fog font-mono">XP HISTORY</span>
                  <span className="text-[10px] font-bold text-ascent-2 uppercase">&rarr; View Log</span>
                </Link>
                <Link to="/profile" className="flex justify-between border-b border-white/5 pb-2 hover:bg-white/5 rounded px-2 -mx-2 transition-colors">
                  <span className="text-[10px] text-fog font-mono">PRIVACY & TERMS</span>
                  <span className="text-[10px] font-bold text-ascent-2 uppercase">&rarr; Read</span>
                </Link>
                {user.is_admin === 1 && (
                  <Link to="/admin" className="flex justify-between border-b border-white/5 pb-2 hover:bg-white/5 rounded px-2 -mx-2 transition-colors">
                    <span className="text-[10px] text-fog font-mono">ADMIN DASHBOARD</span>
                    <span className="text-[10px] font-bold text-gold uppercase">&rarr; Enter</span>
                  </Link>
                )}
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-ascent-2/20 to-transparent border border-ascent-2/30 p-5 rounded-xl shadow-lg flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-black uppercase text-ascent mb-2 tracking-widest">System Connection</h3>
                <div className="text-[10px] font-mono text-fog mb-4">Sync ID: {user.id.split('-')[0].toUpperCase()}</div>
              </div>
              <button onClick={handleSignOut} className="bg-black/20 hover:bg-black/40 border border-white/10 px-4 py-3 rounded font-bold text-[10px] uppercase transition-colors w-full text-center">
                Sign Out
              </button>
            </div>
          </div>
        </section>

        {/* Right Column: Level & Leaderboard */}
        <section className="w-full xl:w-72 flex flex-col gap-6">
          <div className="bg-slate-2/80 backdrop-blur-md border border-ascent-2/20 p-6 rounded-xl shadow-[0_0_20px_rgba(34,211,238,0.03)] relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-ascent-2/5 to-transparent pointer-events-none"></div>
            
            <h3 className="text-[10px] font-black uppercase text-ascent-2 mb-6 tracking-widest relative z-10">System Rank Info</h3>
            
            <div className="text-center mb-6 relative z-10">
              <div className="inline-block relative">
                 <svg className="w-32 h-32 -rotate-90 transform">
                   <circle cx="64" cy="64" r="60" stroke="rgba(255,255,255,0.1)" strokeWidth="4" fill="none" />
                   <circle cx="64" cy="64" r="60" stroke="#22d3ee" strokeWidth="4" fill="none" strokeDasharray="377" strokeDashoffset={377 - (377 * Math.min(100, Math.max(0, (user.xpInCurrentLevel / user.xpToNextLevel) * 100))) / 100} className="transition-all duration-1000" />
                 </svg>
                 <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-4xl font-black text-white">{user.level}</span>
                 </div>
              </div>
              <div className="text-[10px] font-bold text-ascent-2 uppercase mt-2">Level Sync</div>
            </div>
            
            <div className="flex justify-between items-end border-b border-white/10 pb-2 relative z-10">
              <div className="flex flex-col">
                 <span className="text-[10px] font-mono text-fog uppercase">Remaining XP</span>
                 <span className="text-sm font-bold text-white">{((user.nextLevelXp || 0) - user.xp).toLocaleString()} <span className="text-xs text-ascent-2">to Level {user.level + 1}</span></span>
              </div>
              <div className="text-right">
                 <span className="text-[10px] font-mono text-gold uppercase">{user.xp.toLocaleString()} Total</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-2 border border-line p-5 rounded-xl flex-1 shadow-lg flex flex-col">
            <h3 className="text-xs font-black uppercase text-fog mb-4 tracking-widest">Global Leaderboard</h3>
            <div className="flex gap-1 mb-5">
              {['xp', 'level', 'streak', 'aura'].map(s => (
                <button 
                  key={s}
                  onClick={() => setSortMode(s)}
                  className={`text-[10px] uppercase font-bold px-3 py-1.5 rounded transition-all ${sortMode === s ? 'bg-ascent-2 text-void' : 'bg-white/5 text-fog hover:bg-white/10 hover:text-white'}`}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="space-y-3 overflow-y-auto pr-1">
              {leaderboard.slice(0, 10).map((u, i) => (
                <div key={u.user_id} className={`flex items-center gap-3 rounded-lg ${u.user_id === user.id ? 'bg-ascent-2/10 -mx-3 px-3 py-2 border border-ascent-2/20' : 'box-border border border-transparent py-1'}`}>
                  <span className={`text-xs font-mono w-4 ${u.user_id === user.id ? 'text-ascent-2 font-bold' : 'text-fog'}`}>
                    {String(i+1).padStart(2, '0')}
                  </span>
                  <div className={`w-8 h-8 rounded-full border flex items-center justify-center font-bold text-xs uppercase ${u.user_id === user.id ? 'bg-ascent-2/20 border-ascent-2/30 text-ascent-2' : 'bg-white/5 border-white/10 text-fog'}`}>
                    {u.username[0]}
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <div className="text-xs font-bold truncate">{u.username}</div>
                    <div className="text-[10px] font-mono mt-0.5 text-gold">
                      {sortMode === 'xp' ? u.xp.toLocaleString() + ' XP' : sortMode === 'level' ? `Level ${u.level}` : sortMode === 'aura' ? `${u.aura || 0} Aura` : `${u.current_streak} Streak`}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* System Status Bar */}
      <footer className="h-8 bg-black border-t border-line flex items-center justify-between px-6 mt-auto">
        <div className="flex gap-6">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
            <span className="text-[10px] font-mono text-fog uppercase">Server: Online</span>
          </div>
        </div>
        <div className="text-[10px] font-mono text-slate-600 uppercase">
          Ascend V1.0 Platform Ready
        </div>
      </footer>

      {/* Proof Modal */}
      <AnimatePresence>
        {pendingMissionId && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#0a0a0c]/90 backdrop-blur-md flex items-center justify-center z-50 p-4"
            onClick={() => setPendingMissionId(null)}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              onClick={e => e.stopPropagation()}
              className="bg-slate-2 border border-line p-6 text-left max-w-md w-full relative overflow-hidden rounded-2xl shadow-2xl"
            >
              <h2 className="text-xl font-black uppercase text-white mb-2">Claim Mission</h2>
              <p className="text-xs text-fog font-mono mb-4">You must provide proof of completion. Write a short log, link to a screenshot, or describe what you did.</p>
              
              <textarea 
                value={proofText}
                onChange={e => setProofText(e.target.value)}
                placeholder="Log your proof here... or attach an image below"
                className="w-full bg-void border border-line rounded p-3 text-sm text-white font-mono placeholder:text-fog/50 focus:border-ascent-2 outline-none resize-none h-24 mb-3"
              ></textarea>

              <div className="mb-4">
                <input 
                  type="file" 
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="proof-image-upload"
                />
                <label 
                  htmlFor="proof-image-upload"
                  className="cursor-pointer flex items-center justify-center border border-dashed border-white/20 hover:border-ascent-2 rounded p-4 transition-colors"
                >
                  {proofImage ? (
                     <div className="relative w-full h-32">
                       <img src={proofImage} className="w-full h-full object-cover rounded" alt="Proof" />
                       <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                          <span className="text-xs uppercase font-bold text-white">Change Image</span>
                       </div>
                     </div>
                  ) : (
                     <span className="text-xs font-mono uppercase text-fog hover:text-white transition-colors">
                        📷 Browse in your device
                     </span>
                  )}
                </label>
              </div>
              
              <div className="flex gap-3 mt-4">
                <button 
                  onClick={() => setPendingMissionId(null)}
                  className="flex-1 bg-white/5 hover:bg-white/10 px-4 py-3 rounded text-[10px] font-black uppercase text-fog transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={submitCompletion}
                  disabled={!proofText.trim() && !proofImage}
                  className="flex-1 bg-ascent-2 hover:bg-ascent px-4 py-3 rounded text-[10px] font-black uppercase text-void transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Submit Proof
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Level Up Overlay */}
      <AnimatePresence>
        {levelUpEvent && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-void/95 backdrop-blur-md flex items-center justify-center z-50 p-4"
            onClick={() => { setLevelUpEvent(null); window.location.reload(); }}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
              onClick={e => e.stopPropagation()}
              className="bg-void border-2 border-ascent-2/60 p-8 text-center max-w-sm w-full mx-auto relative overflow-hidden rounded-xl shadow-[0_0_50px_rgba(34,211,238,0.2)]"
            >
              <div className="absolute inset-0 bg-gradient-to-b from-ascent-2/10 to-transparent opacity-50"></div>
              <div className="relative z-10">
                <div className="font-mono text-ascent-2 text-2xl mb-6 flex items-center justify-center gap-3">
                   <div className="w-8 h-8 rounded-full border-2 border-ascent-2 flex items-center justify-center text-sm font-bold">!</div>
                   <span className="font-sans font-bold tracking-widest text-white uppercase">System</span>
                </div>
                
                {levelUpEvent.ranked_up ? (
                  <>
                    <h2 className="text-2xl font-bold leading-relaxed text-white">Congratulations<br/>You have reached<br/><span className="text-ascent-2">{levelUpEvent.new_rank}</span>!</h2>
                  </>
                ) : levelUpEvent.leveled_up ? (
                  <>
                    <h2 className="text-2xl font-bold leading-relaxed text-white">Congratulations<br/>You leveled up to<br/><span className="text-ascent-2">Level {levelUpEvent.new_level}</span>!</h2>
                  </>
                ) : (
                  <>
                    <h2 className="text-2xl font-bold leading-relaxed text-white">Quest Completed<br/><span className="text-gold">+{levelUpEvent.xp_awarded} XP</span></h2>
                  </>
                )}
                
                {levelUpEvent.new_streak > 1 && (
                  <div className="mt-8 flex justify-center">
                    <p className="text-sm font-bold text-white uppercase tracking-wider">
                      Current Streak: <span className="text-ascent-2">{levelUpEvent.new_streak} Days</span>
                    </p>
                  </div>
                )}
                
                <button 
                  onClick={() => { setLevelUpEvent(null); window.location.reload(); }}
                  className="w-full mt-8 border-2 border-ascent-2 text-ascent-2 hover:bg-ascent-2 hover:text-void px-4 py-3 font-bold uppercase tracking-widest transition-colors font-mono rounded"
                >
                  Confirm
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MissionRow({ m, onComplete }: { m: any, onComplete: (id:string)=>void, key?: any }) {
  const meta: any = STATS_META[m.stat_target] || { icon: '🎯', color: 'text-ascent-2', bgColor: 'bg-ascent-2/20' };

  if (m.completed === 1) {
    return (
      <div className="group bg-slate-1/80 border border-white/5 rounded-lg p-4 flex flex-col transition-all cursor-default relative overflow-hidden backdrop-blur-sm mb-3">
        <div className={`flex items-center justify-between transition-all opacity-50 grayscale hover:grayscale-0 ${(m.proof_text || m.proof_image) ? 'pb-3 mb-3 border-b border-white/5' : ''}`}>
          <div className="flex items-center gap-4 pl-2">
            <div className="w-10 h-10 rounded bg-green-500/20 flex items-center justify-center text-green-500 border border-green-500/30 text-xl font-bold">✓</div>
            <div>
              {m.is_required && <span className="text-[8px] font-mono font-bold uppercase tracking-widest text-fog bg-white/10 px-1 rounded mb-1 inline-block">Required</span>}
              <h4 className="font-bold text-sm line-through decoration-white/30 text-fog">{m.title}</h4>
              <p className="text-xs text-slate-500 max-w-sm">{m.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-right">
            <div>
              <div className="text-green-500 font-mono font-bold text-[10px] tracking-widest">OBTAINED</div>
              <div className={`text-[10px] uppercase font-bold text-slate-500`}>+{m.stat_amount} {m.stat_target.substring(0,3)}</div>
            </div>
            <div className="w-[84px] hidden sm:block"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group bg-slate-1/90 hover:bg-slate-2 border border-ascent-2/10 hover:border-ascent-2/30 rounded-lg p-4 flex items-center justify-between transition-all backdrop-blur-sm relative overflow-hidden mb-3">
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-ascent-2/50 group-hover:bg-ascent-2 transition-colors"></div>
      <div className="flex items-center gap-4 pl-2">
        <div className={`w-10 h-10 rounded flex items-center justify-center text-xl border ${meta.bgColor.replace('bg-', 'bg-').replace('400', '400/20').replace('500', '500/20')} ${meta.color} ${meta.bgColor.replace('bg-', 'border-').replace('400', '400/30').replace('500', '500/30')}`}>
          {meta.icon}
        </div>
        <div>
           {m.is_required && <span className="text-[8px] font-mono font-bold uppercase tracking-widest text-peril bg-peril/10 px-1 rounded mb-1 inline-block">Required</span>}
          <h4 className="font-bold text-sm text-bone">{m.title}</h4>
          <p className="text-[10px] text-fog max-w-sm italic">{m.description}</p>
        </div>
      </div>
      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-4 text-right pr-2">
        <div>
          <div className="text-gold font-mono font-bold text-[10px] sm:text-xs tracking-wider">Reward: {m.xp_reward} XP</div>
          <div className={`${meta.color} text-[10px] uppercase font-bold tracking-widest`}>+{m.stat_amount} {m.stat_target.substring(0,3)}</div>
        </div>
        <button 
          onClick={() => onComplete(m.user_mission_id)}
          className="bg-transparent border border-ascent-2/50 hover:bg-ascent-2/20 text-ascent-2 px-4 sm:px-6 py-2 rounded font-black text-[10px] uppercase tracking-widest transition-colors shadow-[0_0_10px_rgba(34,211,238,0.1)]"
        >
          FINISH
        </button>
      </div>
    </div>
  );
}

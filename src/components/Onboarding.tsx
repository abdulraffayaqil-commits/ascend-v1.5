import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchApi, useAuth } from '../lib/api';
import { motion } from 'motion/react';

const CLASSES = [
  { id: 'wealthy', label: 'Wealthy', tag: 'Make Money', color: 'text-gold', bg: 'bg-gold/10', desc: 'Build money-making ability, communication, leadership, and sales.' },
  { id: 'physical', label: 'Physical Strength', tag: 'Build Muscle', color: 'text-peril', bg: 'bg-peril/10', desc: 'Muscle, strength, aesthetics, and health.' },
  { id: 'fighter', label: 'Fighter', tag: 'Learn Fighting', color: 'text-red-500', bg: 'bg-red-500/10', desc: 'Combat ability, speed, power, reaction, and toughness.' },
  { id: 'scholar', label: 'Scholar', tag: 'Become Smarter', color: 'text-ascent-2', bg: 'bg-ascent-2/10', desc: 'Knowledge mastery, focus, and memory.' },
  { id: 'tech', label: 'Tech Engineer', tag: 'Become a Programmer', color: 'text-indigo-400', bg: 'bg-indigo-400/10', desc: 'Become a developer, engineer, and system thinker.' },
  { id: 'jack', label: 'Jack of All Trades', tag: 'Balanced Growth', color: 'text-ascent', bg: 'bg-ascent/10', desc: 'Balanced development across all areas.' }
];

const PHYSIQUE_ARCHETYPES = [
  { id: 'goku', name: 'Goku', desc: 'Saiyan Limit Break', style: 'High-volume endurance + explosive bodyweight' },
  { id: 'toji', name: 'Toji', desc: 'Assassin Physical Control', style: 'Strength + precision + control' },
  { id: 'garou', name: 'Garou', desc: 'Human Monster Evolution', style: 'Aggressive combat conditioning' },
  { id: 'zoro', name: 'Zoro', desc: 'Sword Master Discipline', style: 'Discipline + strength + balance' },
  { id: 'baki', name: 'Baki', desc: 'Underground Peak Human', style: 'Mixed martial conditioning + chaos' }
];

export default function Onboarding() {
  const { user, hasOnboarded, loading } = useAuth();
  const navigate = useNavigate();
  
  const [step, setStep] = useState(0);
  const [selectedClass, setSelectedClass] = useState('');
  const [username, setUsername] = useState('');
  
  // AI Profile Data
  const [intent, setIntent] = useState('');
  const [goal, setGoal] = useState('');
  const [subGoal, setSubGoal] = useState('');
  const [constraints, setConstraints] = useState('');
  
  const [experience, setExperience] = useState('Beginner');
  
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) navigate('/auth');
    if (!loading && hasOnboarded) navigate('/dashboard');
  }, [user, hasOnboarded, loading, navigate]);

  const handleSubmit = async () => {
    if (!username || username.length < 3) return setError('Username must be 3+ characters');
    if (!selectedClass) return setError('Select a class');
    
    setBusy(true);
    setError('');
    try {
      await fetchApi('/onboarding', {
        method: 'POST',
        body: JSON.stringify({
          username, preferredClass: selectedClass, experience,
          intent, goal, subGoal, constraints
        })
      });
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const currentClassData = CLASSES.find(c => c.id === selectedClass);

  if (loading) return null;

  return (
    <div className="min-h-screen px-4 py-12 flex items-center justify-center">
      <motion.div 
        key={step}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="w-full max-w-2xl"
      >
        {step > 0 && step < 6 && (
          <div className="text-center mb-12">
            <h1 className="text-4xl sm:text-5xl font-black uppercase tracking-widest text-white mb-4">
              System Initialization
            </h1>
            <p className="font-mono text-[10px] text-ascent-2 tracking-[0.2em] uppercase">
              Establish Your Identity
            </p>
          </div>
        )}

        {error && (
          <div className="mb-8 px-4 py-3 rounded text-[10px] font-mono bg-peril/10 text-peril border border-peril/30 text-center uppercase tracking-widest">
            {error}
          </div>
        )}

        {step === 0 && (
          <div className="bg-void border-2 border-ascent-2/60 rounded-xl p-8 text-center max-w-sm mx-auto shadow-[0_0_50px_rgba(34,211,238,0.2)] relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-ascent-2/10 to-transparent pointer-events-none"></div>
            
            <div className="font-mono text-ascent-2 text-2xl mb-6 flex items-center justify-center gap-3 relative z-10">
               <div className="w-8 h-8 rounded-full border-2 border-ascent-2 flex items-center justify-center text-sm font-bold">!</div>
               <span className="font-sans font-bold tracking-widest text-white uppercase">Notification</span>
            </div>
            
            <div className="relative z-10">
              <p className="text-white text-base mb-10 font-bold leading-relaxed">
                You have acquired the qualifications to be a 'Player' and change your life.<br /><br />
                Will you accept?
              </p>
              <div className="space-y-3">
                <button 
                  onClick={() => setStep(1)}
                  className="w-full py-4 text-void bg-ascent-2 hover:bg-ascent-2/90 font-bold uppercase tracking-widest transition-colors rounded"
                >
                  I Accept
                </button>
                <button 
                  className="w-full py-4 text-fog bg-white/5 border border-white/10 opacity-50 cursor-not-allowed font-bold uppercase tracking-widest rounded"
                >
                  Decline
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <div className="text-left">
               <label className="block text-[10px] uppercase font-black tracking-widest text-fog mb-3">Target Username</label>
               <input 
                 autoFocus
                 value={username} onChange={e=>setUsername(e.target.value)}
                 className="w-full bg-void border border-ascent-2/30 rounded px-4 py-4 text-sm text-center text-white font-mono focus:outline-none focus:border-ascent-2 transition-colors mb-4 shadow-[inset_0_0_10px_rgba(34,211,238,0.05)]"
                 placeholder="ENTER NAME..."
               />
               <button 
                onClick={() => { if(username.length >= 3) setStep(2); else setError("Enter a valid name (3+ chars)") }}
                className="w-full py-4 rounded font-black text-xs uppercase tracking-widest bg-ascent-2/20 text-ascent-2 border border-ascent-2/50 hover:bg-ascent-2/30 transition-all shadow-[0_0_15px_rgba(34,211,238,0.1)]"
               >
                 Confirm Name
               </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 text-left">
            <label className="block text-[10px] uppercase font-black tracking-widest text-fog mb-3">Select Archetype</label>
            <div className="grid grid-cols-1 gap-3 mb-6">
              {CLASSES.map(c => (
                <div 
                  key={c.id}
                  onClick={() => setSelectedClass(c.id)}
                  className={`border p-4 cursor-pointer transition-all ${selectedClass === c.id ? 'border-ascent bg-ascent/5' : 'border-line bg-slate-2 hover:border-ascent/50'}`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 flex items-center justify-center flex-shrink-0 text-xl font-bold border border-white/10 ${c.bg} ${c.color}`}>
                      {c.label[0]}
                    </div>
                    <div>
                      <div className="font-black uppercase tracking-widest text-sm text-white">{c.label}</div>
                      <div className="font-mono text-[10px] tracking-widest uppercase text-fog mt-1">{c.tag}</div>
                    </div>
                  </div>
                  <p className="text-[10px] font-mono mt-3 text-fog uppercase leading-relaxed tracking-wider">{c.desc}</p>
                </div>
              ))}
            </div>
            <button 
              onClick={() => { if(selectedClass) setStep(3); else setError("Select a class first") }}
              className="w-full py-4 rounded font-black text-xs uppercase tracking-widest bg-ascent-2/20 text-ascent-2 border border-ascent-2/50 hover:bg-ascent-2/30 transition-all shadow-[0_0_15px_rgba(34,211,238,0.1)]"
            >
              Confirm Archetype
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6 text-left">
            <label className="block text-[10px] uppercase font-black tracking-widest text-fog mb-3">Identity Question</label>
            <p className="text-white text-lg font-bold mb-4">You selected {currentClassData?.label}. Can I ask why you chose this path?</p>
            <textarea 
               autoFocus
               value={intent} onChange={e=>setIntent(e.target.value)}
               className="w-full bg-void border border-line rounded px-4 py-4 text-sm text-white font-mono focus:outline-none focus:border-ascent mb-4 h-32"
               placeholder="I want to..."
            />
            <button 
              onClick={() => { if(intent.length >= 5) setStep(4); else setError("Please elaborate a bit more.") }}
              className="w-full py-4 mb-2 rounded font-black text-xs uppercase tracking-widest bg-ascent-2/20 text-ascent-2 border border-ascent-2/50 hover:bg-ascent-2/30 transition-all"
            >
              Continue
            </button>
            <button 
              onClick={() => setStep(2)}
              className="w-full py-4 rounded font-bold text-[10px] uppercase tracking-widest text-fog hover:text-white transition-colors"
            >
              Go Back
            </button>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6 text-left">
            <label className="block text-[10px] uppercase font-black tracking-widest text-fog mb-3">Goal Discovery</label>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-mono text-fog uppercase mb-2">
                  {selectedClass === 'physical' ? 'Choose Your Anime Physique Archetype:' :
                   selectedClass === 'scholar' ? 'What are you primarily studying right now?' :
                   selectedClass === 'wealthy' ? 'What is your primary goal? (job / business / freelancing)' :
                   selectedClass === 'tech' ? 'What do you want to build? (app / AI / web / game)' :
                   selectedClass === 'fighter' ? 'What is your goal? (self-defense / sport / discipline)' :
                   'What do you want to become overall?'}
                </label>
                {selectedClass === 'physical' ? (
                  <div className="grid grid-cols-1 gap-2 mt-2">
                    {PHYSIQUE_ARCHETYPES.map(arch => (
                       <div 
                         key={arch.id} 
                         onClick={() => setGoal(`${arch.name} - ${arch.desc} (${arch.style})`)}
                         className={`p-3 border rounded-xl cursor-pointer transition-colors ${goal.startsWith(arch.name) ? 'bg-peril/20 border-peril' : 'bg-void border-line hover:border-peril/50'}`}
                       >
                         <div className="font-bold text-white text-sm">{arch.name}</div>
                         <div className="text-[10px] text-fog">{arch.desc}</div>
                         <div className="text-[10px] text-peril mt-1">{arch.style}</div>
                       </div>
                    ))}
                  </div>
                ) : (
                  <input 
                    value={goal} onChange={e=>setGoal(e.target.value)}
                    className="w-full bg-void border border-line rounded px-4 py-4 text-sm font-mono text-white focus:outline-none focus:border-ascent"
                    placeholder="Your main objective..."
                  />
                )}
              </div>
              
              <div>
                <label className="block text-[10px] font-mono text-fog uppercase mb-2">
                  {selectedClass === 'physical' ? 'Do you have equipment? What is your current state?' :
                   selectedClass === 'scholar' ? 'What skills or subjects are you focusing on?' :
                   selectedClass === 'wealthy' ? 'What skill do you want to build?' :
                   selectedClass === 'tech' ? 'What is your current skill level?' :
                   selectedClass === 'fighter' ? 'Any prior martial arts experience?' :
                   'What are your immediate short-term objectives?'}
                </label>
                <input 
                  value={subGoal} onChange={e=>setSubGoal(e.target.value)}
                  className="w-full bg-void border border-line rounded px-4 py-4 text-sm font-mono text-white focus:outline-none focus:border-ascent"
                  placeholder="Elaborate..."
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-fog uppercase mb-2">
                  {selectedClass === 'physical' ? 'How many days a week can you train?' : 'Time availability and constraints?'}
                </label>
                <input 
                  value={constraints} onChange={e=>setConstraints(e.target.value)}
                  className="w-full bg-void border border-line rounded px-4 py-4 text-sm font-mono text-white focus:outline-none focus:border-ascent"
                  placeholder="e.g. 3 days a week, 1 hour..."
                />
              </div>

              <button 
                onClick={() => { if(goal && constraints) setStep(5); else setError("Please fill out your goals.") }}
                className="w-full py-4 mt-6 mb-2 rounded font-black text-xs uppercase tracking-widest bg-ascent-2/20 text-ascent-2 border border-ascent-2/50 hover:bg-ascent-2/30 transition-all"
              >
                Continue
              </button>
              <button 
                onClick={() => setStep(3)}
                className="w-full py-2 rounded font-bold text-[10px] uppercase tracking-widest text-fog hover:text-white transition-colors"
              >
                Go Back
              </button>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-6 text-left">
            <label className="block text-[10px] uppercase font-black tracking-widest text-fog mb-3">Calibrate Protocol</label>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-mono text-fog uppercase mb-2">Current Level</label>
                <select value={experience} onChange={e=>setExperience(e.target.value)} className="w-full bg-void border border-line rounded px-4 py-4 text-xs font-mono text-white uppercase tracking-widest focus:outline-none focus:border-ascent">
                  {['Beginner', 'Intermediate', 'Advanced'].map(o => <option key={o}>{o}</option>)}
                </select>
              </div>
              <button 
                onClick={() => {
                   setStep(6);
                   handleSubmit();
                }} disabled={busy}
                className="w-full py-4 mt-6 mb-2 rounded font-black text-xs uppercase tracking-widest bg-ascent-2/20 text-ascent-2 border border-ascent-2/50 hover:bg-ascent-2/30 transition-all disabled:opacity-50"
              >
                FINALIZE PROTOCOL
              </button>
              <button 
                onClick={() => setStep(2)} disabled={busy}
                className="w-full py-4 rounded font-bold text-[10px] uppercase tracking-widest text-fog hover:text-white transition-colors"
              >
                Go Back
              </button>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="bg-void border-2 border-ascent-2/60 rounded-xl p-8 text-center max-w-sm mx-auto shadow-[0_0_50px_rgba(34,211,238,0.2)] relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-ascent-2/10 to-transparent pointer-events-none"></div>
            
            <div className="relative z-10">
              <h2 className="text-white text-4xl font-black tracking-widest mb-2 uppercase">97%</h2>
              <p className="text-white text-base font-bold tracking-wide mb-6">We're creating a personal plan for you</p>
              
              <div className="h-1 bg-void w-full rounded overflow-hidden border border-ascent-2/20 mb-6">
                <motion.div 
                   initial={{ width: '0%' }}
                   animate={{ width: '97%' }}
                   transition={{ duration: 2, ease: "easeOut" }}
                   className="h-full bg-ascent-2 shadow-[0_0_10px_rgba(34,211,238,0.8)]"
                ></motion.div>
              </div>
              
              <p className="text-fog text-[10px] uppercase tracking-widest mb-6 font-mono opacity-80">
                [Generating your specific path...]
              </p>

              <div className="bg-slate-900/50 border border-ascent-2/20 rounded-xl p-5 text-left space-y-4 font-sans text-[12px] text-fog font-bold">
                <h4 className="text-center text-white mb-2 pb-2 border-b border-white/10 uppercase tracking-widest">Status</h4>
                <div className="flex justify-between items-center">
                   <span>Physical Attributes</span>
                   <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center text-void">✓</div>
                </div>
                <div className="flex justify-between items-center">
                   <span>Class Calibration</span>
                   <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center text-void">✓</div>
                </div>
                <div className="flex justify-between items-center">
                   <span>Power Analysis</span>
                   <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center text-void">✓</div>
                </div>
                <div className="flex justify-between items-center">
                   <span className="animate-pulse text-white">Generating Protocol...</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

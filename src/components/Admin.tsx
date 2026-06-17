import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { fetchApi, useAuth } from '../lib/api';
import { motion } from 'motion/react';
import { ArrowLeft, Users, Activity } from 'lucide-react';

export default function Admin() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    if (!loading && !user) navigate('/auth');
    if (!loading && user && user.is_admin !== 1) navigate('/dashboard');
    if (user && user.is_admin === 1) {
      fetchApi('/admin/stats').then(setStats);
    }
  }, [user, loading, navigate]);

  if (loading || !stats) return <div className="min-h-screen flex items-center justify-center font-mono text-sm text-fog">Loading...</div>;

  return (
    <div className="min-h-screen pb-20">
      <div className="border-b border-line bg-void/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link to="/dashboard" className="p-1 hover:bg-white/5 rounded text-fog hover:text-bone transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <span className="font-bold tracking-tight text-lg">Admin Dashboard</span>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="panel p-6 border border-line bg-void/50 rounded-xl">
            <div className="flex items-center gap-3 mb-2 text-gold">
               <Users className="w-5 h-5" />
               <span className="font-mono text-xs tracking-widest">TOTAL USERS</span>
            </div>
            <div className="text-4xl font-bold font-mono">{stats.total_users}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="panel p-6 border border-line bg-void/50 rounded-xl">
            <div className="flex items-center gap-3 mb-2 text-ascent-2">
               <Activity className="w-5 h-5" />
               <span className="font-mono text-xs tracking-widest">DAU</span>
            </div>
            <div className="text-4xl font-bold font-mono">{stats.daily_active_users}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="panel p-6 border border-line bg-void/50 rounded-xl">
            <div className="flex items-center gap-3 mb-2 text-ascent-2">
               <Activity className="w-5 h-5 opacity-50" />
               <span className="font-mono text-xs tracking-widest">WAU</span>
            </div>
            <div className="text-4xl font-bold font-mono">{stats.weekly_active_users}</div>
          </motion.div>
          
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }} className="panel p-6 border border-line bg-void/50 rounded-xl">
            <div className="flex items-center gap-3 mb-2 text-white/50">
               <span className="font-mono text-xs tracking-widest">TOTAL XP</span>
            </div>
            <div className="text-4xl font-bold font-mono">{stats.total_xp}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }} className="panel p-6 border border-line bg-void/50 rounded-xl">
            <div className="flex items-center gap-3 mb-2 text-white/50">
               <span className="font-mono text-xs tracking-widest">MISSIONS COMPLETED</span>
            </div>
            <div className="text-4xl font-bold font-mono">{stats.missions_completed}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 }} className="panel p-6 border border-line bg-void/50 rounded-xl">
            <div className="flex items-center gap-3 mb-2 text-white/50">
               <span className="font-mono text-xs tracking-widest">NEW USERS (7D)</span>
            </div>
            <div className="text-4xl font-bold font-mono">{stats.new_users_7d}</div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

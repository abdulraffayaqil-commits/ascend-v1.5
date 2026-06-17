import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { fetchApi, useAuth } from '../lib/api';
import { motion } from 'motion/react';
import { formatDistanceToNow } from 'date-fns';
import { ArrowLeft } from 'lucide-react';

export default function History() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState<any[]>([]);

  useEffect(() => {
    if (!loading && !user) navigate('/auth');
    if (user) {
      fetchApi('/history').then(setEvents);
    }
  }, [user, loading, navigate]);

  if (loading || !user) return <div className="min-h-screen flex items-center justify-center font-mono text-sm text-fog">Loading...</div>;

  return (
    <div className="min-h-screen pb-20">
      <div className="border-b border-line bg-void/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link to="/dashboard" className="p-1 hover:bg-white/5 rounded text-fog hover:text-bone transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <span className="font-bold tracking-tight text-lg">XP History</span>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="panel p-0 overflow-hidden">
          <div className="divide-y divide-line">
            {events.map(ev => (
              <div key={ev.id} className="p-4 flex items-center justify-between hover:bg-white/[0.02] transition-colors">
                <div>
                  <div className="text-sm font-medium text-bone">{ev.title || ev.reason}</div>
                  <div className="text-xs text-fog mt-1">{formatDistanceToNow(new Date(ev.created_at), { addSuffix: true })}</div>
                </div>
                <div className={`font-mono text-sm font-bold ${ev.amount > 0 ? 'text-ascent-2' : 'text-peril'}`}>
                  {ev.amount > 0 ? '+' : ''}{ev.amount} XP
                </div>
              </div>
            ))}
            {events.length === 0 && (
              <div className="p-8 text-center text-sm font-mono text-fog">No events yet. Complete some missions!</div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

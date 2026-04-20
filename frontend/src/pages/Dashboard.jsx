import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, BookOpen, TrendingUp, Zap, ArrowRight } from 'lucide-react';
import { getProgress, getMotivation } from '../api';
import { useApp } from '../context/AppContext';

export default function Dashboard() {
  const { user } = useApp();
  const navigate = useNavigate();
  const [progress, setProgress] = useState(null);
  const [motivation, setMotivation] = useState(null);

  useEffect(() => {
    if (!user) return;
    getProgress(user.user_id).then(r => setProgress(r.data)).catch(() => {});
    getMotivation(user.user_id).then(r => setMotivation(r.data)).catch(() => {});
  }, [user]);

  const stats = [
    { label: 'Avg Score', value: progress ? `${progress.overall_avg}%` : '—', icon: TrendingUp, color: '#6366f1' },
    { label: 'Quizzes Taken', value: progress?.total_quizzes ?? '—', icon: Brain, color: '#8b5cf6' },
    { label: 'Study Streak', value: progress ? `${progress.streak_days}d` : '—', icon: Zap, color: '#f59e0b' },
    { label: 'Subjects', value: progress?.subjects?.length ?? '—', icon: BookOpen, color: '#10b981' },
  ];

  const quickActions = [
    { label: 'Start Learning', desc: 'Chat with Teacher Agent', to: '/learn', color: '#6366f1' },
    { label: 'Take a Quiz', desc: 'Test your knowledge', to: '/quiz', color: '#8b5cf6' },
    { label: 'Study Plan', desc: 'Plan your sessions', to: '/planner', color: '#10b981' },
    { label: 'View Progress', desc: 'Track your growth', to: '/progress', color: '#f59e0b' },
  ];

  return (
    <div className="fade-in" style={{ padding: 32, maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700 }}>Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
        <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>Ready to learn something new today?</p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ background: `${color}22`, borderRadius: 10, padding: 12 }}>
              <Icon size={22} color={color} />
            </div>
            <div>
              <div style={{ fontSize: 24, fontWeight: 700 }}>{value}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Quick Actions */}
        <div className="card">
          <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Quick Actions</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {quickActions.map(({ label, desc, to, color }) => (
              <button key={to} onClick={() => navigate(to)}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  background: 'var(--bg-card2)', border: '1px solid var(--border)', borderRadius: 10,
                  padding: '14px 16px', cursor: 'pointer', color: 'var(--text)', transition: 'all 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.borderColor = color}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
                <div>
                  <div style={{ fontWeight: 500, fontSize: 14 }}>{label}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{desc}</div>
                </div>
                <ArrowRight size={16} color="var(--text-muted)" />
              </button>
            ))}
          </div>
        </div>

        {/* Motivation */}
        <div className="card">
          <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>🎯 Today's Insight</h2>
          {motivation ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p style={{ color: 'var(--text)', lineHeight: 1.6, fontSize: 14 }}>{motivation.message}</p>
              {motivation.daily_tip && (
                <div style={{ background: 'rgba(99,102,241,0.1)', borderRadius: 8, padding: 12, borderLeft: '3px solid var(--primary)' }}>
                  <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 600, marginBottom: 4 }}>DAILY TIP</div>
                  <div style={{ fontSize: 13 }}>{motivation.daily_tip}</div>
                </div>
              )}
              {motivation.quote && (
                <div style={{ color: 'var(--text-muted)', fontSize: 13, fontStyle: 'italic' }}>
                  "{motivation.quote}"
                </div>
              )}
            </div>
          ) : (
            <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>
              Start studying to get personalized insights from your Motivator Agent!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

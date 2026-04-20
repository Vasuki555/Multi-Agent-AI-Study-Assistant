import { useEffect, useState } from 'react';
import { TrendingUp, Zap, Brain, Star } from 'lucide-react';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { getProgress, getMotivation, getQuizHistory } from '../api';
import { useApp } from '../context/AppContext';

export default function Progress() {
  const { user } = useApp();
  const [progress, setProgress] = useState(null);
  const [motivation, setMotivation] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!user) return;
    getProgress(user.user_id).then(r => setProgress(r.data)).catch(() => {});
    getMotivation(user.user_id).then(r => setMotivation(r.data)).catch(() => {});
    getQuizHistory(user.user_id).then(r => setHistory(r.data)).catch(() => {});
  }, [user]);

  const radarData = progress?.subjects?.map(s => ({
    subject: s.subject,
    score: s.avg_score,
  })) || [];

  const lineData = history.slice().reverse().map((h, i) => ({
    quiz: `Q${i + 1}`,
    score: h.score,
    subject: h.subject,
  }));

  const gradeColor = { A: '#10b981', B: '#6366f1', C: '#f59e0b', D: '#f97316', F: '#ef4444' };

  return (
    <div className="fade-in" style={{ padding: 32, maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>📊 Progress Tracker</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: 28 }}>Track your learning journey</p>

      {/* Top stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 28 }}>
        {[
          { label: 'Overall Average', value: `${progress?.overall_avg ?? 0}%`, icon: TrendingUp, color: '#6366f1' },
          { label: 'Study Streak', value: `${progress?.streak_days ?? 0} days`, icon: Zap, color: '#f59e0b' },
          { label: 'Total Quizzes', value: progress?.total_quizzes ?? 0, icon: Brain, color: '#8b5cf6' },
          { label: 'Predicted Score', value: motivation?.predicted_score ? `${motivation.predicted_score}%` : '—', icon: Star, color: '#10b981' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ background: `${color}22`, borderRadius: 10, padding: 10 }}>
              <Icon size={20} color={color} />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 700 }}>{value}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
        {/* Score trend */}
        <div className="card">
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Score Trend</h2>
          {lineData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={lineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="quiz" stroke="var(--text-muted)" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="var(--text-muted)" fontSize={12} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }} />
                <Line type="monotone" dataKey="score" stroke="var(--primary)" strokeWidth={2} dot={{ fill: 'var(--primary)' }} />
              </LineChart>
            </ResponsiveContainer>
          ) : <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Take quizzes to see your trend</p>}
        </div>

        {/* Subject radar */}
        <div className="card">
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Subject Mastery</h2>
          {radarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="var(--border)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <Radar dataKey="score" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.2} />
              </RadarChart>
            </ResponsiveContainer>
          ) : <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Study multiple subjects to see radar</p>}
        </div>
      </div>

      {/* Motivation card */}
      {motivation && (
        <div className="card" style={{ marginBottom: 24, borderLeft: '4px solid var(--primary)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>🤖 Motivator Agent Says</h2>
          <p style={{ lineHeight: 1.7, marginBottom: 14 }}>{motivation.message}</p>
          {motivation.weekly_focus && (
            <div style={{ background: 'rgba(99,102,241,0.1)', borderRadius: 8, padding: 12, marginBottom: 12 }}>
              <strong style={{ fontSize: 13 }}>This week's focus:</strong>
              <p style={{ fontSize: 13, marginTop: 4, color: 'var(--text-muted)' }}>{motivation.weekly_focus}</p>
            </div>
          )}
          {motivation.improvements?.length > 0 && (
            <div>
              <strong style={{ fontSize: 13 }}>Top improvements:</strong>
              <ul style={{ marginTop: 8, paddingLeft: 20 }}>
                {motivation.improvements.map((tip, i) => (
                  <li key={i} style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Quiz history */}
      <div className="card">
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Recent Quiz Results</h2>
        {history.length === 0
          ? <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No quiz history yet</p>
          : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {history.slice(0, 10).map((h, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '10px 14px', background: 'var(--bg-card2)', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <div>
                    <span style={{ fontWeight: 500, fontSize: 14 }}>{h.subject}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: 12, marginLeft: 8 }}>
                      {new Date(h.submitted_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontWeight: 700, color: gradeColor[h.grade] }}>{h.score}%</span>
                    <span className="badge" style={{ background: `${gradeColor[h.grade]}22`, color: gradeColor[h.grade] }}>
                      {h.grade}
                    </span>
                    <span className={`badge ${h.passed ? 'badge-success' : 'badge-danger'}`}>
                      {h.passed ? 'Passed' : 'Failed'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
      </div>
    </div>
  );
}

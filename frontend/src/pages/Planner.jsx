import { useState, useEffect } from 'react';
import { Plus, Calendar, CheckCircle, Circle, ChevronDown, ChevronUp, Trash2, Edit2, X, Check } from 'lucide-react';
import { createStudyPlan, getStudyPlans, markDayComplete } from '../api';
import { useApp } from '../context/AppContext';
import toast from 'react-hot-toast';

export default function Planner() {
  const { user } = useApp();
  const [plans, setPlans] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [editingPlan, setEditingPlan] = useState(null);
  const [form, setForm] = useState({
    subject: '', topics: '', exam_date: '', hours_per_day: 3,
  });

  useEffect(() => {
    if (user) loadPlans();
  }, [user]);

  const loadPlans = () => {
    getStudyPlans(user.user_id).then(r => setPlans(r.data)).catch(() => {});
  };

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await createStudyPlan({
        user_id: user.user_id,
        subject: form.subject,
        topics: form.topics.split('\n').filter(Boolean),
        exam_date: form.exam_date,
        hours_per_day: parseFloat(form.hours_per_day),
      });
      toast.success('Study plan created!');
      setShowForm(false);
      setForm({ subject: '', topics: '', exam_date: '', hours_per_day: 3 });
      loadPlans();
    } catch (err) {
      console.error('Plan creation error:', err);
      toast.error(err.response?.data?.detail || 'Failed to create plan');
    } finally {
      setLoading(false);
    }
  };

  const deletePlan = async (planId) => {
    if (!confirm('Delete this study plan?')) return;
    try {
      // Call delete endpoint (we'll add this)
      const response = await fetch(`http://localhost:8000/api/study-plan/${planId}?user_id=${user.user_id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        toast.success('Plan deleted');
        loadPlans();
      }
    } catch {
      toast.error('Failed to delete');
    }
  };

  const toggleDay = async (planId, day, completed) => {
    if (completed) return;
    await markDayComplete(planId, day, user.user_id);
    setPlans(plans.map(p => p._id === planId
      ? { ...p, completed_days: [...(p.completed_days || []), day] }
      : p));
  };

  const priorityColor = { high: '#ef4444', medium: '#f59e0b', low: '#10b981' };

  return (
    <div className="fade-in" style={{ padding: 32, maxWidth: 1000, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>📅 Study Planner</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>AI-generated personalized study plans</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          <Plus size={16} /> New Plan
        </button>
      </div>

      {showForm && (
        <div className="card fade-in" style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 20 }}>Create Study Plan</h2>
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={{ fontSize: 13, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Subject</label>
                <input className="input" placeholder="e.g. Machine Learning" value={form.subject}
                  onChange={e => setForm({ ...form, subject: e.target.value })} required />
              </div>
              <div>
                <label style={{ fontSize: 13, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Exam Date</label>
                <input className="input" type="date" value={form.exam_date}
                  onChange={e => setForm({ ...form, exam_date: e.target.value })} required />
              </div>
            </div>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                Topics (one per line)
              </label>
              <textarea className="input" rows={5} placeholder={"Linear Regression\nNeural Networks\nDecision Trees\nClustering"}
                value={form.topics} onChange={e => setForm({ ...form, topics: e.target.value })} required
                style={{ resize: 'vertical' }} />
            </div>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                Hours per day: {form.hours_per_day}h
              </label>
              <input type="range" min={1} max={10} step={0.5} value={form.hours_per_day}
                onChange={e => setForm({ ...form, hours_per_day: e.target.value })}
                style={{ width: '100%', accentColor: 'var(--primary)' }} />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <span className="spinner" /> : '✨ Generate Plan'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {plans.length === 0 && !showForm && (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <Calendar size={48} color="var(--text-muted)" style={{ margin: '0 auto 16px' }} />
          <p style={{ color: 'var(--text-muted)' }}>No study plans yet. Create one to get started!</p>
        </div>
      )}

      {plans.map(plan => {
        const dailyPlan = plan.plan?.daily_plan || [];
        const completed = plan.completed_days || [];
        const progress = dailyPlan.length ? Math.round((completed.length / dailyPlan.length) * 100) : 0;
        const isExpanded = expanded === plan._id;

        return (
          <div key={plan._id} className="card fade-in" style={{ marginBottom: 16 }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: isExpanded ? 20 : 0 }}>
              <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => setExpanded(isExpanded ? null : plan._id)}>
                <h3 style={{ fontWeight: 600, fontSize: 18, marginBottom: 4 }}>{plan.subject}</h3>
                <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--text-muted)' }}>
                  <span>📅 Exam: {new Date(plan.exam_date).toLocaleDateString()}</span>
                  <span>📚 {dailyPlan.length} days</span>
                  <span>✅ {progress}% complete</span>
                </div>
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {/* Progress bar */}
                <div style={{ width: 100, height: 6, background: 'var(--border)', borderRadius: 3 }}>
                  <div style={{ width: `${progress}%`, height: '100%', background: 'var(--success)', borderRadius: 3, transition: 'width 0.3s' }} />
                </div>
                
                {/* Action buttons */}
                <button className="btn btn-secondary" onClick={() => deletePlan(plan._id)} title="Delete plan"
                  style={{ padding: '6px 10px' }}>
                  <Trash2 size={14} />
                </button>
                
                <button className="btn btn-secondary" onClick={() => setExpanded(isExpanded ? null : plan._id)}
                  style={{ padding: '6px 10px' }}>
                  {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
              </div>
            </div>

            {/* Expanded content */}
            {isExpanded && (
              <div className="fade-in">
                {/* Milestones */}
                {plan.plan?.milestones?.length > 0 && (
                  <div style={{ marginBottom: 20, padding: 14, background: 'rgba(99,102,241,0.08)', borderRadius: 8, borderLeft: '3px solid var(--primary)' }}>
                    <h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: 'var(--primary)' }}>🎯 MILESTONES</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {plan.plan.milestones.map((m, i) => (
                        <div key={i} style={{ fontSize: 13, color: 'var(--text)' }}>• {m}</div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tips */}
                {plan.plan?.tips?.length > 0 && (
                  <div style={{ marginBottom: 20, padding: 14, background: 'rgba(16,185,129,0.08)', borderRadius: 8, borderLeft: '3px solid var(--success)' }}>
                    <h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: 'var(--success)' }}>💡 STUDY TIPS</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {plan.plan.tips.map((tip, i) => (
                        <div key={i} style={{ fontSize: 13, color: 'var(--text)' }}>• {tip}</div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Daily plan */}
                <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: 'var(--text-muted)' }}>DAILY SCHEDULE</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {dailyPlan.length === 0 ? (
                    <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-card2)', borderRadius: 8 }}>
                      No daily plan available. The AI may have returned an invalid format.
                    </div>
                  ) : (
                    dailyPlan.map(day => {
                      const done = completed.includes(day.day);
                      return (
                        <div key={day.day} onClick={() => toggleDay(plan._id, day.day, done)}
                          style={{
                            display: 'flex', gap: 14, padding: '14px 16px',
                            background: done ? 'rgba(16,185,129,0.08)' : 'var(--bg-card2)',
                            borderRadius: 10, cursor: done ? 'default' : 'pointer',
                            border: `1px solid ${done ? 'var(--success)' : 'var(--border)'}`,
                            opacity: done ? 0.7 : 1, transition: 'all 0.2s',
                          }}>
                          {/* Checkbox */}
                          <div style={{ flexShrink: 0, marginTop: 2 }}>
                            {done
                              ? <CheckCircle size={20} color="var(--success)" />
                              : <Circle size={20} color="var(--text-muted)" />}
                          </div>

                          {/* Content */}
                          <div style={{ flex: 1 }}>
                            {/* Day header */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                              <span style={{ fontWeight: 600, fontSize: 15 }}>
                                Day {day.day} — {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                              </span>
                              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>⏱️ {day.hours}h</span>
                                <span style={{
                                  fontSize: 11, padding: '3px 10px', borderRadius: 12, fontWeight: 500,
                                  background: `${priorityColor[day.priority]}22`,
                                  color: priorityColor[day.priority],
                                }}>
                                  {day.priority?.toUpperCase()}
                                </span>
                              </div>
                            </div>

                            {/* Topics */}
                            {day.topics?.length > 0 && (
                              <div style={{ marginBottom: 6 }}>
                                <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--primary)' }}>
                                  📖 {day.topics.join(', ')}
                                </span>
                              </div>
                            )}

                            {/* Tasks */}
                            {day.tasks?.length > 0 && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                {day.tasks.map((task, i) => (
                                  <div key={i} style={{ fontSize: 13, color: 'var(--text-muted)', paddingLeft: 4 }}>
                                    ✓ {task}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

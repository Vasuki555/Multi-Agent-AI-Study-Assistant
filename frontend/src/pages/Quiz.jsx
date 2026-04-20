import { useState } from 'react';
import { Brain, CheckCircle, XCircle, RotateCcw, Send } from 'lucide-react';
import { generateQuiz, submitQuiz } from '../api';
import { useApp } from '../context/AppContext';
import toast from 'react-hot-toast';

const SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'History', 'Economics', 'General'];

export default function Quiz() {
  const { user } = useApp();
  const [step, setStep] = useState('config'); // config | quiz | results
  const [config, setConfig] = useState({ subject: 'Computer Science', topic: '', quiz_type: 'mcq', difficulty: 'medium', count: 5 });
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const startQuiz = async () => {
    if (!config.topic.trim()) { toast.error('Enter a topic'); return; }
    setLoading(true);
    try {
      const { data } = await generateQuiz({ ...config, user_id: user.user_id });
      setQuiz(data);
      setAnswers({});
      setStep('quiz');
    } catch { toast.error('Failed to generate quiz'); }
    finally { setLoading(false); }
  };

  const submitAnswers = async () => {
    const questions = quiz.questions || [];
    const answerList = questions.map((q, i) => ({ question_id: q.id, answer: answers[i] || '' }));
    setLoading(true);
    try {
      const { data } = await submitQuiz({
        user_id: user.user_id,
        subject: config.subject,
        quiz_id: quiz.quiz_id,
        questions,
        answers: answerList,
      });
      setResults(data);
      setStep('results');
    } catch { toast.error('Failed to submit quiz'); }
    finally { setLoading(false); }
  };

  const reset = () => { setStep('config'); setQuiz(null); setAnswers({}); setResults(null); };

  const gradeColor = { A: '#10b981', B: '#6366f1', C: '#f59e0b', D: '#f97316', F: '#ef4444' };

  if (step === 'config') return (
    <div className="fade-in" style={{ padding: 32, maxWidth: 600, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>🧠 Quiz Generator</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: 28 }}>Test your knowledge with AI-generated questions</p>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={{ fontSize: 13, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Subject</label>
          <select className="input" value={config.subject} onChange={e => setConfig({ ...config, subject: e.target.value })}>
            {SUBJECTS.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 13, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Topic</label>
          <input className="input" placeholder="e.g. Binary Trees, Photosynthesis, World War II"
            value={config.topic} onChange={e => setConfig({ ...config, topic: e.target.value })} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div>
            <label style={{ fontSize: 13, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Type</label>
            <select className="input" value={config.quiz_type} onChange={e => setConfig({ ...config, quiz_type: e.target.value })}>
              <option value="mcq">Multiple Choice</option>
              <option value="short_answer">Short Answer</option>
              <option value="coding">Coding</option>
              <option value="mixed">Mixed</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 13, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Difficulty</label>
            <select className="input" value={config.difficulty} onChange={e => setConfig({ ...config, difficulty: e.target.value })}>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>
        <div>
          <label style={{ fontSize: 13, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
            Questions: {config.count}
          </label>
          <input type="range" min={3} max={15} value={config.count}
            onChange={e => setConfig({ ...config, count: parseInt(e.target.value) })}
            style={{ width: '100%', accentColor: 'var(--primary)' }} />
        </div>
        <button className="btn btn-primary" onClick={startQuiz} disabled={loading} style={{ justifyContent: 'center', padding: 14 }}>
          {loading ? <span className="spinner" /> : <><Brain size={18} /> Generate Quiz</>}
        </button>
      </div>
    </div>
  );

  if (step === 'quiz') {
    const questions = quiz?.questions || [];
    const answered = Object.keys(answers).length;
    return (
      <div className="fade-in" style={{ padding: 32, maxWidth: 800, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700 }}>{config.topic} Quiz</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>{answered}/{questions.length} answered</p>
          </div>
          <div style={{ width: 120, height: 6, background: 'var(--border)', borderRadius: 3 }}>
            <div style={{ width: `${(answered / questions.length) * 100}%`, height: '100%', background: 'var(--primary)', borderRadius: 3, transition: 'width 0.3s' }} />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {questions.map((q, i) => (
            <div key={i} className="card fade-in">
              <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
                <span className="badge badge-primary">Q{i + 1}</span>
                <span className="badge" style={{ background: 'rgba(139,92,246,0.2)', color: '#8b5cf6' }}>{q.type}</span>
              </div>
              <p style={{ fontWeight: 500, marginBottom: 16, lineHeight: 1.6 }}>{q.question}</p>

              {q.type === 'mcq' && q.options && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {Object.entries(q.options).map(([key, val]) => (
                    <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
                      background: answers[i] === key ? 'rgba(99,102,241,0.15)' : 'var(--bg-card2)',
                      border: `1px solid ${answers[i] === key ? 'var(--primary)' : 'var(--border)'}`,
                      borderRadius: 8, cursor: 'pointer', transition: 'all 0.2s' }}>
                      <input type="radio" name={`q${i}`} value={key} checked={answers[i] === key}
                        onChange={() => setAnswers({ ...answers, [i]: key })} style={{ accentColor: 'var(--primary)' }} />
                      <span style={{ fontWeight: 500, color: 'var(--primary)', minWidth: 20 }}>{key}.</span>
                      <span style={{ fontSize: 14 }}>{val}</span>
                    </label>
                  ))}
                </div>
              )}

              {(q.type === 'short_answer' || q.type === 'coding') && (
                <textarea className="input" rows={q.type === 'coding' ? 6 : 3}
                  placeholder={q.type === 'coding' ? (q.starter_code || 'Write your code here...') : 'Your answer...'}
                  value={answers[i] || ''} onChange={e => setAnswers({ ...answers, [i]: e.target.value })}
                  style={{ resize: 'vertical', fontFamily: q.type === 'coding' ? 'monospace' : 'inherit' }} />
              )}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
          <button className="btn btn-primary" onClick={submitAnswers} disabled={loading || answered === 0}
            style={{ flex: 1, justifyContent: 'center', padding: 14 }}>
            {loading ? <span className="spinner" /> : <><Send size={16} /> Submit Quiz</>}
          </button>
          <button className="btn btn-secondary" onClick={reset}><RotateCcw size={16} /></button>
        </div>
      </div>
    );
  }

  if (step === 'results' && results) {
    const grade = results.grade;
    return (
      <div className="fade-in" style={{ padding: 32, maxWidth: 800, margin: '0 auto' }}>
        <div className="card" style={{ textAlign: 'center', marginBottom: 24, padding: 32 }}>
          <div style={{ fontSize: 64, fontWeight: 800, color: gradeColor[grade] || 'var(--text)' }}>{grade}</div>
          <div style={{ fontSize: 28, fontWeight: 700, marginTop: 8 }}>{results.average_score}%</div>
          <div style={{ color: 'var(--text-muted)', marginTop: 4 }}>
            {results.passed ? '🎉 Passed!' : '📚 Keep studying!'} · {results.total_questions} questions
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {results.evaluations?.map((ev, i) => (
            <div key={i} className="card fade-in">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span style={{ fontWeight: 600 }}>Question {ev.question_id}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 700, color: gradeColor[ev.grade] }}>{ev.score}/100</span>
                  {ev.is_correct
                    ? <CheckCircle size={18} color="var(--success)" />
                    : <XCircle size={18} color="var(--danger)" />}
                </div>
              </div>
              <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 10 }}>{ev.feedback}</p>
              {ev.correct_explanation && (
                <div style={{ background: 'rgba(16,185,129,0.08)', borderRadius: 8, padding: 12, borderLeft: '3px solid var(--success)', fontSize: 13 }}>
                  <strong>Correct answer:</strong> {ev.correct_explanation}
                </div>
              )}
              {ev.improvement_tips?.length > 0 && (
                <div style={{ marginTop: 10 }}>
                  {ev.improvement_tips.map((tip, j) => (
                    <div key={j} style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>💡 {tip}</div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <button className="btn btn-primary" onClick={reset} style={{ marginTop: 24, width: '100%', justifyContent: 'center', padding: 14 }}>
          <RotateCcw size={16} /> Take Another Quiz
        </button>
      </div>
    );
  }
}

import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, BookOpen, MessageSquare, Brain, TrendingUp, LogOut, GraduationCap } from 'lucide-react';
import { useApp } from '../context/AppContext';

const links = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/planner', icon: BookOpen, label: 'Study Planner' },
  { to: '/learn', icon: MessageSquare, label: 'Learn' },
  { to: '/quiz', icon: Brain, label: 'Quiz' },
  { to: '/progress', icon: TrendingUp, label: 'Progress' },
];

export default function Sidebar() {
  const { user, logout } = useApp();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <aside style={{
      width: 240, minHeight: '100vh', background: 'var(--bg-card)',
      borderRight: '1px solid var(--border)', display: 'flex',
      flexDirection: 'column', padding: '24px 16px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
        <div style={{ background: 'var(--primary)', borderRadius: 10, padding: 8 }}>
          <GraduationCap size={20} color="white" />
        </div>
        <span style={{ fontWeight: 700, fontSize: 16 }}>StudyAI</span>
      </div>

      <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} style={({ isActive }) => ({
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '10px 14px', borderRadius: 8, textDecoration: 'none',
            color: isActive ? 'white' : 'var(--text-muted)',
            background: isActive ? 'var(--primary)' : 'transparent',
            fontWeight: isActive ? 600 : 400, fontSize: 14,
            transition: 'all 0.2s',
          })}>
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12, padding: '0 14px' }}>
          {user?.name}
        </div>
        <button onClick={handleLogout} className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
          <LogOut size={16} /> Logout
        </button>
      </div>
    </aside>
  );
}

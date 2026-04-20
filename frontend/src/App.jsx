import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AppProvider, useApp } from './context/AppContext';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Learn from './pages/Learn';
import Planner from './pages/Planner';
import Quiz from './pages/Quiz';
import Progress from './pages/Progress';

function ProtectedLayout({ children }) {
  const { user } = useApp();
  if (!user) return <Navigate to="/login" replace />;
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, overflowY: 'auto' }}>{children}</main>
    </div>
  );
}

function AppRoutes() {
  const { user } = useApp();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
      <Route path="/dashboard" element={<ProtectedLayout><Dashboard /></ProtectedLayout>} />
      <Route path="/learn" element={<ProtectedLayout><Learn /></ProtectedLayout>} />
      <Route path="/planner" element={<ProtectedLayout><Planner /></ProtectedLayout>} />
      <Route path="/quiz" element={<ProtectedLayout><Quiz /></ProtectedLayout>} />
      <Route path="/progress" element={<ProtectedLayout><Progress /></ProtectedLayout>} />
      <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppRoutes />
        <Toaster position="top-right" toastOptions={{
          style: { background: 'var(--bg-card)', color: 'var(--text)', border: '1px solid var(--border)' }
        }} />
      </BrowserRouter>
    </AppProvider>
  );
}

import { useEffect, Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import AuthGuard from './components/AuthGuard';
import { useStore } from './store/useStore';
import { api } from './services/api';
import { PageSkeleton } from './components/ui';

const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const Home = lazy(() => import('./pages/Home'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Analysis = lazy(() => import('./pages/Analysis'));
const History = lazy(() => import('./pages/History'));
const Achievements = lazy(() => import('./pages/Achievements'));
const Reports = lazy(() => import('./pages/Reports'));
const Settings = lazy(() => import('./pages/Settings'));
const Exercises = lazy(() => import('./pages/Exercises'));
const SessionComparison = lazy(() => import('./pages/SessionComparison'));
const Consultation = lazy(() => import('./pages/Consultation'));
const Assistant = lazy(() => import('./pages/Assistant'));

function PageLoader() {
  return <PageSkeleton sections={3} />;
}

function AuthInit({ children }: { children: React.ReactNode }) {
  const { token, setAuth, logout } = useStore();

  useEffect(() => {
    if (token) {
      api.getMe()
        .then((user) => setAuth(user, token))
        .catch(() => logout());
    } else {
      useStore.getState().loadAuth();
    }
  }, []);

  return <>{children}</>;
}

function ProtectedLayout() {
  return (
    <AuthGuard>
      <Layout />
    </AuthGuard>
  );
}

export default function App() {
  return (
    <AuthInit>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/" element={<ProtectedLayout />}>
            <Route index element={<Home />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="analysis" element={<Analysis />} />
            <Route path="history" element={<History />} />
            <Route path="achievements" element={<Achievements />} />
            <Route path="reports" element={<Reports />} />
            <Route path="exercises" element={<Exercises />} />
            <Route path="consultation" element={<Consultation />} />
            <Route path="assistant" element={<Assistant />} />
            <Route path="compare" element={<SessionComparison />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </AuthInit>
  );
}

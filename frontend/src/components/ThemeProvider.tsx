import { useLayoutEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { useStore } from '../store/useStore';

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useStore((s) => s.theme);

  useLayoutEffect(() => {
    const html = document.documentElement;
    html.setAttribute('data-theme', theme);
    
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'light' ? '#f1f5f9' : '#020617');
    }

    html.classList.add('theme-switching');
    const t = window.setTimeout(() => html.classList.remove('theme-switching'), 300);
    return () => {
      window.clearTimeout(t);
      html.classList.remove('theme-switching');
    };
  }, [theme]);

  return (
    <>
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: theme === 'light' ? 'rgba(255, 255, 255, 0.9)' : 'rgba(15, 23, 42, 0.9)',
            color: theme === 'light' ? '#0f172a' : '#f1f5f9',
            border: theme === 'light' ? '1px solid rgba(15,23,42,0.1)' : '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
            fontSize: '13px',
            backdropFilter: 'blur(24px)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3), 0 0 40px rgba(99, 102, 241, 0.05)',
            padding: '14px 16px',
          },
          success: {
            iconTheme: { primary: '#10b981', secondary: theme === 'light' ? '#ffffff' : '#0f172a' },
          },
          error: {
            iconTheme: { primary: '#ef4444', secondary: theme === 'light' ? '#ffffff' : '#0f172a' },
          },
          loading: {
            iconTheme: { primary: '#6366f1', secondary: theme === 'light' ? '#ffffff' : '#0f172a' },
          },
        }}
      />
    </>
  );
}

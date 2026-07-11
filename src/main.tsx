import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { AuthProvider } from './hooks/useAuth';
import { FeedbackProvider } from './components/feedback';
import { isSupabaseConfigured } from './lib/supabase';
import App from './App';
import './index.css';

const root = createRoot(document.getElementById('root')!);

if (!isSupabaseConfigured) {
  root.render(
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        fontFamily: 'system-ui, sans-serif',
        color: '#111827',
        background: '#fff',
      }}
    >
      <div style={{ maxWidth: 520, border: '1px solid #e5e7eb', padding: '32px' }}>
        <h1 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 12px' }}>
          Configuration required
        </h1>
        <p style={{ fontSize: 14, lineHeight: 1.6, margin: '0 0 12px', color: '#374151' }}>
          Supabase environment variables are missing. Set{' '}
          <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in your
          Vercel project (Settings → Environment Variables) and redeploy without build cache.
        </p>
        <p style={{ fontSize: 12, margin: 0, color: '#6b7280' }}>
          Locally: copy <code>.env.example</code> to <code>.env.local</code> and fill both values.
        </p>
      </div>
    </div>,
  );
} else {
  root.render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <FeedbackProvider>
              <App />
            </FeedbackProvider>
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </StrictMode>,
  );
}

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext.jsx';
import { AuthProvider } from './contexts/AuthContext.jsx';
import { ClientAuthProvider } from './contexts/ClientAuthContext.jsx';

// Import order matters: tokens first, then resets, then Tailwind's
// generated utilities (pulled in via index.css), then component-level
// CSS files import themselves inside their own component files.
import './styles/theme.css';
import './styles/base.css';
import './index.css'; // Tailwind directives live here

import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* BrowserRouter is set up now even though the landing page is the only
        route today — avoids a breaking refactor when auth/dashboard routes
        are added in later steps. Per-page <title>/<meta> tags are rendered
        directly in each page component and hoisted to <head> automatically
        by React 19 — no HelmetProvider needed. ThemeProvider wraps
        everything so any component (Navbar toggle, future settings page)
        can read/change the active theme. */}
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <ClientAuthProvider>
            <App />
          </ClientAuthProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>
);

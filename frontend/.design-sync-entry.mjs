// Synthetic entry for claude.ai/design sync (see repo root /.design-sync/).
// This app has no library build, so this file names the design-system
// surface explicitly: named re-exports of the UI primitives (all default
// exports in their own files) plus ThemeProvider, which previews need to
// mount components that read theme via context.
export { default as Badge } from './src/components/ui/Badge.jsx';
export { default as Button } from './src/components/ui/Button.jsx';
export { default as Calendar } from './src/components/ui/Calendar.jsx';
export { default as Card } from './src/components/ui/Card.jsx';
export { default as ThemeToggle } from './src/components/ui/ThemeToggle.jsx';
export { default as Toast } from './src/components/ui/Toast.jsx';
export { ThemeProvider } from './src/contexts/ThemeContext.jsx';

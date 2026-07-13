import { useEffect, useRef } from 'react';
import { ThemeToggle } from '../../frontend/.design-sync-entry.mjs';

export function Default() {
  return <ThemeToggle />;
}

export function Focused() {
  const wrapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    wrapRef.current?.querySelector('button')?.focus();
  }, []);
  return (
    <div ref={wrapRef}>
      <ThemeToggle />
    </div>
  );
}

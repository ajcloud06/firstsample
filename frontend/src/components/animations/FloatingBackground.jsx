import '@/styles/ui/floating-background.css';

function FloatingBackground() {
  return (
    <div className="floating-bg" aria-hidden="true">
      <div className="floating-bg__orb floating-bg__orb--primary" />
      <div className="floating-bg__orb floating-bg__orb--accent" />
      <div className="floating-bg__pattern" />
    </div>
  );
}

export default FloatingBackground;
import { Card } from '../../frontend/.design-sync-entry.mjs';

export function Static() {
  return (
    <Card style={{ maxWidth: 280 }}>
      <div style={{ fontWeight: 600, marginBottom: '0.4rem', color: 'var(--color-text-primary)' }}>
        "Best fade in the city."
      </div>
      <div style={{ color: 'var(--color-text-muted)', fontSize: '0.9em' }}>
        — Marcus T., regular client
      </div>
    </Card>
  );
}

export function Interactive() {
  return (
    <Card interactive style={{ maxWidth: 280 }}>
      <div style={{ fontWeight: 600, marginBottom: '0.4rem', color: 'var(--color-text-primary)' }}>
        Skin Fade &amp; Beard Trim
      </div>
      <div style={{ color: 'var(--color-text-muted)', fontSize: '0.9em' }}>
        45 min · from $35
      </div>
    </Card>
  );
}

export function Glass() {
  return (
    <div
      style={{
        padding: '2rem',
        borderRadius: 'var(--radius-lg)',
        background: 'var(--gradient-primary, linear-gradient(135deg, #6d5efc, #ff5fa2))',
      }}
    >
      <Card glass style={{ maxWidth: 280 }}>
        <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>Book in seconds</div>
        <div style={{ color: 'var(--color-text-muted)', fontSize: '0.9em' }}>
          Pick a barber, a time, and you're set.
        </div>
      </Card>
    </div>
  );
}

export function Selectable() {
  return (
    <div style={{ display: 'flex', gap: '0.75rem' }}>
      <Card className="card-selectable card--selected" style={{ maxWidth: 180, cursor: 'pointer' }}>
        <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>Amara Okafor</div>
        <div style={{ color: 'var(--color-text-muted)', fontSize: '0.85em' }}>Senior Barber</div>
      </Card>
      <Card className="card-selectable" style={{ maxWidth: 180, cursor: 'pointer' }}>
        <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>Leo Martins</div>
        <div style={{ color: 'var(--color-text-muted)', fontSize: '0.85em' }}>Barber</div>
      </Card>
    </div>
  );
}

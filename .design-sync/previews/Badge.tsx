import { Badge } from '../../frontend/.design-sync-entry.mjs';

export function Variants() {
  return (
    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
      <Badge variant="neutral">Draft</Badge>
      <Badge variant="primary">New</Badge>
      <Badge variant="success">Confirmed</Badge>
      <Badge variant="warning">Pending</Badge>
      <Badge variant="danger">Cancelled</Badge>
    </div>
  );
}

export function InContext() {
  const rows = [
    { name: 'Amara Okafor', service: 'Skin fade', status: 'Confirmed', variant: 'success' as const },
    { name: 'Leo Martins', service: 'Beard trim', status: 'Pending', variant: 'warning' as const },
    { name: 'Sofia Reyes', service: 'Full color', status: 'Cancelled', variant: 'danger' as const },
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', minWidth: 260 }}>
      {rows.map((r) => (
        <div
          key={r.name}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            fontFamily: 'var(--font-sans)',
            color: 'var(--color-text-primary)',
          }}
        >
          <div>
            <div style={{ fontWeight: 600 }}>{r.name}</div>
            <div style={{ fontSize: '0.85em', color: 'var(--color-text-muted)' }}>{r.service}</div>
          </div>
          <Badge variant={r.variant}>{r.status}</Badge>
        </div>
      ))}
    </div>
  );
}

import { Button } from '../../frontend/.design-sync-entry.mjs';

export function Variants() {
  return (
    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
      <Button variant="primary">Book Now</Button>
      <Button variant="secondary">Become a Partner</Button>
      <Button variant="ghost">Cancel</Button>
    </div>
  );
}

export function Sizes() {
  return (
    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
      <Button size="sm">Small</Button>
      <Button size="md">Medium</Button>
      <Button size="lg">Large</Button>
    </div>
  );
}

export function Disabled() {
  return (
    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
      <Button variant="primary" disabled>Book Now</Button>
      <Button variant="secondary" disabled>Become a Partner</Button>
      <Button variant="ghost" disabled>Cancel</Button>
    </div>
  );
}

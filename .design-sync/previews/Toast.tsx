import { Toast } from '../../frontend/.design-sync-entry.mjs';

const noop = () => {};

export function Success() {
  return (
    <div style={{ position: 'relative', minHeight: 80 }}>
      <Toast message="Appointment booked for Tue, 2:30 PM" variant="success" onClose={noop} duration={0} />
    </div>
  );
}

export function Neutral() {
  return (
    <div style={{ position: 'relative', minHeight: 80 }}>
      <Toast message="Your session will expire in 5 minutes" variant="neutral" onClose={noop} duration={0} />
    </div>
  );
}

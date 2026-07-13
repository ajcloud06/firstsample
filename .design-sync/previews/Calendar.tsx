import { Calendar } from '../../frontend/.design-sync-entry.mjs';

const noop = () => {};

export function Default() {
  return <Calendar onChange={noop} />;
}

export function Selected() {
  const now = new Date();
  const value = new Date(now.getFullYear(), now.getMonth(), 15);
  return <Calendar value={value} onChange={noop} />;
}

export function RangeAndClosed() {
  const now = new Date();
  const rangeStart = new Date(now.getFullYear(), now.getMonth(), 10);
  const rangeEnd = new Date(now.getFullYear(), now.getMonth(), 20);
  // Barbershop closed on Mondays.
  const isDateUnavailable = (date: Date) => date.getDay() === 1;
  return (
    <Calendar
      rangeStart={rangeStart}
      rangeEnd={rangeEnd}
      isDateUnavailable={isDateUnavailable}
      onChange={noop}
    />
  );
}

import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { supabase } from '@/services/supabase/client.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import Button from '@/components/ui/Button.jsx';
import '@/styles/dashboard/dashboard-shared.css';
import '@/styles/auth/auth.css';

const INITIAL_FORM = { name: '', email: '', phone: '', notes: '' };

function ClientsPage() {
  const { profile } = useAuth();
  const [clients, setClients] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [form, setForm] = useState(INITIAL_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function loadClients() {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    setClients(data);
  }

  useEffect(() => {
    loadClients().finally(() => setIsLoading(false));
  }, []);

  function handleChange(field) {
    return (event) => setForm((f) => ({ ...f, [field]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('clients')
        .insert({ ...form, barber_profile_id: profile.id });
      if (error) throw error;
      setForm(INITIAL_FORM);
      await loadClients();
    } catch {
      setError('Could not add client. Check the details and try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id) {
    await supabase.from('clients').delete().eq('id', id);
    setClients((current) => current.filter((c) => c.id !== id));
  }

  return (
    <div>
      <title>Clients — Dashboard</title>

      <div className="page-header">
        <h1 className="page-header__title">Clients</h1>
        <p className="page-header__subtitle">Everyone you've booked or logged manually.</p>
      </div>

      <div className="panel">
        <h2 className="panel__title">Add a Client</h2>
        <form className="inline-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label className="form-label" htmlFor="client-name">Name</label>
            <input
              id="client-name"
              className="form-input"
              value={form.name}
              onChange={handleChange('name')}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="client-email">Email</label>
            <input
              id="client-email"
              type="email"
              className="form-input"
              value={form.email}
              onChange={handleChange('email')}
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="client-phone">Phone</label>
            <input
              id="client-phone"
              className="form-input"
              value={form.phone}
              onChange={handleChange('phone')}
            />
          </div>
          <Button type="submit" variant="primary" size="md" disabled={isSubmitting}>
            {isSubmitting ? 'Adding…' : 'Add Client'}
          </Button>
        </form>
        {error && <div className="auth-form__error" style={{ marginTop: '1rem' }}>{error}</div>}
      </div>

      <div className="panel">
        <h2 className="panel__title">All Clients</h2>
        {!isLoading && clients.length === 0 && (
          <div className="empty-state">No clients yet — add your first one above.</div>
        )}
        {clients.length > 0 && (
          <table className="dash-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {clients.map((client) => (
                <tr key={client.id}>
                  <td>{client.name}</td>
                  <td>{client.email || '—'}</td>
                  <td>{client.phone || '—'}</td>
                  <td className="dash-table__actions">
                    <button
                      className="icon-btn"
                      onClick={() => handleDelete(client.id)}
                      type="button"
                      aria-label={`Remove ${client.name}`}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default ClientsPage;

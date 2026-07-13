import { useEffect, useState } from 'react';
import { supabase } from '@/services/supabase/client.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import Button from '@/components/ui/Button.jsx';
import Badge from '@/components/ui/Badge.jsx';
import '@/styles/dashboard/dashboard-shared.css';
import '@/styles/auth/auth.css';

const INITIAL_FORM = { name: '', description: '', durationMinutes: '30', price: '' };

function toEditForm(service) {
  return {
    name: service.name,
    description: service.description ?? '',
    durationMinutes: String(service.duration_minutes),
    price: String(service.price),
  };
}

function ServicesPage() {
  const { profile } = useAuth();
  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState(INITIAL_FORM);
  const [isAdding, setIsAdding] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(INITIAL_FORM);
  const [isSaving, setIsSaving] = useState(false);

  async function loadServices() {
    const { data } = await supabase.from('services').select('*').order('name');
    setServices(data ?? []);
  }

  useEffect(() => {
    loadServices().finally(() => setIsLoading(false));
  }, []);

  async function handleAdd(event) {
    event.preventDefault();
    setError('');
    setIsAdding(true);
    try {
      const { error } = await supabase.from('services').insert({
        name: form.name,
        description: form.description || null,
        duration_minutes: Number(form.durationMinutes),
        price: Number(form.price),
        barber_profile_id: profile.id,
      });
      if (error) throw error;
      setForm(INITIAL_FORM);
      await loadServices();
    } catch {
      setError('Could not add the service. Check the details and try again.');
    } finally {
      setIsAdding(false);
    }
  }

  function startEdit(service) {
    setEditingId(service.id);
    setEditForm(toEditForm(service));
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm(INITIAL_FORM);
  }

  async function saveEdit(id) {
    setIsSaving(true);
    try {
      const { data, error } = await supabase
        .from('services')
        .update({
          name: editForm.name,
          description: editForm.description || null,
          duration_minutes: Number(editForm.durationMinutes),
          price: Number(editForm.price),
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      setServices((current) => current.map((s) => (s.id === id ? data : s)));
      cancelEdit();
    } catch {
      setError('Could not save changes. Check the details and try again.');
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleActive(service) {
    const { data, error } = await supabase
      .from('services')
      .update({ active: !service.active })
      .eq('id', service.id)
      .select()
      .single();
    if (error) return;
    setServices((current) => current.map((s) => (s.id === service.id ? data : s)));
  }

  return (
    <div>
      <title>Services — Dashboard</title>

      <div className="page-header">
        <h1 className="page-header__title">Services</h1>
        <p className="page-header__subtitle">What you offer, how long it takes, and what it costs.</p>
      </div>

      <div className="panel">
        <h2 className="panel__title">Add a Service</h2>
        <form className="inline-form" onSubmit={handleAdd}>
          <div className="form-field">
            <label className="form-label" htmlFor="service-name">Name</label>
            <input
              id="service-name"
              className="form-input"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="service-description">Description</label>
            <input
              id="service-description"
              className="form-input"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="service-duration">Duration (min)</label>
            <input
              id="service-duration"
              type="number"
              min="5"
              max="600"
              className="form-input"
              value={form.durationMinutes}
              onChange={(e) => setForm((f) => ({ ...f, durationMinutes: e.target.value }))}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="service-price">Price ($)</label>
            <input
              id="service-price"
              type="number"
              min="0"
              step="0.01"
              className="form-input"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              required
            />
          </div>
          <Button type="submit" variant="primary" size="md" disabled={isAdding}>
            {isAdding ? 'Adding…' : 'Add Service'}
          </Button>
        </form>
      </div>

      <div className="panel">
        <h2 className="panel__title">All Services</h2>
        {!isLoading && services.length === 0 && (
          <div className="empty-state">No services yet — add your first one above.</div>
        )}
        {services.length > 0 && (
          <table className="dash-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Duration</th>
                <th>Price</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {services.map((service) =>
                editingId === service.id ? (
                  <tr key={service.id}>
                    <td colSpan={5}>
                      <div className="inline-form" style={{ padding: '0.5rem 0' }}>
                        <div className="form-field">
                          <label className="form-label" htmlFor="edit-name">Name</label>
                          <input
                            id="edit-name"
                            className="form-input"
                            value={editForm.name}
                            onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                          />
                        </div>
                        <div className="form-field">
                          <label className="form-label" htmlFor="edit-description">Description</label>
                          <input
                            id="edit-description"
                            className="form-input"
                            value={editForm.description}
                            onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                          />
                        </div>
                        <div className="form-field">
                          <label className="form-label" htmlFor="edit-duration">Duration (min)</label>
                          <input
                            id="edit-duration"
                            type="number"
                            min="5"
                            max="600"
                            className="form-input"
                            value={editForm.durationMinutes}
                            onChange={(e) => setEditForm((f) => ({ ...f, durationMinutes: e.target.value }))}
                          />
                        </div>
                        <div className="form-field">
                          <label className="form-label" htmlFor="edit-price">Price ($)</label>
                          <input
                            id="edit-price"
                            type="number"
                            min="0"
                            step="0.01"
                            className="form-input"
                            value={editForm.price}
                            onChange={(e) => setEditForm((f) => ({ ...f, price: e.target.value }))}
                          />
                        </div>
                        <Button type="button" variant="primary" size="md" disabled={isSaving} onClick={() => saveEdit(service.id)}>
                          {isSaving ? 'Saving…' : 'Save'}
                        </Button>
                        <Button type="button" variant="secondary" size="md" onClick={cancelEdit}>
                          Cancel
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={service.id}>
                    <td>{service.name}</td>
                    <td>{service.duration_minutes} min</td>
                    <td>${Number(service.price).toFixed(2)}</td>
                    <td>
                      <Badge variant={service.active ? 'success' : 'neutral'}>
                        {service.active ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="dash-table__actions">
                      <button className="icon-btn" type="button" onClick={() => startEdit(service)}>
                        Edit
                      </button>
                      <button className="icon-btn" type="button" onClick={() => toggleActive(service)}>
                        {service.active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        )}
        {error && <div className="auth-form__error" style={{ marginTop: '1rem' }}>{error}</div>}
      </div>
    </div>
  );
}

export default ServicesPage;

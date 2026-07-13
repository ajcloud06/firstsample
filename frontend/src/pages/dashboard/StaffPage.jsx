import { useEffect, useState } from 'react';
import { supabase } from '@/services/supabase/client.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import Button from '@/components/ui/Button.jsx';
import Badge from '@/components/ui/Badge.jsx';
import { staffPhotoUrl, initials } from '@/utils/availability.js';
import '@/styles/dashboard/dashboard-shared.css';
import '@/styles/dashboard/staff.css';
import '@/styles/auth/auth.css';

const INITIAL_FORM = { name: '', role: '', openTime: '09:00', closeTime: '18:00' };
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function toEditForm(staff) {
  return {
    name: staff.name,
    role: staff.role ?? '',
    openTime: staff.open_time.slice(0, 5),
    closeTime: staff.close_time.slice(0, 5),
  };
}

function validatePhoto(file) {
  if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
    return 'Photo must be a JPEG, PNG, or WebP image.';
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return 'Photo must be under 5MB.';
  }
  return '';
}

function StaffAvatar({ photoPath, name }) {
  const url = staffPhotoUrl(photoPath);
  return url ? (
    <img className="staff-avatar" src={url} alt={name} />
  ) : (
    <span className="staff-avatar staff-avatar--fallback" aria-hidden="true">
      {initials(name)}
    </span>
  );
}

function StaffPage() {
  const { profile } = useAuth();
  const [staff, setStaff] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState(INITIAL_FORM);
  const [photoFile, setPhotoFile] = useState(null);
  const [isAdding, setIsAdding] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(INITIAL_FORM);
  const [editPhotoFile, setEditPhotoFile] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  async function loadStaff() {
    const { data } = await supabase.from('barbers').select('*').order('name');
    setStaff(data ?? []);
  }

  useEffect(() => {
    loadStaff().finally(() => setIsLoading(false));
  }, []);

  function handlePhotoChange(event, setFile) {
    setError('');
    const file = event.target.files?.[0];
    if (!file) {
      setFile(null);
      return;
    }
    const validationError = validatePhoto(file);
    if (validationError) {
      setError(validationError);
      event.target.value = '';
      setFile(null);
      return;
    }
    setFile(file);
  }

  async function uploadPhoto(staffId, file) {
    const ext = file.name.split('.').pop();
    const path = `${profile.id}/${staffId}-${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage.from('barber-photos').upload(path, file);
    if (uploadError) throw uploadError;
    return path;
  }

  async function handleAdd(event) {
    event.preventDefault();
    setError('');
    setIsAdding(true);
    try {
      const staffId = crypto.randomUUID();
      const photoPath = photoFile ? await uploadPhoto(staffId, photoFile) : null;

      const { error } = await supabase.from('barbers').insert({
        id: staffId,
        barber_profile_id: profile.id,
        name: form.name,
        role: form.role || null,
        open_time: form.openTime,
        close_time: form.closeTime,
        photo_path: photoPath,
      });
      if (error) throw error;
      setForm(INITIAL_FORM);
      setPhotoFile(null);
      await loadStaff();
    } catch {
      setError('Could not add the staff member. Check the details and try again.');
    } finally {
      setIsAdding(false);
    }
  }

  function startEdit(member) {
    setEditingId(member.id);
    setEditForm(toEditForm(member));
    setEditPhotoFile(null);
    setError('');
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm(INITIAL_FORM);
    setEditPhotoFile(null);
  }

  async function saveEdit(id) {
    setIsSaving(true);
    setError('');
    try {
      const photoPath = editPhotoFile ? await uploadPhoto(id, editPhotoFile) : undefined;
      const { data, error } = await supabase
        .from('barbers')
        .update({
          name: editForm.name,
          role: editForm.role || null,
          open_time: editForm.openTime,
          close_time: editForm.closeTime,
          ...(photoPath !== undefined && { photo_path: photoPath }),
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      setStaff((current) => current.map((s) => (s.id === id ? data : s)));
      cancelEdit();
    } catch {
      setError('Could not save changes. Check the details and try again.');
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleActive(member) {
    setError('');
    if (member.active) {
      const { count } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .eq('barber_id', member.id)
        .eq('status', 'SCHEDULED')
        .gt('start_time', new Date().toISOString());

      if (count > 0) {
        const proceed = window.confirm(
          `This staff member has ${count} upcoming appointment${count === 1 ? '' : 's'} — ` +
            `they'll stay valid, but no new bookings can be made with them. Continue?`
        );
        if (!proceed) return;
      }
    }

    const { data, error } = await supabase
      .from('barbers')
      .update({ active: !member.active })
      .eq('id', member.id)
      .select()
      .single();
    if (error) return;
    setStaff((current) => current.map((s) => (s.id === member.id ? data : s)));
  }

  return (
    <div>
      <title>Staff — Dashboard</title>

      <div className="page-header">
        <h1 className="page-header__title">Staff</h1>
        <p className="page-header__subtitle">
          Add barbers who work at your shop — clients can pick a specific one when booking.
        </p>
      </div>

      <div className="panel">
        <h2 className="panel__title">Add a Staff Member</h2>
        <form className="inline-form" onSubmit={handleAdd}>
          <div className="form-field">
            <label className="form-label" htmlFor="staff-name">Name</label>
            <input
              id="staff-name"
              className="form-input"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="staff-role">Role</label>
            <input
              id="staff-role"
              className="form-input"
              placeholder="e.g. Senior Barber"
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="staff-open">Opens at</label>
            <input
              id="staff-open"
              type="time"
              className="form-input"
              value={form.openTime}
              onChange={(e) => setForm((f) => ({ ...f, openTime: e.target.value }))}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="staff-close">Closes at</label>
            <input
              id="staff-close"
              type="time"
              className="form-input"
              value={form.closeTime}
              onChange={(e) => setForm((f) => ({ ...f, closeTime: e.target.value }))}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="staff-photo">Photo</label>
            <input
              id="staff-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="form-input"
              onChange={(e) => handlePhotoChange(e, setPhotoFile)}
            />
          </div>
          <Button type="submit" variant="primary" size="md" disabled={isAdding}>
            {isAdding ? 'Adding…' : 'Add Staff Member'}
          </Button>
        </form>
      </div>

      <div className="panel">
        <h2 className="panel__title">All Staff</h2>
        {!isLoading && staff.length === 0 && (
          <div className="empty-state">
            No staff yet — the shop itself is treated as the sole barber until you add one.
          </div>
        )}
        {staff.length > 0 && (
          <table className="dash-table">
            <thead>
              <tr>
                <th></th>
                <th>Name</th>
                <th>Role</th>
                <th>Hours</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {staff.map((member) =>
                editingId === member.id ? (
                  <tr key={member.id}>
                    <td colSpan={6}>
                      <div className="inline-form" style={{ padding: '0.5rem 0' }}>
                        <div className="form-field">
                          <label className="form-label" htmlFor="edit-staff-name">Name</label>
                          <input
                            id="edit-staff-name"
                            className="form-input"
                            value={editForm.name}
                            onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                          />
                        </div>
                        <div className="form-field">
                          <label className="form-label" htmlFor="edit-staff-role">Role</label>
                          <input
                            id="edit-staff-role"
                            className="form-input"
                            value={editForm.role}
                            onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))}
                          />
                        </div>
                        <div className="form-field">
                          <label className="form-label" htmlFor="edit-staff-open">Opens at</label>
                          <input
                            id="edit-staff-open"
                            type="time"
                            className="form-input"
                            value={editForm.openTime}
                            onChange={(e) => setEditForm((f) => ({ ...f, openTime: e.target.value }))}
                          />
                        </div>
                        <div className="form-field">
                          <label className="form-label" htmlFor="edit-staff-close">Closes at</label>
                          <input
                            id="edit-staff-close"
                            type="time"
                            className="form-input"
                            value={editForm.closeTime}
                            onChange={(e) => setEditForm((f) => ({ ...f, closeTime: e.target.value }))}
                          />
                        </div>
                        <div className="form-field">
                          <label className="form-label" htmlFor="edit-staff-photo">Replace photo</label>
                          <input
                            id="edit-staff-photo"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="form-input"
                            onChange={(e) => handlePhotoChange(e, setEditPhotoFile)}
                          />
                        </div>
                        <Button type="button" variant="primary" size="md" disabled={isSaving} onClick={() => saveEdit(member.id)}>
                          {isSaving ? 'Saving…' : 'Save'}
                        </Button>
                        <Button type="button" variant="secondary" size="md" onClick={cancelEdit}>
                          Cancel
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={member.id}>
                    <td>
                      <StaffAvatar photoPath={member.photo_path} name={member.name} />
                    </td>
                    <td>{member.name}</td>
                    <td>{member.role || '—'}</td>
                    <td>{member.open_time.slice(0, 5)} – {member.close_time.slice(0, 5)}</td>
                    <td>
                      <Badge variant={member.active ? 'success' : 'neutral'}>
                        {member.active ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="dash-table__actions">
                      <button className="icon-btn" type="button" onClick={() => startEdit(member)}>
                        Edit
                      </button>
                      <button className="icon-btn" type="button" onClick={() => toggleActive(member)}>
                        {member.active ? 'Deactivate' : 'Activate'}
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

export default StaffPage;

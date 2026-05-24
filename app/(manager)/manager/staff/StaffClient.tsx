'use client';
import { useEffect, useState } from 'react';
import Nav from '@/components/Nav';

interface User { id: number; name: string; email: string; role: string; }

export default function StaffClient({ manager }: { manager: { name: string; role: 'manager' | 'bartender' } }) {
  const [staff, setStaff] = useState<User[]>([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'bartender' });
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);

  async function load() {
    const r = await fetch('/api/manager/staff');
    setStaff(await r.json());
  }

  useEffect(() => { load(); }, []);

  async function addStaff(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/manager/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error); return; }
    setForm({ name: '', email: '', password: '', role: 'bartender' });
    setShowForm(false);
    load();
  }

  async function removeStaff(id: number) {
    if (!confirm('Remove this staff member?')) return;
    await fetch('/api/manager/staff', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    load();
  }

  return (
    <>
      <Nav role={manager.role} name={manager.name} />
      <main className="max-w-2xl mx-auto p-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold">Staff</h1>
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-blue-700 transition"
          >
            + Add staff
          </button>
        </div>

        {showForm && (
          <form onSubmit={addStaff} className="bg-white border border-gray-100 rounded-2xl p-4 mb-4 space-y-3">
            <h2 className="font-semibold">New staff member</h2>
            {error && <p className="text-red-600 text-sm bg-red-50 rounded-lg p-2">{error}</p>}
            <input
              required placeholder="Full name"
              value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className="w-full border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              required type="email" placeholder="Email"
              value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              className="w-full border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              required type="password" placeholder="Temporary password" minLength={6}
              value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              className="w-full border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
              className="w-full border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="bartender">Bartender</option>
              <option value="manager">Manager</option>
            </select>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 bg-blue-600 text-white rounded-xl py-3 font-semibold hover:bg-blue-700 transition">
                Add
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="flex-1 bg-gray-100 rounded-xl py-3 font-semibold hover:bg-gray-200 transition">
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {staff.map(s => (
            <div key={s.id} className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="font-medium">{s.name}</p>
                <p className="text-sm text-gray-500">{s.email}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full ${s.role === 'manager' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                  {s.role}
                </span>
              </div>
              {s.role !== 'manager' && (
                <button
                  onClick={() => removeStaff(s.id)}
                  className="text-red-400 hover:text-red-600 text-sm px-3 py-1 rounded-lg hover:bg-red-50 transition"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
      </main>
    </>
  );
}

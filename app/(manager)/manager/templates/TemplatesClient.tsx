'use client';
import { useEffect, useState } from 'react';
import Nav from '@/components/Nav';

const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

interface Template {
  id: number; name: string; day_of_week: number;
  start_time: string; end_time: string; bartenders_needed: number; active: number;
}

export default function TemplatesClient({ manager }: { manager: { name: string; role: 'manager' | 'bartender' } }) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [form, setForm] = useState({ name: '', day_of_week: '4', start_time: '17:30', end_time: '23:00', bartenders_needed: '1' });
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    const r = await fetch('/api/manager/templates');
    setTemplates(await r.json());
  }

  useEffect(() => { load(); }, []);

  async function addTemplate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/manager/templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        day_of_week: Number(form.day_of_week),
        bartenders_needed: Number(form.bartenders_needed),
      }),
    });
    if (!res.ok) { const d = await res.json(); setError(d.error); return; }
    setShowForm(false);
    setForm({ name: '', day_of_week: '4', start_time: '17:30', end_time: '23:00', bartenders_needed: '1' });
    load();
  }

  async function deleteTemplate(id: number) {
    if (!confirm('Delete this shift template?')) return;
    await fetch('/api/manager/templates', {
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
          <div>
            <h1 className="text-xl font-bold">Shift Templates</h1>
            <p className="text-sm text-gray-500">Define what shifts exist each week</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-blue-700 transition"
          >
            + Add shift
          </button>
        </div>

        {showForm && (
          <form onSubmit={addTemplate} className="bg-white border border-gray-100 rounded-2xl p-4 mb-4 space-y-3">
            <h2 className="font-semibold">New shift template</h2>
            {error && <p className="text-red-600 text-sm bg-red-50 rounded-lg p-2">{error}</p>}
            <div>
              <label className="text-sm font-medium block mb-1">Shift name</label>
              <input
                required placeholder="e.g. Thursday Night"
                value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className="w-full border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Day of week</label>
              <select
                value={form.day_of_week} onChange={e => setForm(f => ({ ...f, day_of_week: e.target.value }))}
                className="w-full border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium block mb-1">Start time</label>
                <input
                  type="time" required
                  value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))}
                  className="w-full border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">End time</label>
                <input
                  type="time" required
                  value={form.end_time} onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))}
                  className="w-full border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Bartenders needed</label>
              <input
                type="number" min={1} max={10} required
                value={form.bartenders_needed} onChange={e => setForm(f => ({ ...f, bartenders_needed: e.target.value }))}
                className="w-full border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 bg-blue-600 text-white rounded-xl py-3 font-semibold hover:bg-blue-700 transition">Save</button>
              <button type="button" onClick={() => setShowForm(false)} className="flex-1 bg-gray-100 rounded-xl py-3 font-semibold hover:bg-gray-200 transition">Cancel</button>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {templates.length === 0 && !showForm && (
            <p className="text-center text-gray-400 py-8">No shift templates yet. Add one to get started.</p>
          )}
          {templates.map(t => (
            <div key={t.id} className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="font-medium">{t.name}</p>
                <p className="text-sm text-gray-500">{DAYS[t.day_of_week]} · {t.start_time} – {t.end_time}</p>
                <p className="text-sm text-gray-500">{t.bartenders_needed} bartender{t.bartenders_needed !== 1 ? 's' : ''} needed</p>
              </div>
              <button
                onClick={() => deleteTemplate(t.id)}
                className="text-red-400 hover:text-red-600 text-sm px-3 py-1 rounded-lg hover:bg-red-50 transition"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </main>
    </>
  );
}

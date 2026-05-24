'use client';
import { useEffect, useState } from 'react';
import Nav from '@/components/Nav';

const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

interface Rule { id: number; type: string; user_id: number | null; day_of_week: number | null; value: number | null; label: string; priority: number; user_name?: string; }
interface User { id: number; name: string; }

const RULE_TYPES = [
  { value: 'always_on', label: 'Always schedule [person] on [day]' },
  { value: 'max_shifts_per_week', label: 'Maximum shifts per week' },
  { value: 'min_hours_per_month', label: 'Minimum hours per month' },
  { value: 'distribute_evenly', label: 'Distribute remaining shifts evenly' },
];

export default function RulesClient({ manager }: { manager: { name: string; role: 'manager' | 'bartender' } }) {
  const [rules, setRules] = useState<Rule[]>([]);
  const [staff, setStaff] = useState<User[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState('always_on');
  const [userId, setUserId] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState('4');
  const [value, setValue] = useState('');

  async function load() {
    const [r, s] = await Promise.all([fetch('/api/manager/rules'), fetch('/api/manager/staff')]);
    setRules(await r.json());
    const allStaff: User[] = await s.json();
    setStaff(allStaff.filter(s => (s as unknown as { role: string }).role === 'bartender'));
  }

  useEffect(() => { load(); }, []);

  function buildLabel() {
    const person = staff.find(s => String(s.id) === userId)?.name || 'everyone';
    if (type === 'always_on') return `Always schedule ${person} on ${DAYS[Number(dayOfWeek)]}`;
    if (type === 'max_shifts_per_week') return `Max ${value} shifts/week${userId ? ` for ${person}` : ' (all staff)'}`;
    if (type === 'min_hours_per_month') return `Min ${value} hours/month for ${person}`;
    if (type === 'distribute_evenly') return 'Distribute remaining shifts evenly';
    return '';
  }

  async function addRule(e: React.FormEvent) {
    e.preventDefault();
    await fetch('/api/manager/rules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type,
        user_id: userId ? Number(userId) : null,
        day_of_week: type === 'always_on' ? Number(dayOfWeek) : null,
        value: value ? Number(value) : null,
        label: buildLabel(),
        priority: type === 'always_on' ? 10 : 0,
      }),
    });
    setShowForm(false);
    setUserId(''); setValue('');
    load();
  }

  async function deleteRule(id: number) {
    await fetch('/api/manager/rules', {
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
            <h1 className="text-xl font-bold">Scheduling Rules</h1>
            <p className="text-sm text-gray-500">Rules applied when generating the schedule</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-blue-700 transition"
          >
            + Add rule
          </button>
        </div>

        {showForm && (
          <form onSubmit={addRule} className="bg-white border border-gray-100 rounded-2xl p-4 mb-4 space-y-3">
            <h2 className="font-semibold">New rule</h2>

            <div>
              <label className="text-sm font-medium block mb-1">Rule type</label>
              <select
                value={type} onChange={e => setType(e.target.value)}
                className="w-full border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {RULE_TYPES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>

            {(type === 'always_on' || type === 'min_hours_per_month' || type === 'max_shifts_per_week') && (
              <div>
                <label className="text-sm font-medium block mb-1">
                  {type === 'max_shifts_per_week' ? 'Person (leave blank for all)' : 'Person'}
                </label>
                <select
                  value={userId} onChange={e => setUserId(e.target.value)}
                  className="w-full border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required={type !== 'max_shifts_per_week'}
                >
                  <option value="">-- Select person --</option>
                  {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            )}

            {type === 'always_on' && (
              <div>
                <label className="text-sm font-medium block mb-1">Day of week</label>
                <select
                  value={dayOfWeek} onChange={e => setDayOfWeek(e.target.value)}
                  className="w-full border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
                </select>
              </div>
            )}

            {(type === 'max_shifts_per_week' || type === 'min_hours_per_month') && (
              <div>
                <label className="text-sm font-medium block mb-1">
                  {type === 'max_shifts_per_week' ? 'Max shifts per week' : 'Min hours per month'}
                </label>
                <input
                  type="number" min={1} required
                  value={value} onChange={e => setValue(e.target.value)}
                  className="w-full border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            {buildLabel() && (
              <p className="text-sm bg-blue-50 text-blue-700 rounded-lg p-3">
                Rule: <strong>{buildLabel()}</strong>
              </p>
            )}

            <div className="flex gap-2">
              <button type="submit" className="flex-1 bg-blue-600 text-white rounded-xl py-3 font-semibold hover:bg-blue-700 transition">Save rule</button>
              <button type="button" onClick={() => setShowForm(false)} className="flex-1 bg-gray-100 rounded-xl py-3 font-semibold hover:bg-gray-200 transition">Cancel</button>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {rules.length === 0 && !showForm && (
            <p className="text-center text-gray-400 py-8">No rules yet. Shifts will be distributed evenly by default.</p>
          )}
          {rules.map(r => (
            <div key={r.id} className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="font-medium">{r.label}</p>
                {r.priority > 0 && <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">Priority</span>}
              </div>
              <button
                onClick={() => deleteRule(r.id)}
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

import { dbAll } from './db';

interface ShiftTemplate {
  id: number; name: string; day_of_week: number;
  start_time: string; end_time: string; bartenders_needed: number;
}
interface Rule {
  type: string; user_id: number | null; day_of_week: number | null; value: number | null;
}
interface User { id: number; name: string; }
interface AvailRow { user_id: number; unavailable_dates: string; }

function getDatesInMonth(year: number, month: number): Date[] {
  const dates: Date[] = [];
  const d = new Date(year, month - 1, 1);
  while (d.getMonth() === month - 1) { dates.push(new Date(d)); d.setDate(d.getDate() + 1); }
  return dates;
}
function dateStr(d: Date) { return d.toISOString().split('T')[0]; }
function shiftHours(start: string, end: string) {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  let mins = (eh * 60 + em) - (sh * 60 + sm);
  if (mins < 0) mins += 24 * 60;
  return mins / 60;
}

export async function generateSchedule(year: number, month: number) {
  const templates = await dbAll<ShiftTemplate>('SELECT * FROM shift_templates WHERE active = 1');
  const rules = await dbAll<Rule>('SELECT * FROM scheduling_rules ORDER BY priority DESC');
  const bartenders = await dbAll<User>("SELECT id, name FROM users WHERE role = 'bartender'");
  const availRows = await dbAll<AvailRow>(
    'SELECT user_id, unavailable_dates FROM availability WHERE year = ? AND month = ?',
    [year, month]
  );

  const unavailMap: Record<number, Set<string>> = {};
  for (const row of availRows) unavailMap[row.user_id] = new Set(JSON.parse(row.unavailable_dates));

  const maxShiftsPerWeek: Record<number, number> = {};
  const alwaysOn: Array<{ userId: number; dayOfWeek: number }> = [];

  for (const rule of rules) {
    if (rule.type === 'max_shifts_per_week' && rule.value !== null) {
      if (rule.user_id) maxShiftsPerWeek[rule.user_id] = rule.value;
      else bartenders.forEach(b => { maxShiftsPerWeek[b.id] = rule.value!; });
    }
    if (rule.type === 'always_on' && rule.user_id !== null && rule.day_of_week !== null) {
      alwaysOn.push({ userId: rule.user_id, dayOfWeek: rule.day_of_week });
    }
  }

  const assignmentsByUser: Record<number, Array<{ date: string }>> = {};
  const hoursThisMonth: Record<number, number> = {};
  bartenders.forEach(b => { assignmentsByUser[b.id] = []; hoursThisMonth[b.id] = 0; });

  const results: Array<{
    date: string; templateId: number; startTime: string; endTime: string;
    assignedUsers: Array<{ userId: number; conflict: boolean }>;
  }> = [];

  for (const date of getDatesInMonth(year, month)) {
    const dow = date.getDay();
    const ds = dateStr(date);
    for (const tmpl of templates.filter(t => t.day_of_week === dow)) {
      const hours = shiftHours(tmpl.start_time, tmpl.end_time);
      const assigned: Array<{ userId: number; conflict: boolean }> = [];

      // Priority: always_on rules first
      for (const r of alwaysOn.filter(r => r.dayOfWeek === dow)) {
        if (assigned.length >= tmpl.bartenders_needed) break;
        if (assigned.some(a => a.userId === r.userId)) continue;
        if (!bartenders.some(b => b.id === r.userId)) continue;
        assigned.push({ userId: r.userId, conflict: unavailMap[r.userId]?.has(ds) ?? false });
        assignmentsByUser[r.userId].push({ date: ds });
        hoursThisMonth[r.userId] += hours;
      }

      // Fill remaining by even distribution
      while (assigned.length < tmpl.bartenders_needed) {
        const candidates = bartenders
          .filter(b => !assigned.some(a => a.userId === b.id))
          .filter(b => {
            if (!maxShiftsPerWeek[b.id]) return true;
            const weekStart = new Date(date);
            weekStart.setDate(date.getDate() - date.getDay());
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 6);
            const count = assignmentsByUser[b.id].filter(a => {
              const ad = new Date(a.date);
              return ad >= weekStart && ad <= weekEnd;
            }).length;
            return count < maxShiftsPerWeek[b.id];
          })
          .sort((a, b) => {
            const au = unavailMap[a.id]?.has(ds) ? 1 : 0;
            const bu = unavailMap[b.id]?.has(ds) ? 1 : 0;
            if (au !== bu) return au - bu;
            return hoursThisMonth[a.id] - hoursThisMonth[b.id];
          });
        if (!candidates.length) break;
        const pick = candidates[0];
        assigned.push({ userId: pick.id, conflict: unavailMap[pick.id]?.has(ds) ?? false });
        assignmentsByUser[pick.id].push({ date: ds });
        hoursThisMonth[pick.id] += hours;
      }

      results.push({ date: ds, templateId: tmpl.id, startTime: tmpl.start_time, endTime: tmpl.end_time, assignedUsers: assigned });
    }
  }

  return results;
}

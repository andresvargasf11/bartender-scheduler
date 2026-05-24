import { NextRequest, NextResponse } from 'next/server';
import { dbAll, dbRun, initSchema } from '@/lib/db';
import { getSession } from '@/lib/auth';

async function requireManager() {
  const session = await getSession();
  if (!session || session.role !== 'manager') throw new Error('Unauthorized');
}

export async function GET() {
  try { await requireManager(); } catch { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }
  await initSchema();
  return NextResponse.json(await dbAll('SELECT * FROM shift_templates ORDER BY day_of_week, start_time'));
}

export async function POST(req: NextRequest) {
  try { await requireManager(); } catch { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }
  await initSchema();
  const { name, day_of_week, start_time, end_time, bartenders_needed } = await req.json();
  if (!name || day_of_week === undefined || !start_time || !end_time) {
    return NextResponse.json({ error: 'All fields required' }, { status: 400 });
  }
  const r = await dbRun(
    'INSERT INTO shift_templates (name, day_of_week, start_time, end_time, bartenders_needed) VALUES (?,?,?,?,?)',
    [name, day_of_week, start_time, end_time, bartenders_needed || 1]
  );
  return NextResponse.json({ id: r.lastInsertRowid, name, day_of_week, start_time, end_time, bartenders_needed: bartenders_needed || 1 });
}

export async function PUT(req: NextRequest) {
  try { await requireManager(); } catch { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }
  await initSchema();
  const { id, name, day_of_week, start_time, end_time, bartenders_needed, active } = await req.json();
  await dbRun(
    'UPDATE shift_templates SET name=?, day_of_week=?, start_time=?, end_time=?, bartenders_needed=?, active=? WHERE id=?',
    [name, day_of_week, start_time, end_time, bartenders_needed, active ?? 1, id]
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  try { await requireManager(); } catch { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }
  await initSchema();
  const { id } = await req.json();
  await dbRun('DELETE FROM shift_templates WHERE id = ?', [id]);
  return NextResponse.json({ ok: true });
}

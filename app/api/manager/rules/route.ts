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
  const rules = await dbAll(`
    SELECT r.*, u.name as user_name
    FROM scheduling_rules r
    LEFT JOIN users u ON r.user_id = u.id
    ORDER BY r.priority DESC, r.id
  `);
  return NextResponse.json(rules);
}

export async function POST(req: NextRequest) {
  try { await requireManager(); } catch { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }
  await initSchema();
  const { type, user_id, day_of_week, value, label, priority } = await req.json();
  if (!type || !label) return NextResponse.json({ error: 'Type and label required' }, { status: 400 });
  const r = await dbRun(
    'INSERT INTO scheduling_rules (type, user_id, day_of_week, value, label, priority) VALUES (?,?,?,?,?,?)',
    [type, user_id || null, day_of_week ?? null, value ?? null, label, priority || 0]
  );
  return NextResponse.json({ id: r.lastInsertRowid });
}

export async function DELETE(req: NextRequest) {
  try { await requireManager(); } catch { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }
  await initSchema();
  const { id } = await req.json();
  await dbRun('DELETE FROM scheduling_rules WHERE id = ?', [id]);
  return NextResponse.json({ ok: true });
}

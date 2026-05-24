import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { dbAll, dbRun, initSchema } from '@/lib/db';
import { getSession } from '@/lib/auth';

async function requireManager() {
  const session = await getSession();
  if (!session || session.role !== 'manager') throw new Error('Unauthorized');
  return session;
}

export async function GET() {
  try { await requireManager(); } catch { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }
  await initSchema();
  const staff = await dbAll('SELECT id, name, email, role FROM users ORDER BY role, name');
  return NextResponse.json(staff);
}

export async function POST(req: NextRequest) {
  try { await requireManager(); } catch { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }
  await initSchema();
  const { name, email, password, role } = await req.json();
  if (!name || !email || !password) {
    return NextResponse.json({ error: 'Name, email, and password required' }, { status: 400 });
  }
  const hash = await bcrypt.hash(password, 10);
  try {
    const r = await dbRun(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, email.toLowerCase().trim(), hash, role || 'bartender']
    );
    return NextResponse.json({ id: r.lastInsertRowid, name, email, role: role || 'bartender' });
  } catch {
    return NextResponse.json({ error: 'Email already in use' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try { await requireManager(); } catch { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }
  await initSchema();
  const { id } = await req.json();
  await dbRun("DELETE FROM users WHERE id = ? AND role != 'manager'", [id]);
  return NextResponse.json({ ok: true });
}

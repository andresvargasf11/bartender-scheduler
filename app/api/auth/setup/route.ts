import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { dbGet, dbRun, initSchema } from '@/lib/db';

export async function POST(req: NextRequest) {
  await initSchema();
  const existing = await dbGet("SELECT id FROM users WHERE role = 'manager'");
  if (existing) {
    return NextResponse.json({ error: 'Manager account already exists' }, { status: 400 });
  }

  const { name, email, password } = await req.json();
  if (!name || !email || !password) {
    return NextResponse.json({ error: 'Name, email, and password required' }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
  }

  const hash = await bcrypt.hash(password, 10);
  await dbRun('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', [
    name, email.toLowerCase().trim(), hash, 'manager',
  ]);

  return NextResponse.json({ ok: true });
}

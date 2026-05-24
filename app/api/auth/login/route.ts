import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { dbGet, initSchema } from '@/lib/db';
import { createSession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  await initSchema();
  const { email, password } = await req.json();
  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password required' }, { status: 400 });
  }

  const user = await dbGet<{
    id: number; name: string; email: string; password_hash: string; role: string;
  }>('SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()]);

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }

  await createSession({ id: user.id, name: user.name, email: user.email, role: user.role as 'manager' | 'bartender' });
  return NextResponse.json({ role: user.role, name: user.name });
}

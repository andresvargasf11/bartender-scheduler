import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import StaffClient from './StaffClient';

export default async function StaffPage() {
  const session = await getSession();
  if (!session || session.role !== 'manager') redirect('/login');
  return <StaffClient manager={session} />;
}

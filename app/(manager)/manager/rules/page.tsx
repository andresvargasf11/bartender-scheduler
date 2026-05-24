import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import RulesClient from './RulesClient';

export default async function RulesPage() {
  const session = await getSession();
  if (!session || session.role !== 'manager') redirect('/login');
  return <RulesClient manager={session} />;
}

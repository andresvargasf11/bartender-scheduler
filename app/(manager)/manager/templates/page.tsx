import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import TemplatesClient from './TemplatesClient';

export default async function TemplatesPage() {
  const session = await getSession();
  if (!session || session.role !== 'manager') redirect('/login');
  return <TemplatesClient manager={session} />;
}

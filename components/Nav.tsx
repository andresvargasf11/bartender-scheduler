'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

interface NavProps {
  role: 'manager' | 'bartender';
  name: string;
}

const staffLinks = [
  { href: '/my-schedule', label: 'My Schedule' },
  { href: '/availability', label: 'My Availability' },
];

const managerLinks = [
  { href: '/manager/schedule', label: 'Schedule' },
  { href: '/manager/availability', label: 'Availability' },
  { href: '/manager/staff', label: 'Staff' },
  { href: '/manager/templates', label: 'Shifts' },
  { href: '/manager/rules', label: 'Rules' },
];

export default function Nav({ role, name }: NavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const links = role === 'manager' ? managerLinks : staffLinks;

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-10">
      <div className="max-w-2xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          <span className="font-bold text-blue-600">🍹 Bar Scheduler</span>
          <button onClick={logout} className="text-sm text-gray-500 hover:text-gray-800">
            Sign out
          </button>
        </div>
        <div className="flex gap-1 overflow-x-auto pb-2 -mx-1 px-1">
          {links.map(l => (
            <Link
              key={l.href}
              href={l.href}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                pathname === l.href
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>
      </div>
      <div className="max-w-2xl mx-auto px-4 pb-2">
        <span className="text-xs text-gray-400">Signed in as {name}{role === 'manager' ? ' (Manager)' : ''}</span>
      </div>
    </nav>
  );
}

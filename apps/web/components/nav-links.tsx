'use client';

import {
  CalendarDays,
  Megaphone,
  MessageCircle,
  Settings,
  UserRound,
  UsersRound,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const MEMBER = [
  { href: '/today', label: 'Today', Icon: CalendarDays },
  { href: '/assistant', label: 'Assistant', Icon: MessageCircle },
  { href: '/profile', label: 'Profile', Icon: UserRound },
];
const OWNER = [
  { href: '/admin', label: 'Members', Icon: UsersRound },
  { href: '/admin/announcements', label: 'Announce', Icon: Megaphone },
  { href: '/admin/settings', label: 'Settings', Icon: Settings },
];

/** Bar at the bottom on phones, inside the header on wider screens. */
export function MainNav({ area }: { area: 'member' | 'owner' }) {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 border-t bg-card pb-[env(safe-area-inset-bottom)] sm:static sm:border-0 sm:bg-transparent sm:pb-0"
    >
      <ul className="grid grid-cols-3 sm:flex sm:gap-1">
        {(area === 'owner' ? OWNER : MEMBER).map(({ href, label, Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={path === href ? 'page' : undefined}
              className="flex h-16 flex-col items-center justify-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:text-primary sm:h-10 sm:flex-row sm:gap-2 sm:rounded-md sm:px-3 sm:aria-[current=page]:bg-muted"
            >
              <Icon aria-hidden className="size-5 sm:size-4" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

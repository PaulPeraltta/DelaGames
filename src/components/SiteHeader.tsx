'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Shield, X } from 'lucide-react';
import { useState } from 'react';
import { ThemeToggle } from './ThemeToggle';
import { UserMenu } from './UserMenu';
import { cn } from '@/utils/cn';

const NAV_ITEMS = [
  { href: '/', label: 'Inicio' },
  { href: '/categorias', label: 'Categorías' },
  { href: '/juegos', label: 'Juegos' },
  { href: '/feedback', label: 'Feedback' },
  { href: '/acerca', label: 'Acerca de' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b-2 border-[var(--line)] bg-[var(--bg)]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-lg"
          onClick={() => setOpen(false)}
        >
          <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-[var(--line)] bg-[#1a1442] p-1.5 shadow-sm">
            <Image
              src="/branding/logo.png"
              alt="Logo Del.A"
              width={32}
              height={32}
              className="h-full w-full object-contain"
              priority
            />
          </span>
          <span className="hidden h-7 w-px bg-[var(--line)] sm:block" aria-hidden="true" />
          <span className="flex flex-col leading-none">
            <span className="text-xl font-extrabold tracking-tight text-[#1a1442] dark:text-[var(--gold)]">
              DELAGAMES
            </span>
            <span className="mt-0.5 text-xs font-semibold text-[var(--soft)]">
              Youth Up · Del.A
            </span>
          </span>
        </Link>

        <nav aria-label="Navegación principal" className="hidden items-center gap-1.5 lg:flex">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-xl px-3.5 py-2 text-sm font-bold transition',
                  active
                    ? 'bg-[var(--gold)] text-[#1a1442] shadow-[0_3px_0_var(--gold2)]'
                    : 'text-[var(--soft)] hover:bg-[var(--dim)] hover:text-[var(--ink)]',
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <UserMenu onNavigate={() => setOpen(false)} />
          <Link
            href="/admin"
            title="Panel administrativo (requiere rol autorizado)"
            className="hidden min-h-11 items-center gap-1.5 rounded-xl border-2 border-[var(--line)] bg-[var(--panel)] px-3 py-1.5 text-sm font-semibold text-[var(--soft)] transition hover:border-[var(--dash)] hover:text-[var(--ink)] md:inline-flex"
          >
            <Shield className="h-4 w-4" aria-hidden="true" />
            <span>Admin</span>
          </Link>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border-2 border-[var(--line)] bg-[var(--panel)] p-2 text-[var(--ink)] lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          aria-label="Navegación móvil"
          className="border-t-2 border-[var(--line)] bg-[var(--panel)] px-5 py-3 lg:hidden"
        >
          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    'rounded-xl px-3.5 py-2.5 text-sm font-bold',
                    active
                      ? 'bg-[var(--gold)] text-[#1a1442] shadow-[0_3px_0_var(--gold2)]'
                      : 'text-[var(--ink)] hover:bg-[var(--dim)]',
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="mt-1 inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-[var(--line)] px-3.5 py-2.5 text-sm font-semibold text-[var(--soft)]"
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
              <span>Administración</span>
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}

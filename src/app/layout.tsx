import type { Metadata } from 'next';
import './globals.css';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { SessionProvider } from '@/hooks/useSession';

export const metadata: Metadata = {
  title: {
    default: 'DelaGames — Plataforma de juegos Del.A',
    template: '%s · DelaGames',
  },
  description:
    'Plataforma web gratuita de juegos bíblicos y recreativos con identidad institucional Del.A para niños, adolescentes, jóvenes, adultos y familias.',
};

const THEME_INIT_SCRIPT = `
(function(){
  try {
    var pref = localStorage.getItem('delagames-theme') || 'system';
    var dark = pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Carga externa sin bloquear compilación offline (fallback a system-ui) */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Lexend:wght@400;600;800&display=swap"
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col overflow-x-clip antialiased">
        <SessionProvider>
          <SiteHeader />
          <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-6 sm:px-6 sm:py-8 lg:px-8">
            {children}
          </main>
          <SiteFooter />
        </SessionProvider>
      </body>
    </html>
  );
}

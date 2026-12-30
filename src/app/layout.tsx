import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/layout/header';
import { MobileNav } from '@/components/layout/mobile-nav';
import { Footer } from '@/components/layout/footer';
import { MotionProvider } from '@/components/motion/motion-provider';

const sansFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const monoFont = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

// Applies saved theme mode before first paint (dark near-black default,
// migrating seamlessly from legacy nuvellite_theme key if present).
const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem('llunori_theme')||localStorage.getItem('nuvellite_theme');if(m==='light'){document.documentElement.classList.remove('dark');document.documentElement.classList.add('light');document.documentElement.setAttribute('data-theme','light');}else{document.documentElement.classList.remove('light');document.documentElement.classList.add('dark');document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();`;

export const metadata: Metadata = {
  title: 'Llunori — Penanda tenang untuk tiap rilis baru',
  description:
    'Penanda tenang untuk tiap rilis baru manga dan light novel resmi Indonesia dari Elex Media Komputindo, m&c!, dan Phoenix Gramedia Indonesia.',
  keywords: [
    'llunori',
    'manga indonesia',
    'light novel indonesia',
    'elex media komputindo',
    'm&c! comics',
    'phoenix gramedia indonesia',
    'rabu rilis',
    'komik indonesia',
  ],
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/icon.svg',
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      data-theme="dark"
      className={`${sansFont.variable} ${monoFont.variable} dark`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-background text-editorial-body flex flex-col">
        <MotionProvider>
          <Header />
          <main className="flex-1 w-full min-w-0 pb-28 md:pb-20">{children}</main>
          <Footer />
          <MobileNav />
        </MotionProvider>
      </body>
    </html>
  );
}

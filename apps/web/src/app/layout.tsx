import type { Metadata, Viewport } from 'next';
import { Providers } from '@/components/Providers';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#0B1430',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'Wicket Royale — Your Cards. Your Strategy. Your Victory.',
  description:
    'Competitive multiplayer cricket trump card game across Test, ODI, and T20I formats.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black',
    title: 'Wicket Royale',
  },
  icons: {
    icon: '/images/wicket-royale-logo.jpg',
    apple: '/images/wicket-royale-logo.jpg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased">
        <div className="wr-rotate">
          <div role="alertdialog" aria-modal="true" aria-labelledby="rotate-title" aria-describedby="rotate-help" className="wr-rotate-card">
            <span aria-hidden="true" className="material-symbols-outlined text-5xl text-royal-gold">screen_rotation</span>
            <h1 id="rotate-title" className="mt-4 font-headline text-2xl font-bold">Rotate your device</h1>
            <p id="rotate-help" className="mt-2 text-sm text-secondary-text">Turn your screen sideways to use Wicket Royale.</p>
          </div>
        </div>
        <div className="wr-app"><Providers>{children}</Providers></div>
      </body>
    </html>
  );
}


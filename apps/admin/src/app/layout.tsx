import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NOIR STUDIO — Owner Admin Portal',
  description: 'Private Seller & Editor Admin Portal for NOIR STUDIO Algeria',
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body className="bg-white text-noir min-h-screen">{children}</body>
    </html>
  );
}

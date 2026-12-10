import type { Metadata } from 'next';
import './globals.css';
import { StoreProvider } from '@/context/StoreContext';
import { Navbar } from '@/components/Navbar';
import { MenuDrawer } from '@/components/MenuDrawer';
import { CartDrawer } from '@/components/CartDrawer';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'NOIR STUDIO — Contemporary Algerian Fashion',
  description:
    'Minimalist editorial fashion house in Algeria. Cash on delivery across all 58 Wilayas.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body className="font-sans bg-white text-noir min-h-screen flex flex-col">
        <StoreProvider>
          <Navbar />
          <MenuDrawer />
          <CartDrawer />
          <main className="flex-1">{children}</main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}

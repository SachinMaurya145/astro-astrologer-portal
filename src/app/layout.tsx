import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Astro Expert Portal",
  description: "Astrologer consultation management system",
};

import { SocketProvider } from '@/hooks/useSocket';
import { NotificationProvider } from '@/components/NotificationProvider';
import { Toaster } from 'react-hot-toast';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  console.log('RootLayout Rendered (Server Side)');
  return (
    <html lang="en">
      <body className="antialiased">
        <SocketProvider>
          <NotificationProvider>
            <Toaster position="top-center" reverseOrder={false} />
            {children}
          </NotificationProvider>
        </SocketProvider>
      </body>
    </html>
  );
}

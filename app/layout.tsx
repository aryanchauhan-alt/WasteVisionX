'use client'
import { useState, useEffect } from "react";
import "./globals.css"
import { Inter } from 'next/font/google';

import { Toaster } from 'react-hot-toast';
import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import { getAvailableRewards, getUserByEmail } from "@/utils/db/actions";
import { appMetadata } from "./metadata";


const inter = Inter({
  subsets: ['latin'],

})

export default function RootLayout({
  children
}: Readonly<
  { children: React.ReactNode }>) {
  const [sidebarOpen, setsidebarOpen] = useState(false);
  const [totalEarnings, setTotalEarnings] = useState(0);

  useEffect(() => {
    const fetchTotalEarnings = async () => {
      try {
        const userEmail = localStorage.getItem('userEmail');
        if (userEmail) {
          const user = await getUserByEmail(userEmail);
          if (user) {
            const availableRewards = await getAvailableRewards(user.id);
            const total = availableRewards.reduce((sum, reward) => sum + reward.cost, 0);
            setTotalEarnings(total);
          }
        }
      } catch (error) {
        console.error("Error fetching total earnings", error);
      }
    }
    fetchTotalEarnings();
  }, []);

  return (
    <html lang="en">
      <head>
        <title>{String(appMetadata.title) ?? 'WasteVisionX'}</title>
        <meta name="description" content={appMetadata.description ?? 'Default description'} />
      </head>
      <body className={inter.className}>
        <div className="min-h-screen bg-[#1a2e1a] text-[#f0e6d2]"> {/* Global Dark Theme */}
          {children}
        </div>
        <Toaster />
      </body>
    </html>
  );
}

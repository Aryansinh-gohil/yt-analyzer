import { useState } from 'react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

export default function AppLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-black text-[#E7E9EA] flex flex-col">
      <Navbar onToggleSidebar={() => setSidebarOpen((v) => !v)} />
      <div className="flex flex-1 max-w-[1360px] w-full mx-auto">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="flex-1 min-w-0 px-3 pt-4 pb-20 sm:px-5 sm:pt-5 md:pb-6 lg:px-6 lg:py-6">
          <div className="max-w-[1040px] mx-auto w-full">{children}</div>
        </main>
      </div>
    </div>
  );
}

import { Outlet } from 'react-router-dom';
import { SidebarProvider, useSidebar } from '../../context/SidebarContext';
import Sidebar from './Sidebar';
import MobileHeader from './MobileHeader';
import Navigation from './Navigation';

const LayoutContent = () => {
  const { collapsed } = useSidebar();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <MobileHeader />
      <Sidebar />
      <main className={`md:transition-all md:duration-200 ${collapsed ? 'md:ml-16' : 'md:ml-60'} px-4 sm:px-6 py-6 pb-24 md:pb-6`}>
        <div className="max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
      <Navigation />
    </div>
  );
};

const Layout = () => (
  <SidebarProvider>
    <LayoutContent />
  </SidebarProvider>
);

export default Layout;

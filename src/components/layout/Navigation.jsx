import { useState, useRef, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, TrendingUp, TrendingDown, Inbox, Users, ClipboardList, FileText, Download, Palette, Settings, MoreHorizontal, X } from 'lucide-react';

const Navigation = () => {
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef(null);

  const mobileMainItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/income', icon: TrendingUp, label: 'Einnahmen' },
    { to: '/expenses', icon: TrendingDown, label: 'Ausgaben' },
    { to: '/inbox', icon: Inbox, label: 'Posteingang' },
  ];

  const mobileMoreItems = [
    { to: '/customers', icon: Users, label: 'Kunden' },
    { to: '/quotes', icon: ClipboardList, label: 'Angebote' },
    { to: '/invoices', icon: FileText, label: 'Rechnungen' },
    { to: '/templates', icon: Palette, label: 'Templates' },
    { to: '/export', icon: Download, label: 'Export' },
    { to: '/settings', icon: Settings, label: 'Einstellungen' },
  ];

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 z-40">
      <div className="flex items-center justify-around px-1">
        {mobileMainItems.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setMoreOpen(false)}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-2 px-2 min-w-0 flex-1 text-center transition-colors ${
                isActive
                  ? 'text-primary dark:text-blue-400'
                  : 'text-gray-500 dark:text-gray-400'
              }`
            }
          >
            <Icon size={22} />
            <span className="text-[10px] font-medium truncate w-full">{label}</span>
          </NavLink>
        ))}

        {/* More button */}
        <div className="relative flex-1" ref={moreRef}>
          <button
            onClick={() => setMoreOpen(!moreOpen)}
            className={`flex flex-col items-center gap-0.5 py-2 px-2 w-full transition-colors ${
              moreOpen
                ? 'text-primary dark:text-blue-400'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            {moreOpen ? <X size={22} /> : <MoreHorizontal size={22} />}
            <span className="text-[10px] font-medium">Mehr</span>
          </button>

          {/* More popup menu */}
          {moreOpen && (
            <div className="absolute bottom-full right-0 mb-2 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg overflow-hidden">
              {mobileMoreItems.map(({ to, icon: Icon, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMoreOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'text-primary dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`
                  }
                >
                  <Icon size={20} />
                  {label}
                </NavLink>
              ))}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navigation;

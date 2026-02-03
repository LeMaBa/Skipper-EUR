import { Ship } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import UserMenu from './UserMenu';

const Header = () => {
  const { settings } = useApp();

  return (
    <header className="bg-white dark:bg-gray-900 shadow-sm border-b border-gray-200 dark:border-gray-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo und Titel */}
          <div className="flex items-center gap-3">
            <div className="bg-primary text-white p-2 rounded-lg">
              <Ship size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">Skipper EÜR</h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Geschäftsjahr {settings.year}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <UserMenu />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;

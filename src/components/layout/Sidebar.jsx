import { NavLink, useNavigate } from 'react-router-dom'
import {
  Ship, LayoutDashboard, TrendingUp, TrendingDown, Inbox,
  Users, ClipboardList, FileText, Palette, Download, Settings, LogOut,
  PanelLeftClose, PanelLeftOpen, Moon, Sun
} from 'lucide-react'
import { useSidebar } from '../../context/SidebarContext'
import { useAuth } from '../../context/AuthContext'
import { useApp } from '../../context/AppContext'
import { useTheme } from '../../context/ThemeContext'
import logger from '../../utils/logger'

const navGroups = [
  {
    items: [
      { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/income', icon: TrendingUp, label: 'Einnahmen' },
      { to: '/expenses', icon: TrendingDown, label: 'Ausgaben' },
      { to: '/inbox', icon: Inbox, label: 'Posteingang' },
    ]
  },
  {
    label: 'Verwaltung',
    items: [
      { to: '/customers', icon: Users, label: 'Kunden' },
      { to: '/quotes', icon: ClipboardList, label: 'Angebote' },
      { to: '/invoices', icon: FileText, label: 'Rechnungen' },
    ]
  },
  {
    label: 'Extras',
    items: [
      { to: '/templates', icon: Palette, label: 'Templates' },
      { to: '/export', icon: Download, label: 'Export' },
    ]
  }
]

const NavItem = ({ to, icon: Icon, label, collapsed, end }) => (
  <NavLink
    to={to}
    end={end}
    title={collapsed ? label : undefined}
    className={({ isActive }) =>
      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
        collapsed ? 'justify-center' : ''
      } ${
        isActive
          ? 'bg-blue-50 dark:bg-blue-900/20 text-primary dark:text-blue-400 border-l-3 border-primary'
          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
      }`
    }
  >
    <Icon size={20} className="shrink-0" />
    {!collapsed && <span>{label}</span>}
  </NavLink>
)

const SectionLabel = ({ label, collapsed }) => {
  if (collapsed) {
    return <hr className="my-2 border-gray-200 dark:border-gray-700" />
  }
  return (
    <p className="px-3 pt-4 pb-1 text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
      {label}
    </p>
  )
}

const Sidebar = () => {
  const { collapsed, toggleSidebar } = useSidebar()
  const { user, signOut } = useAuth()
  const { settings } = useApp()
  const { theme, toggleTheme, mounted } = useTheme()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      await signOut()
      navigate('/login')
    } catch (error) {
      logger.error('Logout error:', error)
    }
  }

  const getInitials = (email) => {
    if (!email) return '?'
    return email.charAt(0).toUpperCase()
  }

  return (
    <aside
      className={`hidden md:flex flex-col fixed left-0 top-0 h-screen bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 z-30 transition-all duration-200 ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-3 py-4 border-b border-gray-200 dark:border-gray-700">
        <div className="bg-primary text-white p-2 rounded-lg shrink-0">
          <Ship size={20} />
        </div>
        {!collapsed && (
          <div className="flex-1 min-w-0">
            <h1 className="text-base font-bold text-gray-900 dark:text-white leading-tight">Skipper EÜR</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">GJ {settings.year}</p>
          </div>
        )}
        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors shrink-0"
          title={collapsed ? 'Sidebar ausklappen' : 'Sidebar einklappen'}
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5">
        {navGroups.map((group, gi) => (
          <div key={gi}>
            {group.label && <SectionLabel label={group.label} collapsed={collapsed} />}
            {!group.label && gi > 0 && <SectionLabel label="" collapsed={collapsed} />}
            {group.items.map(item => (
              <NavItem
                key={item.to}
                {...item}
                collapsed={collapsed}
                end={item.to === '/'}
              />
            ))}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-gray-200 dark:border-gray-700 px-2 py-2 space-y-0.5">
        {/* Settings */}
        <NavItem to="/settings" icon={Settings} label="Einstellungen" collapsed={collapsed} />

        {/* Dark Mode */}
        {mounted && (
          <button
            onClick={toggleTheme}
            title={collapsed ? (theme === 'dark' ? 'Light Mode' : 'Dark Mode') : undefined}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium w-full transition-colors text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            {theme === 'dark' ? (
              <Sun size={20} className="text-yellow-500 shrink-0" />
            ) : (
              <Moon size={20} className="shrink-0" />
            )}
            {!collapsed && <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>}
          </button>
        )}

        {/* User + Logout */}
        <div className="border-t border-gray-200 dark:border-gray-700 mt-2 pt-2">
          {!collapsed ? (
            <div className="flex items-center gap-3 px-3 py-2">
              <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-semibold text-sm shrink-0">
                {getInitials(user?.email)}
              </div>
              <p className="text-sm text-gray-700 dark:text-gray-300 truncate flex-1">{user?.email}</p>
            </div>
          ) : (
            <div className="flex justify-center py-2">
              <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-semibold text-sm" title={user?.email}>
                {getInitials(user?.email)}
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            title={collapsed ? 'Abmelden' : undefined}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium w-full transition-colors text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <LogOut size={20} className="shrink-0" />
            {!collapsed && <span>Abmelden</span>}
          </button>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar

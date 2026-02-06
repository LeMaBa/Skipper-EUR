import { useState } from 'react'
import { Settings, Mail, AlertTriangle, FileCheck } from 'lucide-react'
import SettingsForm from '../components/settings/SettingsForm'
import EmailSettingsForm from '../components/email/EmailSettingsForm'
import ImapSettingsForm from '../components/email/ImapSettingsForm'
import DunningSettingsForm from '../components/dunning/DunningSettingsForm'
import EInvoiceSettingsForm from '../components/einvoice/EInvoiceSettingsForm'
import DataSettingsForm from '../components/settings/DataSettingsForm'

const tabs = [
  { id: 'general', label: 'Allgemein', icon: Settings },
  { id: 'email', label: 'E-Mail', icon: Mail },
  { id: 'dunning', label: 'Mahnwesen', icon: AlertTriangle },
  { id: 'einvoice', label: 'E-Rechnung', icon: FileCheck },
    {id: 'dataSettings', label: 'Daten Einstellungen', icon: Settings }
]

const SettingsPage = () => {
  const [activeTab, setActiveTab] = useState('general')

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Einstellungen</h2>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex gap-4">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'text-primary border-primary'
                    : 'text-gray-500 dark:text-gray-400 border-transparent hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                }`}
              >
                <Icon size={18} />
                {tab.label}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'general' && <SettingsForm />}
        {activeTab === 'email' && (
          <div className="space-y-8">
            <EmailSettingsForm />
            <ImapSettingsForm />
          </div>
        )}
        {activeTab === 'dunning' && <DunningSettingsForm />}
        {activeTab === 'einvoice' && <EInvoiceSettingsForm />}
          {activeTab === 'dataSettings' && <DataSettingsForm/>}
      </div>
    </div>
  )
}

export default SettingsPage

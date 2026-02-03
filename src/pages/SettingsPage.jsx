import SettingsForm from '../components/settings/SettingsForm';

const SettingsPage = () => {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Einstellungen</h2>
      <SettingsForm />
    </div>
  );
};

export default SettingsPage;

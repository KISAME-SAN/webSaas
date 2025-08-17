import DashboardLayout from '../components/DashboardLayout';

export default function Settings() {
  return (
    <DashboardLayout title="Paramètres" subtitle="Gérez les préférences de votre compte">
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 border border-gray-100 dark:border-gray-800">
        <p className="text-gray-700 dark:text-gray-300">Paramétrez votre compte ici (profil, école, sécurité, etc.).</p>
      </div>
    </DashboardLayout>
  );
}

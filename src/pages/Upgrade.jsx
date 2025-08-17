import DashboardLayout from '../components/DashboardLayout';

export default function Upgrade() {
  return (
    <DashboardLayout title="Mettre à niveau" subtitle="Choisissez le plan qui vous convient">
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 border border-gray-100 dark:border-gray-800">
        <p className="text-gray-700 dark:text-gray-300">Cette page présentera les offres et permettra de passer à un forfait supérieur.</p>
      </div>
    </DashboardLayout>
  );
}


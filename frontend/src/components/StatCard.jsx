export default function StatCard({ label, value, icon: Icon, accent = 'text-teal-700 bg-teal-50 dark:bg-teal-950 dark:text-teal-200' }) {
  return (
    <div className="surface rounded-lg p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-normal text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-bold text-slate-950 dark:text-white">{value}</p>
        </div>
        {Icon && (
          <div className={`rounded-md p-2 ${accent}`}>
            <Icon size={20} />
          </div>
        )}
      </div>
    </div>
  );
}

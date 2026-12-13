import { Award } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="relative flex h-14 w-14 items-center justify-center">
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-gold-500/20 border-t-gold-400" />
        <Award className="h-6 w-6 text-gold-400" />
      </div>
      <p className="mt-4 text-sm tracking-wide text-slate-400">{label}</p>
    </div>
  );
}

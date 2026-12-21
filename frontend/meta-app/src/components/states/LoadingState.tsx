import { Loader2 } from "lucide-react";

export function LoadingState() {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-6 text-sm text-slate-500">
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
      <p>Carregando...</p>
    </div>
  );
}

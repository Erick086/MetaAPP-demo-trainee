import { Button } from "@/components/ui/Button";

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div role="alert" className="py-6">
      <h2 className="text-base font-semibold text-slate-900">Não foi possível carregar</h2>
      <p className="mt-1.5 text-sm text-slate-500">{message}</p>
      <Button type="button" variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
        Tentar de novo
      </Button>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { ThumbsUp } from "lucide-react";
import {
  REACTIONS,
  type ReactionCounts,
  type ReactionType,
} from "@/types/reaction";

type ReactionBarProps = {
  /** Contagem de cada reação neste post (vem do backend). */
  counts: ReactionCounts;
  /** Reação do usuário logado neste post, ou null se não reagiu. */
  myReaction: ReactionType | null;
  /** Chamada ao reagir. Recebe o novo tipo, ou null para remover a reação. */
  onReact: (reaction: ReactionType | null) => Promise<void>;
  className?: string;
};

export default function ReactionBar({
  counts: initialCounts,
  myReaction: initialMine,
  onReact,
  className = "",
}: ReactionBarProps) {
  const [counts, setCounts] = useState<ReactionCounts>(initialCounts);
  const [mine, setMine] = useState<ReactionType | null>(initialMine);
  const [aberto, setAberto] = useState(false);
  const [pending, setPending] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Fecha a bandeja ao clicar fora ou apertar Esc.
  useEffect(() => {
    if (!aberto) return;

    function fecharSeFora(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setAberto(false);
    }
    function fecharComEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setAberto(false);
    }

    document.addEventListener("mousedown", fecharSeFora);
    document.addEventListener("keydown", fecharComEsc);
    return () => {
      document.removeEventListener("mousedown", fecharSeFora);
      document.removeEventListener("keydown", fecharComEsc);
    };
  }, [aberto]);

  const total = Object.values(counts).reduce((soma, n) => soma + n, 0);

  // As 3 reações mais usadas, para o resumo ao lado do botão.
  const maisUsadas = REACTIONS.filter((r) => counts[r.type] > 0)
    .sort((a, b) => counts[b.type] - counts[a.type])
    .slice(0, 3);

  const minha = REACTIONS.find((r) => r.type === mine) ?? null;

  async function escolher(type: ReactionType) {
    if (pending) return;
    setAberto(false);

    // Escolher a reação que já está marcada remove; escolher outra troca.
    const next: ReactionType | null = mine === type ? null : type;

    const prevCounts = counts;
    const prevMine = mine;

    // Atualização otimista: a tela muda na hora.
    const updated = { ...counts };
    if (mine) updated[mine] = Math.max(0, updated[mine] - 1);
    if (next) updated[next] = updated[next] + 1;
    setCounts(updated);
    setMine(next);
    setErro(null);
    setPending(true);

    try {
      await onReact(next);
    } catch (e) {
      // Se a API falhar, desfaz e avisa.
      setCounts(prevCounts);
      setMine(prevMine);
      setErro(
        e instanceof Error ? e.message : "Não foi possível registrar a reação."
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={className}>
      <div className="flex items-center gap-3">
        <div ref={containerRef} className="relative">
          {/* Botão principal */}
          <button
            type="button"
            onClick={() => setAberto((v) => !v)}
            disabled={pending}
            aria-haspopup="true"
            aria-expanded={aberto}
            className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition hover:bg-gray-100 disabled:opacity-60 ${
              minha ? "text-blue-700" : "text-gray-600"
            }`}
          >
            {minha ? (
              <>
                <span aria-hidden="true" className="text-lg leading-none">
                  {minha.emoji}
                </span>
                <span>{minha.label}</span>
              </>
            ) : (
              <>
                <ThumbsUp size={18} aria-hidden="true" />
                <span>Reagir</span>
              </>
            )}
          </button>

          {/* Bandeja de emojis */}
          {aberto && (
            <div
              role="group"
              aria-label="Escolher reação"
              className="absolute bottom-full left-0 z-10 mb-2 flex gap-1 rounded-full border border-gray-200 bg-white p-1.5 shadow-lg"
            >
              {REACTIONS.map(({ type, emoji, label }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => escolher(type)}
                  aria-label={label}
                  aria-pressed={mine === type}
                  title={label}
                  className={`rounded-full p-1.5 text-2xl leading-none transition hover:scale-125 hover:bg-gray-100 ${
                    mine === type ? "bg-blue-50" : ""
                  }`}
                >
                  <span aria-hidden="true">{emoji}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Resumo: emojis mais usados + total */}
        {total > 0 && (
          <div
            className="flex items-center gap-1 text-sm text-gray-500"
            aria-label={`${total} ${total === 1 ? "reação" : "reações"}`}
          >
            <span aria-hidden="true" className="flex -space-x-1">
              {maisUsadas.map((r) => (
                <span key={r.type}>{r.emoji}</span>
              ))}
            </span>
            <span>{total}</span>
          </div>
        )}
      </div>

      {erro && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {erro}
        </p>
      )}
    </div>
  );
}

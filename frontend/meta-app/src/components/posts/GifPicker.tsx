"use client";

import { useEffect, useRef, useState } from "react";
import { GIFS } from "@/lib/gifs";
import GifImage from "@/components/posts/GifImage";
import { Sticker } from "lucide-react";

type GifPickerProps = {
  /** Chamada quando o usuário escolhe uma figurinha (recebe o id). */
  onSelect: (gifId: string) => void;
  /** Id da figurinha já escolhida (para destacar na bandeja). */
  selectedId?: string | null;
  disabled?: boolean;
};

export default function GifPicker({
  onSelect,
  selectedId = null,
  disabled = false,
}: GifPickerProps) {
  const [aberto, setAberto] = useState(false);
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

  function escolher(id: string) {
    onSelect(id);
    setAberto(false);
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        disabled={disabled}
        aria-haspopup="true"
        aria-expanded={aberto}
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-600"
      >
        <Sticker className="h-5 w-5" />
      </button>

      {aberto && (
        <div
          role="group"
          aria-label="Escolher GIF"
          className= "absolute top-full right-0 z-20 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-lg"
        >
          {GIFS.map((gif) => (
            <button
              key={gif.id}
              type="button"
              onClick={() => escolher(gif.id)}
              title={gif.label}
              aria-label={gif.label}
              aria-pressed={selectedId === gif.id}
              className={`rounded-lg p-1 transition hover:bg-slate-100 ${
                selectedId === gif.id ? "bg-blue-50 ring-2 ring-blue-400" : ""
              }`}
            >
              <GifImage gifId={gif.id} className="h-14 w-full" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}


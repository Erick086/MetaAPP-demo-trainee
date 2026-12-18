"use client";

import { useEffect, useRef, useState } from "react";
import { FIGURINHAS } from "@/lib/gifs";
import { Sticker } from "lucide-react";
import { createPortal } from "react-dom";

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
  const [categoria, setCategoria] = useState<keyof typeof FIGURINHAS>("Ícones");
  const containerRef = useRef<HTMLDivElement>(null);
  const botaoRef = useRef<HTMLButtonElement>(null);
  const bandejaRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxH: number;
  } | null>(null);


  // Fecha a bandeja ao clicar fora ou apertar Esc.
  useEffect(() => {
    if (!aberto) return;

    function fecharSeFora(e: MouseEvent) {
      const alvo = e.target as Node;
      if (containerRef.current?.contains(alvo) || bandejaRef.current?.contains(alvo)) return;
      setAberto(false);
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
    
  function calcularPosicao() {
    const r = botaoRef.current?.getBoundingClientRect();
    if (!r) return;
    const abaixo = window.innerHeight - r.bottom - 16;
    const acima = r.top - 16;
    const abrirAbaixo = abaixo >= 260 || abaixo >= acima;
    const largura = Math.min(288, window.innerWidth - 16);
    const celular = window.innerWidth < 640;
    const left = celular
      ? (window.innerWidth - largura) / 2
      : Math.min(Math.max(8, r.right - largura), window.innerWidth - largura - 8);
    setPos({
      left,
      width: largura,
      top: abrirAbaixo ? r.bottom + 8 : undefined,
      bottom: abrirAbaixo ? undefined : window.innerHeight - r.top + 8,
      maxH: Math.min(200, abrirAbaixo ? abaixo : acima),
    });
  }

  useEffect(() => {
    if (!aberto) return;
    window.addEventListener("scroll", calcularPosicao, true);
    window.addEventListener("resize", calcularPosicao);
    return () => {
      window.removeEventListener("scroll", calcularPosicao, true);
      window.removeEventListener("resize", calcularPosicao);
    };
  }, [aberto]);

  function escolher(id: string) {
    onSelect(id);
    setAberto(false);
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={botaoRef}
        type="button"
        onClick={() => {calcularPosicao(); setAberto((v) => !v); }}
        disabled={disabled}
        aria-haspopup="true"
        aria-expanded={aberto}
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-600"
      >
        <Sticker className="h-5 w-5" />
      </button>

      {aberto && pos && createPortal(
        <div
          ref={bandejaRef}
          role="group"
          aria-label="Escolher GIF"
          style={{ position: "fixed", top: pos.top, bottom: pos.bottom, left: pos.left, width: pos.width, maxHeight: pos.maxH }}
          className="z-50 flex flex-col rounded-xl border border-slate-200 bg-white p-2 shadow-lg"

        >
          <div className="mb-2 flex shrink-0 gap-1">
            {(Object.keys(FIGURINHAS) as (keyof typeof FIGURINHAS)[]).map((nomeCategoria) => (
              <button
                key={nomeCategoria}
                type="button"
                onClick={() => setCategoria(nomeCategoria)}
                className={`flex-1 rounded-lg px-2 py-1 text-xs font-medium ${
                  categoria === nomeCategoria
                    ? "brand-gradient text-white hover:brightness-105 active:brightness-95"
                    : "bg-brand-50 text-brand-700 hover:bg-brand-100"
                }`}
              >
                {nomeCategoria}
              </button>
            ))}
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-3 gap-2 overflow-y-auto pr-1">
            {FIGURINHAS[categoria].map((gif) => (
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
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={gif.src}
                  alt={gif.label}
                  loading="lazy"
                  className="h-14 w-full object-contain"
                />
              </button>
            ))}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}


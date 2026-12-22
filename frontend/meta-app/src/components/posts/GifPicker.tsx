"use client";

import { useEffect, useRef, useState } from "react";
import { FIGURINHAS } from "@/lib/gifs";
import { Sticker, Trash2, Upload } from "lucide-react";
import { createPortal } from "react-dom";
import { apiFetch, apiUpload, apiUrl } from "@/lib/api";

type GifPickerProps = {
  onSelect: (gifId: string) => void;
  selectedId?: string | null;
  disabled?: boolean;
};

type PersonalSticker = {
  id: number;
  file_url: string;
  file_key: string;
  mime_type: string;
  file_size: number;
  created_at: string;
};

export default function GifPicker({
  onSelect,
  selectedId = null,
  disabled = false,
}: GifPickerProps) {
  const [aberto, setAberto] = useState(false);
  const [aba, setAba] = useState<"todas" | "minhas">("todas");
  const [categoria, setCategoria] = useState<keyof typeof FIGURINHAS>("Ícones");
  const [mine, setMine] = useState<PersonalSticker[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [arquivoPreview, setArquivoPreview] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const botaoRef = useRef<HTMLButtonElement>(null);
  const bandejaRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number; width: number; maxH: number } | null>(null);

  async function carregarMine() {
    setCarregando(true);
    setErro("");
    try {
      setMine(await apiFetch<PersonalSticker[]>("/stickers/mine"));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar suas figurinhas.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    if (aberto) void carregarMine();
  }, [aberto]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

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
      maxH: Math.min(420, abrirAbaixo ? abaixo : acima),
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

  function selecionarArquivo(file?: File) {
    if (!file) return;
    const mimeOk = file.type === "image/webp" || file.type === "image/gif";
    const extOk = /\.(webp|gif)$/i.test(file.name);
    if (!extOk || (file.type !== "" && !mimeOk)) {
      setErro("Formato inválido. Use somente arquivos WebP ou GIF.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErro("A figurinha deve ter no máximo 5 MB.");
      return;
    }
    setErro("");
    setArquivoPreview(file);
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(reader.result as string);
    reader.readAsDataURL(file);
  }

  async function confirmarUpload() {
    if (!arquivoPreview) return;
    if (mine.length >= 15) {
      setErro("Limite de 15 figurinhas por usuário atingido.");
      return;
    }
    const form = new FormData();
    form.append("file", arquivoPreview);
    try {
      setCarregando(true);
      const novo = await apiUpload<PersonalSticker>("/stickers/mine", form);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl("");
      setArquivoPreview(null);
      setMine((prev) => [{...novo, file_url: previewUrl || novo.file_url}, ...prev]);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível enviar a figurinha.");
    } finally {
      setCarregando(false);
    }
  }

  async function remover(id: number) {
    try {
      await apiFetch(`/stickers/mine?id=${id}`, { method: "DELETE" });
      setMine((prev) => prev.filter((s) => s.id !== id));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível remover a figurinha.");
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={botaoRef}
        type="button"
        onClick={() => { calcularPosicao(); setAberto((v) => !v); }}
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
          role="dialog"
          aria-label="Escolher figurinha"
          style={{ position: "fixed", top: pos.top, bottom: pos.bottom, left: pos.left, width: pos.width, maxHeight: pos.maxH }}
          className="z-50 flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-lg"
        >
          <div className="mb-2 flex shrink-0 gap-1">
            <button type="button" onClick={() => setAba("todas")} className={`flex-1 rounded-lg px-2 py-1 text-xs font-medium ${aba === "todas" ? "brand-gradient text-white" : "bg-brand-50 text-brand-700"}`}>Todas</button>
            <button type="button" onClick={() => setAba("minhas")} className={`flex-1 rounded-lg px-2 py-1 text-xs font-medium ${aba === "minhas" ? "brand-gradient text-white" : "bg-brand-50 text-brand-700"}`}>Minhas</button>
          </div>

          {aba === "todas" ? (
            <>
              <div className="mb-2 flex shrink-0 gap-1 overflow-x-auto">
                {(Object.keys(FIGURINHAS) as (keyof typeof FIGURINHAS)[]).map((nomeCategoria) => (
                  <button key={nomeCategoria} type="button" onClick={() => setCategoria(nomeCategoria)} className={`rounded-lg px-2 py-1 text-xs font-medium ${categoria === nomeCategoria ? "brand-gradient text-white" : "bg-brand-50 text-brand-700"}`}>{nomeCategoria}</button>
                ))}
              </div>
              <div className="grid min-h-0 flex-1 grid-cols-3 gap-2 overflow-y-auto pr-1">
                {FIGURINHAS[categoria].map((gif) => (
                  <button key={gif.id} type="button" onClick={() => escolher(gif.id)} title={gif.label} aria-label={gif.label} aria-pressed={selectedId === gif.id} className={`rounded-lg p-1 hover:bg-slate-100 ${selectedId === gif.id ? "bg-blue-50 ring-2 ring-blue-400" : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={gif.src} alt={gif.label} loading="lazy" className="h-14 w-full object-contain" />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto">
              <div className="mb-2 flex items-center justify-between gap-2">
                <button type="button" onClick={() => inputRef.current?.click()} disabled={mine.length >= 15 || carregando} className="flex items-center gap-1 rounded-lg bg-brand-600 px-2 py-1 text-xs font-medium text-white disabled:opacity-50">
                  <Upload className="h-3 w-3" /> + Adicionar figurinha
                </button>
                <span className="text-xs text-slate-500">{mine.length}/15</span>
              </div>
              <input ref={inputRef} type="file" accept=".webp,.gif,image/webp,image/gif" className="hidden" onChange={(e) => selecionarArquivo(e.target.files?.[0])} />
              {erro && <p className="mb-2 text-xs text-red-600">{erro}</p>}
              {arquivoPreview && (
                <div className="mb-3 rounded-lg border p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewUrl || undefined} alt="Prévia da figurinha" className="mx-auto h-24 max-w-full object-contain" />
                  <p className="my-1 truncate text-xs text-slate-500">{arquivoPreview.name}</p>
                  <div className="flex gap-2">
                    <button type="button" onClick={confirmarUpload} disabled={carregando} className="flex-1 rounded bg-brand-600 px-2 py-1 text-xs text-white">Confirmar</button>
                    <button type="button" onClick={() => { setArquivoPreview(null); if (previewUrl) URL.revokeObjectURL(previewUrl); setPreviewUrl(""); }} className="rounded border px-2 py-1 text-xs">Cancelar</button>
                  </div>
                </div>
              )}
              {carregando && !arquivoPreview && <p className="text-xs text-slate-500">Carregando…</p>}
              {!carregando && mine.length === 0 && !arquivoPreview && (
                <div className="py-4 text-center">
                  <p className="mb-2 text-xs text-slate-500">Nenhuma figurinha pessoal.</p>
                  <button type="button" onClick={() => inputRef.current?.click()} className="text-xs font-medium text-brand-700">+ Adicionar figurinha</button>
                </div>
              )}
              <div className="grid grid-cols-3 gap-2">
                {mine.map((item) => {
                  const url = apiUrl(item.file_url);
                  return (
                    <div key={item.id} className="relative rounded-lg p-1 hover:bg-slate-100">
                      <button type="button" onClick={() => escolher(url)} aria-label="Selecionar figurinha pessoal" className="w-full">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt="Figurinha pessoal" loading="lazy" className="h-14 w-full object-contain" />
                      </button>
                      <button type="button" onClick={() => remover(item.id)} title="Remover" aria-label="Remover figurinha" className="absolute right-0 top-0 rounded-full bg-white p-1 text-red-600 shadow">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}

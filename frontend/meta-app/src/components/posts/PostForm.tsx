"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { validateImage } from "@/lib/validateImage";
import type { PostDraft } from "@/types/post";

type PostFormProps = {
  /** Chamada ao publicar. Se lançar erro, a mensagem aparece no formulário. */
  onSubmit: (draft: PostDraft) => Promise<void>;
  /** Limite de caracteres do texto (o documento não define; combinar com a equipe). */
  maxLength?: number;
};

export function PostForm({ onSubmit, maxLength = 1000 }: PostFormProps) {
  const [content, setContent] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Cria o preview e libera a URL da memória ao trocar/remover a imagem ou desmontar.
  useEffect(() => {
    if (!image) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(image);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const vazio = content.trim().length === 0 && !image;

  function handleContentChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setContent(event.target.value);
    setSucesso(false);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Permite escolher o mesmo arquivo de novo depois de remover.
    event.target.value = "";
    if (!file) return;

    const problema = validateImage(file);
    if (problema) {
      setErro(problema);
      return;
    }
    setErro(null);
    setSucesso(false);
    setImage(file);
  }

  function removerImagem() {
    setImage(null);
    setErro(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (vazio || enviando) return;

    setErro(null);
    setSucesso(false);
    setEnviando(true);
    try {
      await onSubmit({ content: content.trim(), image });
      setContent("");
      setImage(null);
      setSucesso(true);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível publicar.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
    >
      <div>
        <label htmlFor="post-content" className="sr-only">
          Escreva sua publicação
        </label>
        <textarea
          id="post-content"
          name="content"
          rows={4}
          maxLength={maxLength}
          value={content}
          onChange={handleContentChange}
          disabled={enviando}
          placeholder="Compartilhe algo com a Meta…"
          className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
        />
        <p className="mt-1.5 text-right text-xs text-slate-400">
          {content.length}/{maxLength}
        </p>
      </div>

      {previewUrl && (
        <div className="relative overflow-hidden rounded-xl border border-slate-200">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Pré-visualização da imagem selecionada"
            className="max-h-80 w-full object-cover"
          />
          <button
            type="button"
            onClick={removerImagem}
            disabled={enviando}
            aria-label="Remover imagem"
            className="absolute right-2 top-2 rounded-full bg-slate-900/70 p-1.5 text-white transition-colors hover:bg-slate-900 disabled:opacity-60"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {erro && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span className="shrink-0">⚠️</span>
          <span>{erro}</span>
        </div>
      )}

      {sucesso && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
        >
          <span className="shrink-0">✅</span>
          <span>Publicado com sucesso.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <input
            ref={fileInputRef}
            id="post-image"
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={enviando}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={enviando}
            className="inline-flex whitespace-nowrap items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-700 disabled:opacity-60"
          >
            <ImagePlus className="h-4 w-4" />
            {image ? "Trocar imagem" : "Adicionar imagem"}
          </button>
        </div>

        <Button type="submit" size="md" disabled={vazio || enviando} className="ml-auto">
          {enviando ? "Publicando…" : "Publicar"}
        </Button>
      </div>
    </form>
  );
}

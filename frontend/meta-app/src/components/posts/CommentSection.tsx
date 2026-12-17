"use client";

import { useId, useState, type FormEvent } from "react";
import { Trash2,X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { Comment } from "@/types/comment";
import GifPicker from "@/components/posts/GifPicker";
import GifImage from "@/components/posts/GifImage";

type CommentSectionProps = {
  comments: Comment[];
  currentUserId: string;
  isAdmin?: boolean;
  onAdd: (content: string, gifId?: string | null) => Promise<void>;
  onDelete: (commentId: string) => Promise<void>;
  maxLength?: number;
};

function formatarData(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
}

export function CommentSection({
  comments,
  currentUserId,
  isAdmin = false,
  onAdd,
  onDelete,
  maxLength = 500,
}: CommentSectionProps) {
  const inputId = useId();
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [paraExcluir, setParaExcluir] = useState<string | null>(null);
  const [excluindoId, setExcluindoId] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [gifEscolhido, setGifEscolhido] = useState<string | null>(null);

  const vazio = texto.trim().length === 0 && !gifEscolhido;

  const alvo = comments.find((comment) => comment.id === paraExcluir);
  const autorDeOutraPessoa = alvo && alvo.user_id !== currentUserId ? alvo.author_name : null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (vazio || enviando) return;

    setErro(null);
    setEnviando(true);
    try {
      await onAdd(texto.trim(), gifEscolhido);
      setTexto("");
      setGifEscolhido(null);   
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível comentar.");
    } finally {
      setEnviando(false);
    }
  }

  async function handleDelete(commentId: string) {
    setErro(null);
    setExcluindoId(commentId);
    try {
      await onDelete(commentId);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível excluir.");
    } finally {
      setExcluindoId(null);
      setParaExcluir(null);
    }
  }

  return (
    <section aria-label="Comentários" className="space-y-4">
      <form onSubmit={handleSubmit} className="flex items-start gap-2">
        <div className="flex-1">
          <label htmlFor={inputId} className="sr-only">
            Escreva um comentário
          </label>
          <input
            id={inputId}
            name="comment"
            type="text"
            maxLength={maxLength}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            disabled={enviando}
            placeholder="Escreva um comentário…"
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
          />
          {gifEscolhido && (
           <div className="relative mt-2 inline-block">
            <GifImage gifId={gifEscolhido} className="max-h-40 max-w-[160px] rounded-lg" />
            <button
             type="button"
             onClick={() => setGifEscolhido(null)}
             aria-label="Remover GIF"
             className="absolute -right-2 -top-2 rounded-full bg-slate-800 p-1 text-white"
            >
             <X className="h-3 w-3" />
            </button>
           </div>
          )}
        </div>
        <GifPicker onSelect={setGifEscolhido} selectedId={gifEscolhido} disabled={enviando} />
        <Button type="submit" size="md" disabled={vazio || enviando}>
          {enviando ? "Enviando…" : "Comentar"}
        </Button>
      </form>

      {erro && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span className="shrink-0">⚠️</span>
          <span>{erro}</span>
        </div>
      )}

      {comments.length === 0 ? (
        <p className="text-sm text-slate-400">
          Ainda não há comentários. Seja o primeiro!
        </p>
      ) : (
        <ul className="space-y-3">
          {comments.map((comment) => {
            const podeExcluir = comment.user_id === currentUserId || isAdmin;
            return (
              <li
                key={comment.id}
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {comment.author_name}
                    </p>
                    <time
                      dateTime={comment.created_at}
                      suppressHydrationWarning
                      className="text-xs text-slate-400"
                    >
                      {formatarData(comment.created_at)}
                    </time>
                  </div>
                  {podeExcluir && (
                    <button
                      type="button"
                      onClick={() => setParaExcluir(comment.id)}
                      disabled={excluindoId === comment.id}
                      aria-label="Excluir comentário"
                      className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                {comment.content && (
                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">
                  {comment.content}
                </p>
              )}
              <GifImage 
              gifId={comment.gif_id} 
              className="mt-2 max-h-40 max-w-[160px] rounded-lg" 
              />
            </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={paraExcluir !== null}
        title={autorDeOutraPessoa ? `Excluir o comentário de ${autorDeOutraPessoa}?` : "Excluir comentário?"}
        description={
          autorDeOutraPessoa
            ? "Você está excluindo como administrador. Essa ação não pode ser desfeita."
            : "Essa ação não pode ser desfeita."
        }
        loading={excluindoId !== null}
        onConfirm={() => {
          if (paraExcluir) handleDelete(paraExcluir);
        }}
        onCancel={() => setParaExcluir(null)}
      />
    </section>
  );
}

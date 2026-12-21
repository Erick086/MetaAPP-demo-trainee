"use client";

import { useId, useState } from "react";
import { MessageCircle, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CommentSection } from "@/components/posts/CommentSection";
import type { Comment } from "@/types/comment";
import { cn } from "@/lib/cn";
import type { Post } from "@/types/post";
import ReactionBar from "@/components/posts/ReactionBar";
import type { ReactionType } from "@/types/reaction";

function iniciais(nome: string): string {
  const partes = nome.trim().split(" ").filter((parte) => parte !== "");

  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();

  const primeira = partes[0][0];
  const ultima = partes[partes.length - 1][0];
  return (primeira + ultima).toUpperCase();
}

function formatarData(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  });
}

const PROPORCAO_MINIMA = 4 / 5;
const PROPORCAO_MAXIMA = 1.91;
const PROPORCAO_PADRAO = 4 / 3;
const ALTURA_MAXIMA = 560;

function proporcaoDaFoto(largura: number | null, altura: number | null): number {
  if (!largura || !altura) return PROPORCAO_PADRAO;
  return Math.min(Math.max(largura / altura, PROPORCAO_MINIMA), PROPORCAO_MAXIMA);
}

function textoComentarios(total: number): string {
  if (total === 0) return "Comentar";
  if (total === 1) return "1 comentário";
  return `${total} comentários`;
}

type PostCardProps = {
  post: Post;
  currentUserId: string;
  onDelete: (postId: string) => Promise<void>;
  comments: Comment[];
  onAddComment: (postId: string, content: string, gifId?: string | null) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
  onReact: (postId: string, reaction: ReactionType | null) => Promise<void>;
};

export function PostCard({
  post,
  currentUserId,
  onDelete,
  comments,
  onAddComment,
  onDeleteComment,
  onReact,
}: PostCardProps) {
  const [confirmando, setConfirmando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [comentariosAbertos, setComentariosAbertos] = useState(false);
  const [tamanhoReal, setTamanhoReal] = useState<{ largura: number; altura: number } | null>(null);
  const comentariosId = useId();

  const meu = post.user_id === currentUserId;
  const podeExcluir = post.can_delete;
  const larguraDaFoto = tamanhoReal?.largura ?? post.media_width;
  const alturaDaFoto = tamanhoReal?.altura ?? post.media_height;
  const proporcao = proporcaoDaFoto(larguraDaFoto, alturaDaFoto);
  const larguraMaxima = Math.min(larguraDaFoto ?? Number.POSITIVE_INFINITY, ALTURA_MAXIMA * proporcao);

  async function handleDelete() {
    setErro(null);
    setExcluindo(true);
    try {
      await onDelete(post.id);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível excluir.");
      setExcluindo(false);
      setConfirmando(false);
    }
  }

  return (
    <Card className="relative overflow-visible">
      <div className="flex items-center gap-3">
        <Avatar initials={iniciais(post.author_name)} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900">{post.author_name}</p>
          <time dateTime={post.created_at} className="text-xs text-slate-400">
            {formatarData(post.created_at)}
          </time>
        </div>
        {podeExcluir && (
          <button
            type="button"
            onClick={() => setConfirmando(true)}
            disabled={excluindo}
            aria-label="Excluir publicação"
            className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {erro && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {erro}
        </p>
      )}

      {post.content && (
        <p className="mt-4 whitespace-pre-wrap break-words text-sm text-slate-700">
          {post.content}
        </p>
      )}

      {post.media_url && (
        <div
          className="relative mx-auto mt-4 w-full overflow-hidden rounded-xl bg-slate-100"
          style={{ aspectRatio: proporcao, maxWidth: larguraMaxima }}
        >
          <img
            src={post.media_url}
            alt={`Foto publicada por ${post.author_name}`}
            loading="lazy"
            onLoad={(event) =>
              setTamanhoReal({
                largura: event.currentTarget.naturalWidth,
                altura: event.currentTarget.naturalHeight,
              })
            }
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
      )}

      <div className="mt-4 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
        <ReactionBar
          counts={post.reactions}
          myReaction={post.my_reaction}
          onReact={(reaction) => onReact(post.id, reaction)}
        />

        <button
          type="button"
          onClick={() => setComentariosAbertos((aberto) => !aberto)}
          aria-expanded={comentariosAbertos}
          aria-controls={comentariosId}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium transition-colors hover:bg-slate-50",
            comentariosAbertos ? "text-blue-600" : "text-slate-500",
          )}
        >
          <MessageCircle className="h-4 w-4" />
          {textoComentarios(comments.length)}
        </button>
        </div>

        <div id={comentariosId} hidden={!comentariosAbertos} className="mt-3">
          <CommentSection
            comments={comments}
            currentUserId={currentUserId}
            onAdd={(content, gifId) => onAddComment(post.id, content, gifId)}
            onDelete={onDeleteComment}
          />
        </div>
      </div>

      <ConfirmDialog
        open={confirmando}
        title={meu ? "Excluir publicação?" : `Excluir a publicação de ${post.author_name}?`}
        description={
          meu
            ? "A publicação e os comentários dela vão sair do feed. Essa ação não pode ser desfeita."
            : "Você está excluindo como administrador. A publicação e os comentários dela vão sair do feed, e isso não pode ser desfeito."
        }
        loading={excluindo}
        onConfirm={handleDelete}
        onCancel={() => setConfirmando(false)}
      />
    </Card>
  );
}
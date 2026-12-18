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
import { EMPTY_COUNTS, type ReactionType } from "@/types/reaction"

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

function textoComentarios(total: number): string {
  if (total === 0) return "Comentar";
  if (total === 1) return "1 comentário";
  return `${total} comentários`;
}

type PostCardProps = {
  post: Post;
  currentUserId: string;
  isAdmin: boolean;
  onDelete: (postId: string) => Promise<void>;
  comments: Comment[];
  onAddComment: (postId: string, content: string, gifId?: string | null) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
  onReact: (postld: string, reaction: ReactionType | null) => Promise<void>;
};

export function PostCard({
  post,
  currentUserId,
  isAdmin,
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
  const comentariosId = useId();

  const meu = post.user_id === currentUserId;
  const podeExcluir = meu || isAdmin;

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
        <img
          src={post.media_url}
          alt={`Foto publicada por ${post.author_name}`}
          loading="lazy"
          className="mt-4 max-h-96 w-full rounded-xl object-cover"
        />
      )}

      <div className="mt-4 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
        <ReactionBar
          counts={EMPTY_COUNTS}
          myReaction={null}
          onReact={(r) => onReact(post.id,r)}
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
            isAdmin={isAdmin}
            onAdd={(content, gifld) => onAddComment(post.id, content, gifld)}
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
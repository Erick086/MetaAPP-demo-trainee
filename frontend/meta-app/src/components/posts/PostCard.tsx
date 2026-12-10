import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import type { Post } from "@/types/post";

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

type PostCardProps = {
  post: Post;
};

export function PostCard({ post }: PostCardProps) {
  return (
    <Card>
      <div className="flex items-center gap-3">
        <Avatar initials={iniciais(post.author_name)} />
        <div>
          <p className="text-sm font-semibold text-slate-900">{post.author_name}</p>
          <time dateTime={post.created_at} className="text-xs text-slate-400">
            {formatarData(post.created_at)}
          </time>
        </div>
      </div>

      <p className="mt-4 whitespace-pre-wrap break-words text-sm text-slate-700">
        {post.content}
      </p>

      {post.media_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.media_url}
          alt={`Foto publicada por ${post.author_name}`}
          loading="lazy"
          className="mt-4 max-h-96 w-full rounded-xl object-cover"
        />
      )}
    </Card>
  );
}
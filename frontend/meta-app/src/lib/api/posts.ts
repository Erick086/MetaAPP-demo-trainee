import { apiFetch, apiUrl } from "@/lib/api";
import type { components } from "@/types/api";
import type { Comment } from "@/types/comment";
import type { Post } from "@/types/post";
import { EMPTY_COUNTS, type ReactionCounts, type ReactionType } from "@/types/reaction";

type PostApi = components["schemas"]["PostRead"];
type CommentApi = components["schemas"]["CommentRead"];
type ReactionApi = components["schemas"]["ReactionOut"];
type UserApi = components["schemas"]["UserRead"];

export type Feed = {
  usuarioId: string;
  posts: Post[];
  comentarios: Comment[];
};

async function pedir<T>(path: string, options?: RequestInit): Promise<T> {
  try {
    return await apiFetch<T>(path, options);
  } catch (e) {
    if (e instanceof TypeError) {
      throw new Error("Não foi possível falar com o servidor. Verifique a conexão e tente de novo.");
    }
    throw e;
  }
}

function emUtc(data: string): string {
  return /([zZ]|[+-]\d{2}:\d{2})$/.test(data) ? data : `${data}Z`;
}

function contagens(reactions: Record<string, number>): ReactionCounts {
  const resultado = { ...EMPTY_COUNTS };
  for (const tipo of Object.keys(resultado) as ReactionType[]) {
    resultado[tipo] = reactions[tipo] ?? 0;
  }
  return resultado;
}

function paraPost(post: PostApi): Post {
  return {
    id: String(post.id),
    user_id: String(post.user_id),
    author_name: post.author_name,
    content: post.content,
    media_url: post.media_url ? apiUrl(post.media_url) : null,
    media_width: post.media_width ?? null,
    media_height: post.media_height ?? null,
    created_at: emUtc(post.created_at),
    reactions: contagens(post.reactions),
    my_reaction: post.my_reaction,
    can_delete: post.can_delete,
  };
}

function paraComentario(comentario: CommentApi): Comment {
  return {
    id: String(comentario.id),
    post_id: String(comentario.post_id),
    user_id: String(comentario.user_id),
    author_name: comentario.author_name,
    content: comentario.content,
    gif_id: comentario.gif_id,
    created_at: emUtc(comentario.created_at),
    can_delete: comentario.can_delete,
  };
}

export async function carregarFeed(): Promise<Feed> {
  const [usuario, posts] = await Promise.all([
    pedir<UserApi>("/users/me"),
    pedir<PostApi[]>("/posts"),
  ]);
  const comentarios = await Promise.all(
    posts.map((post) => pedir<CommentApi[]>(`/posts/${post.id}/comments`)),
  );
  return {
    usuarioId: String(usuario.id),
    posts: posts.map(paraPost),
    comentarios: comentarios.flat().map(paraComentario),
  };
}

export async function criarPost(content: string, image: File): Promise<Post> {
  const form = new FormData();
  form.append("image", image);
  form.append("content", content);
  const post = await pedir<PostApi>("/posts", { method: "POST", body: form });
  return paraPost(post);
}

export async function excluirPost(postId: string): Promise<void> {
  await pedir<void>(`/posts/${postId}`, { method: "DELETE" });
}

export async function comentarNoPost(
  postId: string,
  content: string,
  gifId: string | null,
): Promise<Comment> {
  const comentario = await pedir<CommentApi>(`/posts/${postId}/comments`, {
    method: "POST",
    body: JSON.stringify({ content, gif_id: gifId }),
  });
  return paraComentario(comentario);
}

export async function excluirComentario(commentId: string): Promise<void> {
  await pedir<void>(`/posts/comments/${commentId}`, { method: "DELETE" });
}

export async function reagirAoPost(
  postId: string,
  reaction: ReactionType | null,
): Promise<Pick<Post, "reactions" | "my_reaction">> {
  const resultado = await pedir<ReactionApi>(`/posts/${postId}/reaction`, {
    method: "PUT",
    body: JSON.stringify({ reaction }),
  });
  return { reactions: contagens(resultado.reactions), my_reaction: resultado.my_reaction };
}

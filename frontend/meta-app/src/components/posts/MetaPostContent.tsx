"use client";

import { useState } from "react";
import { PostFeed } from "@/components/posts/PostFeed";
import { PostForm } from "@/components/posts/PostForm";
import { commentsMock } from "@/mocks/comments";
import { postsMock, usuarioAtual } from "@/mocks/posts";
import type { Comment } from "@/types/comment";
import type { Post, PostDraft } from "@/types/post";
import type { ReactionType } from "@/types/reaction";

export function MetaPostContent() {
  const [posts, setPosts] = useState<Post[]>(postsMock);
  const [comentarios, setComentarios] = useState<Comment[]>(commentsMock);

  const isAdmin = usuarioAtual.role === "admin";

  async function publicar(draft: PostDraft) {
    const novo: Post = {
      id: crypto.randomUUID(),
      user_id: usuarioAtual.id,
      author_name: usuarioAtual.name,
      content: draft.content,
      media_url: draft.image ? URL.createObjectURL(draft.image) : null,
      created_at: new Date().toISOString(),
    };
    setPosts((atuais) => [novo, ...atuais]);
  }

  async function excluir(postId: string) {
    setPosts((atuais) => atuais.filter((post) => post.id !== postId));
    setComentarios((atuais) => atuais.filter((comment) => comment.post_id !== postId));
  }

  async function comentar(postId: string, content: string, gifId?: string | null) {
    const novo: Comment = {
      id: crypto.randomUUID(),
      post_id: postId,
      user_id: usuarioAtual.id,
      author_name: usuarioAtual.name,
      content,
      created_at: new Date().toISOString(),
      gif_id: gifId ?? null,
    };
    setComentarios((atuais) => [...atuais, novo]);
  }

  async function excluirComentario(commentId: string) {
    setComentarios((atuais) => atuais.filter((comment) => comment.id !== commentId));
  }

  async function reagir(postld: string, reação: ReactionType | null) {
    // mock: na integração vira a chamada à API
    await new Promise((ok) => setTimeout(ok, 300));
    console.log("reagiu:", postld, reação)
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <PostForm onSubmit={publicar} />
      <PostFeed
        posts={posts}
        comments={comentarios}
        currentUserId={usuarioAtual.id}
        isAdmin={isAdmin}
        onDelete={excluir}
        onAddComment={comentar}
        onDeleteComment={excluirComentario}
        onReact={reagir}
      />
    </div>
  );
}

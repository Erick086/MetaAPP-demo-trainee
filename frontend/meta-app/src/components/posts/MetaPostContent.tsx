"use client";

import { useState } from "react";
import { PostFeed } from "@/components/posts/PostFeed";
import { PostForm } from "@/components/posts/PostForm";
import { postsMock, usuarioAtual } from "@/mocks/posts";
import type { Post, PostDraft } from "@/types/post";

export function MetaPostContent() {
  const [posts, setPosts] = useState<Post[]>(postsMock);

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
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <PostForm onSubmit={publicar} />
      <PostFeed posts={posts} currentUserId={usuarioAtual.id} onDelete={excluir} />
    </div>
  );
}
"use client";

import { useEffect, useState } from "react";
import { PostFeed } from "@/components/posts/PostFeed";
import { PostForm } from "@/components/posts/PostForm";
import { ErrorState } from "@/components/states/ErrorState";
import { LoadingState } from "@/components/states/LoadingState";
import { Card } from "@/components/ui/Card";
import {
  carregarFeed,
  comentarNoPost,
  criarPost,
  excluirComentario,
  excluirPost,
  reagirAoPost,
  type Feed,
} from "@/lib/api/posts";
import type { PostDraft } from "@/types/post";
import type { ReactionType } from "@/types/reaction";

export function MetaPostContent() {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let cancelado = false;

    carregarFeed()
      .then((dados) => {
        if (!cancelado) setFeed(dados);
      })
      .catch((e: unknown) => {
        if (!cancelado) {
          setErro(e instanceof Error ? e.message : "Não foi possível carregar o feed.");
        }
      });

    return () => {
      cancelado = true;
    };
  }, [tentativa]);

  function tentarDeNovo() {
    setErro(null);
    setFeed(null);
    setTentativa((atual) => atual + 1);
  }

  async function publicar(draft: PostDraft) {
    if (!draft.image) throw new Error("Adicione uma imagem para publicar.");
    const novo = await criarPost(draft.content, draft.image);
    setFeed((atual) => atual && { ...atual, posts: [novo, ...atual.posts] });
  }

  async function excluir(postId: string) {
    await excluirPost(postId);
    setFeed(
      (atual) =>
        atual && {
          ...atual,
          posts: atual.posts.filter((post) => post.id !== postId),
          comentarios: atual.comentarios.filter((comment) => comment.post_id !== postId),
        },
    );
  }

  async function comentar(postId: string, content: string, gifId?: string | null) {
    const novo = await comentarNoPost(postId, content, gifId ?? null);
    setFeed((atual) => atual && { ...atual, comentarios: [...atual.comentarios, novo] });
  }

  async function apagarComentario(commentId: string) {
    await excluirComentario(commentId);
    setFeed(
      (atual) =>
        atual && {
          ...atual,
          comentarios: atual.comentarios.filter((comment) => comment.id !== commentId),
        },
    );
  }

  async function reagir(postId: string, reaction: ReactionType | null) {
    const resultado = await reagirAoPost(postId, reaction);
    setFeed(
      (atual) =>
        atual && {
          ...atual,
          posts: atual.posts.map((post) => (post.id === postId ? { ...post, ...resultado } : post)),
        },
    );
  }

  if (erro) {
    return (
      <Card className="mx-auto w-full max-w-2xl text-center">
        <ErrorState message={erro} onRetry={tentarDeNovo} />
      </Card>
    );
  }

  if (!feed) {
    return (
      <Card className="mx-auto w-full max-w-2xl">
        <LoadingState />
      </Card>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <PostForm onSubmit={publicar} />
      <PostFeed
        posts={feed.posts}
        comments={feed.comentarios}
        currentUserId={feed.usuarioId}
        onDelete={excluir}
        onAddComment={comentar}
        onDeleteComment={apagarComentario}
        onReact={reagir}
      />
    </div>
  );
}

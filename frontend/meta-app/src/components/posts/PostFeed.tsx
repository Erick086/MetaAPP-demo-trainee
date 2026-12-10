import { PostCard } from "@/components/posts/PostCard";
import { EmptyState } from "@/components/states/EmptyState";
import { Card } from "@/components/ui/Card";
import type { Post } from "@/types/post";

type PostFeedProps = {
  posts: Post[];
  currentUserId: string;
  onDelete: (postId: string) => Promise<void>;
};

export function PostFeed({ posts, currentUserId, onDelete }: PostFeedProps) {
  if (posts.length === 0) {
    return (
      <Card className="mx-auto w-full max-w-2xl text-center">
        <EmptyState
          title="Nenhuma publicação ainda"
          description="Seja a primeira pessoa a compartilhar algo com a Meta."
        />
      </Card>
    );
  }

  const ordenados = [...posts].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      {ordenados.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          currentUserId={currentUserId}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
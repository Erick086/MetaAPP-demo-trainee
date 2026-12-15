import { PostCard } from "@/components/posts/PostCard";
import { EmptyState } from "@/components/states/EmptyState";
import { Card } from "@/components/ui/Card";
import type { Comment } from "@/types/comment";
import type { Post } from "@/types/post";
import type { ReactionType } from "@/types/reaction";


type PostFeedProps = {
  posts: Post[];
  comments: Comment[];
  currentUserId: string;
  isAdmin: boolean;
  onDelete: (postId: string) => Promise<void>;
  onReact: (postld: string, reaction: ReactionType | null) => Promisse<void>;
  onAddComment: (postId: string, content: string, gifId?: string | null) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
  onReact: (postld: string, reaction: ReactionType | null) => Promisse<void>;
};

export function PostFeed({
  posts,
  comments,
  currentUserId,
  isAdmin,
  onDelete,
  onAddComment,
  onDeleteComment,
  onReact,
}: PostFeedProps) {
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
          isAdmin={isAdmin}
          onDelete={onDelete}
          comments={comments.filter((comment) => comment.post_id === post.id)}
          onAddComment={onAddComment}
          onDeleteComment={onDeleteComment}
          onReact={onReact}
        />
      ))}
    </div>
  );
}

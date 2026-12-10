import { PostCard } from "@/components/posts/PostCard";
import type { Post } from "@/types/post";

type PostFeedProps = {
  posts: Post[];
};

export function PostFeed({ posts }: PostFeedProps) {
  const ordenados = [...posts].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      {ordenados.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}
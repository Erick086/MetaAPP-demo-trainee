export interface PostAuthor {
  name: string;
  initials: string;
}

export interface Post {
  id: string;
  user_id: string;
  content: string;
  media_url: string | null;
  created_at: string;
  author: PostAuthor;
}
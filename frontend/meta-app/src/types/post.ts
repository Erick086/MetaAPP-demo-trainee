import type { ReactionCounts, ReactionType } from "@/types/reaction";

export type PostDraft = {
    content: string;
    image: File | null;
};

export type Post = {
    id: string;
    user_id: string;
    author_name: string;
    content: string;
    media_url: string | null;
    media_width: number | null;
    media_height: number | null;
    created_at: string;
    reactions: ReactionCounts;
    my_reaction: ReactionType | null;
    can_delete: boolean;
};

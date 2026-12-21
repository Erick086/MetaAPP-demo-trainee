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
    created_at: string;
    reactions: ReactionCounts;
    my_reaction: ReactionType | null;
    can_delete: boolean;
};

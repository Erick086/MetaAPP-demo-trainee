export type ReactionType = "like" | "clap" | "love" | "idea" | "curious" | "laugh" | "scared" | "happy";

export type ReactionCounts = Record<ReactionType, number>;

export const REACTIONS: { type: ReactionType; emoji: string; label: string }[] = [
    {type: "like", emoji: "\u{1F44D}", label: "Curtir"},
    {type: "clap", emoji: "\u{1F44F}", label: "Parabéns"},
    {type: "love", emoji: "\u{2764}\u{FE0F}", label: "Amei"},
    {type: "idea", emoji: "\u{1F4A1}", label: "Genial"},
    {type: "curious", emoji: "\u{1F914}", label: "Curioso"},
    {type: "laugh", emoji: "\u{1F602}", label: "Haha"},
    {type: "scared", emoji: "\u{1F628}", label: "Assustado"},
    {type: "happy", emoji: "\u{1F603}", label: "Feliz"},
];

export const EMPTY_COUNTS: ReactionCounts =
{
    like: 0,
    clap: 0,
    love: 0,
    idea: 0,
    curious: 0,
    laugh: 0,
    scared: 0,
    happy: 0,
};
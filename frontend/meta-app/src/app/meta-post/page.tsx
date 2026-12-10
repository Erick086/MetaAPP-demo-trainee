import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/shared/PageHeader";
import { PostCard } from "@/components/posts/PostCard";
import { postsMock } from "@/mocks/posts";

export const metadata: Metadata = {
  title: "Meta Post | Meta App",
};

export default function MetaPostPage() {
  return (
    <AppShell pageTitle="Meta Post">
      <PageHeader
        eyebrow="COMUNIDADE"
        title="Meta Post"
        description="Novidades, fotos e conversas entre os membros da Meta."
      />
      <PostCard post={postsMock[0]} />
    </AppShell>
  );
}
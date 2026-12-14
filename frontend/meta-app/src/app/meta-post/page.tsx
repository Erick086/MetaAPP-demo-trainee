import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/shared/PageHeader";
import { MetaPostContent } from "@/components/posts/MetaPostContent";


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
      <MetaPostContent />
    </AppShell>
  );
}
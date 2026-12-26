export type GifDef = {
  id: string; // é isto que vai para o backend (gif_id)
  label: string; // texto alternativo da imagem
  src: string; // caminho dentro de /public
};

// Um item para cada figurinha da pasta public/stickers.
// ATENÇÃO: o "src" precisa ser IGUAL ao nome do arquivo (inclusive
// maiúsculas/minúsculas e a extensão), senão no Docker/Linux a imagem não carrega.
// Dica: renomeie os arquivos para nomes simples (minúsculas, sem acento nem espaço).
export const FIGURINHAS: Record<"Ícones" | "Mascotes" | "Membros", GifDef[]> = {
  "Ícones": [
    { id: "metastyle1", label: "Meta Style 1", src: "/stickers/metastyle1.webp" },
    { id: "metastyleblack", label: "Meta Style Black", src: "/stickers/metastyleblack.webp" },
    { id: "metastylefine2", label: "Meta Style Fine 2", src: "/stickers/metastylefine2.webp" },
    { id: "metastylefine1", label: "Meta Style Fine 1", src: "/stickers/metastylefine1.webp" },
    { id: "metawasted", label: "Meta Wasted", src: "/stickers/metawasted.webp" },
  ],
  "Mascotes": [
    { id: "aurora", label: "Aurora", src: "/stickers/aurora.webp" },
    { id: "gorriller", label: "Gorriller", src: "/stickers/gorriller.webp" },
    { id: "negonauta", label: "Negonauta", src: "/stickers/negonauta.webp" },
    { id: "issoehop", label: "Isso Eh Op", src: "/stickers/issoehop.webp" },
    { id: "metagorriller", label: "Meta Gorriller", src: "/stickers/metagorriller.webp" },
    { id: "bandeirapjts", label: "Bandeira PJTS", src: "/stickers/bandeirapjts.webp" },
    { id: "biginovacao", label: "Big Inovação", src: "/stickers/biginovacao.webp" },
    { id: "projetos", label: "Projetos", src: "/stickers/projetos.webp" },
    { id: "escroto", label: "Escroto", src: "/stickers/escroto.webp" },
    { id: "marcelo", label: "Marcelo", src: "/stickers/marcelo.webp" },
    { id: "markgrant", label: "Mark Grant", src: "/stickers/markgrant.webp" },
    { id: "sofia", label: "Sofia", src: "/stickers/sofia.webp" },
    { id: "caveirudo", label: "Caveirudo", src: "/stickers/caveirudo.gif" },
    { id: "camaleaodezoio", label: "Camaleão de Zóio", src: "/stickers/camaleaodezoio.gif" },
    { id: "ratto", label: "Ratto", src: "/stickers/ratto.webp" },
    { id: "will", label: "Will", src: "/stickers/will.webp" },
    { id: "presidencia", label: "Presidência", src: "/stickers/presidencia.webp" },
    { id: "bill", label: "Bill", src: "/stickers/bill.webp" },
  ],
  "Membros": [
    { id: "soberba", label: "Soberba", src: "/stickers/soberba.webp" },
    { id: "luponsalvadora", label: "Lupon Salvadora", src: "/stickers/luponsalvadora.webp" },
    { id: "tenhodinheiros", label: "Tenho Dinheiros", src: "/stickers/tenhodinheiros.webp" },
    { id: "sempaciencia", label: "Sem Paciência", src: "/stickers/sempaciencia.webp" },
  ],
};

export function getGif(id: string | null | undefined): GifDef | undefined {
  if (!id) return undefined;
  return Object.values(FIGURINHAS).flat().find((g) => g.id === id);
}


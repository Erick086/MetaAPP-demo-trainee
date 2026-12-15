export type GifDef = {
  id: string; // é isto que vai para o backend (gif_id)
  label: string; // texto alternativo da imagem
  src: string; // caminho dentro de /public
};

// Um item para cada figurinha da pasta public/stickers.
// ATENÇÃO: o "src" precisa ser IGUAL ao nome do arquivo (inclusive
// maiúsculas/minúsculas e a extensão), senão no Docker/Linux a imagem não carrega.
// Dica: renomeie os arquivos para nomes simples (minúsculas, sem acento nem espaço).
export const GIFS: GifDef[] = [
  { id: "antiinovacao", label: "Anti Inovação", src: "/stickers/antiinovacao.webp" },
  { id: "aurora", label: "Aurora", src: "/stickers/aurora.webp" },
  { id: "biginovacao", label: "Big Inovação", src: "/stickers/biginovacao.webp" },
  { id: "escroto", label: "Escroto", src: "/stickers/escroto.webp" },
  { id: "gorriller", label: "Gorriller", src: "/stickers/gorriller.webp" },
  { id: "marcelo", label: "Marcelo", src: "/stickers/marcelo.webp" },
  { id: "markgrant", label: "Mark Grant", src: "/stickers/markgrant.webp" },
  { id: "negonauta", label: "Negonauta", src: "/stickers/negonauta.webp" },
  { id: "projetos", label: "Projetos", src: "/stickers/projetos.webp" },
  { id: "sofia", label: "Sofia", src: "/stickers/sofia.webp" },
];

export function getGif(id: string | null | undefined): GifDef | undefined {
  if (!id) return undefined;
  return GIFS.find((g) => g.id === id);
}


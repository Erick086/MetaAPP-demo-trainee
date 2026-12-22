import { getGif } from "@/lib/gifs";
import { apiUrl } from "@/lib/api";

type GifImageProps = {
  gifId: string | null | undefined;
  className?: string;
};

/** Mostra a figurinha pelo id. Se o id não existir na lista, não mostra nada. */
export default function GifImage({ gifId, className = "" }: GifImageProps) {
  if (gifId && (gifId.startsWith("http://") || gifId.startsWith("https://") || gifId.startsWith("/"))) {
    const src = gifId.startsWith("/") ? apiUrl(gifId) : gifId;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="Figurinha" loading="lazy" className={`object-contain ${className}`} />
    );
  }
  const gif = getGif(gifId);
  if (!gif) return null;

  return (
    // Imagem animada não passa por next/image, então <img> é o certo aqui.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={gif.src}
      alt={gif.label}
      loading="lazy"
      className={`object-contain ${className}`}
    />
  );
}
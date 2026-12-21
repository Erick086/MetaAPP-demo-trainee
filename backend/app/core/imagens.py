from pathlib import Path

from PIL import Image

ORIENTACOES_COM_GIRO = {5, 6, 7, 8}


def medir_imagem(caminho: Path) -> tuple[int | None, int | None]:
    try:
        with Image.open(caminho) as imagem:
            largura, altura = imagem.size
            if imagem.getexif().get(0x0112) in ORIENTACOES_COM_GIRO:
                return altura, largura
            return largura, altura
    except Exception:
        return None, None

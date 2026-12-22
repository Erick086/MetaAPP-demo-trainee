import hashlib
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from jose import JWTError
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.core.security import create_media_token, decode_token
from app.models.sticker import UserSticker
from app.models.user import User

router = APIRouter()
DIRETORIO = settings.UPLOAD_PATH / "stickers"
MAX_STICKERS = 15
MAX_BYTES = 5 * 1024 * 1024


def _detectar_mime(dados: bytes) -> str | None:
    if dados[:4] == b"RIFF" and dados[8:12] == b"WEBP":
        return "image/webp"
    if dados.startswith(b"GIF87a") or dados.startswith(b"GIF89a"):
        return "image/gif"
    return None


def _extensao(mime: str) -> str:
    return ".webp" if mime == "image/webp" else ".gif"


@router.get("/mine")
async def listar_mine(usuario: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    itens = (await db.execute(
        select(UserSticker)
        .where(UserSticker.user_id == usuario.id)
        .order_by(UserSticker.created_at.desc(), UserSticker.id.desc())
    )).scalars().all()
    token = create_media_token(usuario.id)
    return [
        {
            "id": item.id,
            "file_url": f"/stickers/media/{item.file_key}?token={token}",
            "file_key": item.file_key,
            "mime_type": item.mime_type,
            "file_size": item.file_size,
            "created_at": item.created_at,
        }
        for item in itens
    ]


@router.post("/mine", status_code=status.HTTP_201_CREATED)
async def enviar_mine(
    file: UploadFile = File(...),
    usuario: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    dados = await file.read(MAX_BYTES + 1)
    if not dados:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Arquivo vazio.")
    if len(dados) > MAX_BYTES:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "A figurinha deve ter no máximo 5 MB.")

    mime = _detectar_mime(dados)
    if mime is None:
        raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, "Formato não aceito. Use WebP ou GIF.")

    total = (await db.execute(
        select(func.count()).select_from(UserSticker).where(UserSticker.user_id == usuario.id)
    )).scalar_one()
    if total >= MAX_STICKERS:
        raise HTTPException(status.HTTP_409_CONFLICT, "Limite de 15 figurinhas por usuário atingido.")

    file_hash = hashlib.sha256(dados).hexdigest()
    existente = (await db.execute(
        select(UserSticker).where(
            UserSticker.user_id == usuario.id,
            UserSticker.file_hash == file_hash,
        )
    )).scalar_one_or_none()
    if existente:
        raise HTTPException(status.HTTP_409_CONFLICT, "Esta figurinha já foi adicionada.")

    DIRETORIO.mkdir(parents=True, exist_ok=True)
    file_key = f"{uuid.uuid4().hex}{_extensao(mime)}"
    caminho = DIRETORIO / file_key
    caminho.write_bytes(dados)

    item = UserSticker(
        user_id=usuario.id,
        file_url=f"/stickers/media/{file_key}",
        file_key=file_key,
        mime_type=mime,
        file_size=len(dados),
        file_hash=file_hash,
    )
    db.add(item)
    try:
        await db.flush()
        await db.refresh(item)
    except IntegrityError:
        caminho.unlink(missing_ok=True)
        raise HTTPException(status.HTTP_409_CONFLICT, "Esta figurinha já foi adicionada.")
    except Exception:
        caminho.unlink(missing_ok=True)
        raise

    token = create_media_token(usuario.id)
    return {
        "id": item.id,
        "file_url": f"/stickers/media/{item.file_key}?token={token}",
        "file_key": item.file_key,
        "mime_type": item.mime_type,
        "file_size": item.file_size,
        "created_at": item.created_at,
    }


@router.delete("/mine", status_code=status.HTTP_204_NO_CONTENT)
async def remover_mine(
    id: int = Query(...),
    usuario: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    item = await db.get(UserSticker, id)
    if not item or item.user_id != usuario.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Figurinha não encontrada.")
    caminho = (DIRETORIO / item.file_key).resolve()
    if caminho.parent != DIRETORIO.resolve():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Caminho de arquivo inválido.")
    caminho.unlink(missing_ok=True)
    await db.delete(item)
    await db.flush()


@router.get("/media/{file_key}")
async def servir_midia(
    file_key: str,
    token: str = Query(...),
    db: AsyncSession = Depends(get_db),
):
    erro = HTTPException(status.HTTP_401_UNAUTHORIZED, "Link expirado. Recarregue a página.")
    try:
        payload = decode_token(token)
    except JWTError:
        raise erro
    if payload.get("type") != "media":
        raise erro

    try:
        user_id = int(payload["sub"])
    except (KeyError, ValueError):
        raise erro

    item = (await db.execute(
        select(UserSticker).where(UserSticker.file_key == file_key, UserSticker.user_id == user_id)
    )).scalar_one_or_none()
    if not item:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Figurinha não encontrada.")

    caminho = (DIRETORIO / file_key).resolve()
    if caminho.parent != DIRETORIO.resolve() or not caminho.is_file():
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Figurinha não encontrada.")
    return FileResponse(
        caminho,
        media_type=item.mime_type,
        headers={"Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff"},
    )

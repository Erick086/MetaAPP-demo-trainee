"""Meta Post: posts, comentários, reações e o bucket de imagens.

Regras de acesso (no lugar das políticas de RLS do Supabase):
- ler, criar post, comentar e reagir: qualquer usuário autenticado;
- editar post ou comentário: só o autor;
- excluir post ou comentário: o autor ou um admin.

As fotos ficam em disco, em UPLOAD_DIR/posts (volume persistente do Docker).
No banco guardamos só o nome do arquivo (posts.media_url).
"""
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from jose import JWTError
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.core.imagens import medir_imagem
from app.core.security import create_media_token, decode_token
from app.models.post import Comment, Post, Reaction
from app.models.user import User
from app.schemas.post import (
    REACTION_EMOJIS,
    CommentCreate,
    CommentRead,
    CommentUpdate,
    PostRead,
    PostUpdate,
    ReactionIn,
    ReactionOut,
)

router = APIRouter()

DIRETORIO = settings.UPLOAD_PATH / "posts"
IMAGEM_MAX_BYTES = 5 * 1024 * 1024  # limite de 5 MB
EXTENSOES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
CHAVES_POR_EMOJI = {emoji: chave for chave, emoji in REACTION_EMOJIS.items()}

#Bucket de imagens 

def _detectar_mime(dados: bytes) -> str | None:
    """Descobre o tipo real pelos primeiros bytes. O content_type enviado pelo
    cliente pode ser forjado, então não confiamos nele."""
    if dados.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if dados.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if dados[:4] == b"RIFF" and dados[8:12] == b"WEBP":
        return "image/webp"
    return None

async def salvar_imagem(arquivo: UploadFile) -> str:
    """Valida e grava a imagem. Devolve o nome do arquivo salvo."""
    dados = await arquivo.read(IMAGEM_MAX_BYTES + 1)  # lê 1 byte a mais para detectar excesso
    if not dados:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Arquivo vazio.")
    if len(dados) > IMAGEM_MAX_BYTES:
        raise HTTPException(413, "A imagem deve ter no máximo 5 MB.")
    mime = _detectar_mime(dados)
    if mime is None:
        raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, "Formato não aceito. Use JPG, PNG ou WebP.")

    DIRETORIO.mkdir(parents=True, exist_ok=True)
    nome = f"{uuid.uuid4().hex}{EXTENSOES[mime]}"  # nome aleatório: ignora o nome enviado pelo cliente
    (DIRETORIO / nome).write_bytes(dados)
    return nome

@router.post("/media", status_code=status.HTTP_201_CREATED, summary="Envia uma imagem para o bucket")
async def enviar_imagem(arquivo: UploadFile, usuario: User = Depends(get_current_user)):
    nome = await salvar_imagem(arquivo)
    token = create_media_token(usuario.id)
    return {"media_url": nome, "url": f"/posts/media/{nome}?token={token}"}

@router.get("/media/{nome}", summary="Entrega uma imagem do bucket")
async def servir_imagem(nome: str, token: str = Query(...)):
    # Um <img> não manda o header Authorization, então a autenticação vem pelo token de mídia na querystring (o mesmo padrão do vídeo da TV Meta).
    erro = HTTPException(status.HTTP_401_UNAUTHORIZED, "Link expirado. Recarregue a página.")
    try:
        payload = decode_token(token)
    except JWTError:
        raise erro
    if payload.get("type") != "media":
        raise erro

    caminho = (DIRETORIO / nome).resolve()
    # Impede path traversal: o arquivo tem que estar dentro da pasta do bucket.
    if caminho.parent != DIRETORIO.resolve() or not caminho.is_file():
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Imagem não encontrada.")

    return FileResponse(
        caminho,
        headers={"Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff"},
    )

#Regras de acesso

def _exigir_autor(dono_id: int, usuario: User) -> None:
    """Editar: só o autor."""
    if dono_id != usuario.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Apenas o autor pode editar este conteúdo.")

def _exigir_autor_ou_admin(dono_id: int, usuario: User) -> None:
    """Excluir: o autor ou um admin (moderação)."""
    if dono_id != usuario.id and usuario.role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Apenas o autor ou um admin pode excluir.")

def _pode_excluir(dono_id: int, usuario: User) -> bool:
    """Mesma regra de exigir autor ou admin, em forma de booleano para o front (can_delete)."""
    return dono_id == usuario.id or usuario.role == "admin"

#Conversão para resposta

async def _reacoes(db: AsyncSession, post_ids: list[int], user_id: int):
    """Contagem por tipo (sempre com os 8 tipos) e a reação do usuário, para vários posts de uma vez."""
    contagens = {pid: {chave: 0 for chave in REACTION_EMOJIS} for pid in post_ids}
    minhas: dict[int, str] = {}
    if post_ids:
        linhas = await db.execute(
            select(Reaction.post_id, Reaction.emoji, func.count())
            .where(Reaction.post_id.in_(post_ids))
            .group_by(Reaction.post_id, Reaction.emoji)
        )
        for pid, emoji, total in linhas:
            if emoji in CHAVES_POR_EMOJI:
                contagens[pid][CHAVES_POR_EMOJI[emoji]] = total
        proprias = await db.execute(
            select(Reaction.post_id, Reaction.emoji)
            .where(Reaction.post_id.in_(post_ids), Reaction.user_id == user_id)
        )
        for pid, emoji in proprias:
            if emoji in CHAVES_POR_EMOJI:
                minhas[pid] = CHAVES_POR_EMOJI[emoji]
    return contagens, minhas

async def _carregar_post(db: AsyncSession, post_id: int) -> Post:
    # populate_existing recarrega o objeto do banco (pega o created_at gerado pelo MySQL).
    return (await db.execute(
        select(Post).where(Post.id == post_id).execution_options(populate_existing=True)
    )).scalar_one()

async def _carregar_comentario(db: AsyncSession, comment_id: int) -> Comment:
    return (await db.execute(
        select(Comment).where(Comment.id == comment_id).execution_options(populate_existing=True)
    )).scalar_one()

async def _posts_out(db: AsyncSession, posts: list[Post], usuario: User) -> list[PostRead]:
    token = create_media_token(usuario.id)
    contagens, minhas = await _reacoes(db, [p.id for p in posts], usuario.id)
    return [
        PostRead(
            id=p.id,
            user_id=p.user_id,
            author_name=p.author.full_name,
            content=p.content,
            media_url=f"/posts/media/{p.media_url}?token={token}" if p.media_url else None,
            media_width=p.media_width,
            media_height=p.media_height,
            created_at=p.created_at,
            reactions=contagens[p.id],
            my_reaction=minhas.get(p.id),
            can_delete=_pode_excluir(p.user_id, usuario),
        )
        for p in posts
    ]

def _comment_out(c: Comment, usuario: User) -> CommentRead:
    return CommentRead(
        id=c.id,
        post_id=c.post_id,
        user_id=c.user_id,
        author_name=c.author.full_name,
        content=c.content,
        gif_id=c.gif_id,
        created_at=c.created_at,
        can_delete=_pode_excluir(c.user_id, usuario),
    )

#Posts

@router.get("", response_model=list[PostRead], summary="Lista os posts")
async def listar_posts(usuario: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    posts = (await db.execute(select(Post).order_by(Post.created_at.desc(), Post.id.desc()))).scalars().all()
    return await _posts_out(db, list(posts), usuario)

@router.post("", response_model=PostRead, status_code=status.HTTP_201_CREATED, summary="Cria um post (foto obrigatória, legenda opcional)")
async def criar_post(
    image: UploadFile = File(...),
    content: str = Form("", max_length=1000),
    usuario: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    nome = await salvar_imagem(image)
    largura, altura = medir_imagem(DIRETORIO / nome)
    try:
        post = Post(
            user_id=usuario.id,
            content=content.strip(),
            media_url=nome,
            media_width=largura,
            media_height=altura,
        )
        db.add(post)
        await db.flush()
        post = await _carregar_post(db, post.id)
    except Exception:
        (DIRETORIO / nome).unlink(missing_ok=True)  # não deixa arquivo órfão se o banco falhar
        raise
    return (await _posts_out(db, [post], usuario))[0]

@router.put("/{post_id}", response_model=PostRead, summary="Edita a legenda de um post (só o autor)")
async def editar_post(
    post_id: int,
    body: PostUpdate,
    usuario: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    post = await db.get(Post, post_id)
    if not post:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Post não encontrado.")
    _exigir_autor(post.user_id, usuario)
    post.content = body.content.strip()
    await db.flush()
    post = await _carregar_post(db, post_id)
    return (await _posts_out(db, [post], usuario))[0]

@router.delete("/{post_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Exclui um post (autor ou admin)")
async def excluir_post(post_id: int, usuario: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    post = await db.get(Post, post_id)
    if not post:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Post não encontrado.")
    _exigir_autor_ou_admin(post.user_id, usuario)
    arquivo = post.media_url
    await db.delete(post)  # comentários e reações saem junto (ON DELETE CASCADE)
    await db.flush()
    if arquivo:
        (DIRETORIO / arquivo).unlink(missing_ok=True)

#Reações

@router.put("/{post_id}/reaction", response_model=ReactionOut, summary="Reage a um post (reaction=null remove)")
async def reagir(
    post_id: int,
    body: ReactionIn,
    usuario: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not await db.get(Post, post_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Post não encontrado.")

    atual = await db.get(Reaction, (post_id, usuario.id))
    if body.reaction is None:
        if atual:
            await db.delete(atual)
    else:
        emoji = REACTION_EMOJIS[body.reaction]
        if atual:
            atual.emoji = emoji  # trocar de reação atualiza a mesma linha
        else:
            db.add(Reaction(post_id=post_id, user_id=usuario.id, emoji=emoji))
    await db.flush()

    contagens, minhas = await _reacoes(db, [post_id], usuario.id)
    return ReactionOut(reactions=contagens[post_id], my_reaction=minhas.get(post_id))

#Comentários

@router.get("/{post_id}/comments", response_model=list[CommentRead], summary="Lista os comentários de um post")
async def listar_comentarios(post_id: int, usuario: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if not await db.get(Post, post_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Post não encontrado.")
    comentarios = (await db.execute(
        select(Comment).where(Comment.post_id == post_id).order_by(Comment.created_at, Comment.id)
    )).scalars().all()
    return [_comment_out(c, usuario) for c in comentarios]

@router.post("/{post_id}/comments", response_model=CommentRead, status_code=status.HTTP_201_CREATED, summary="Comenta em um post (texto, figurinha ou os dois)")
async def comentar(
    post_id: int,
    body: CommentCreate,
    usuario: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not await db.get(Post, post_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Post não encontrado.")
    comentario = Comment(post_id=post_id, user_id=usuario.id, content=body.content.strip(), gif_id=body.gif_id)
    db.add(comentario)
    await db.flush()
    return _comment_out(await _carregar_comentario(db, comentario.id), usuario)

@router.put("/comments/{comment_id}", response_model=CommentRead, summary="Edita o texto de um comentário (só o autor)")
async def editar_comentario(
    comment_id: int,
    body: CommentUpdate,
    usuario: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    comentario = await db.get(Comment, comment_id)
    if not comentario:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Comentário não encontrado.")
    _exigir_autor(comentario.user_id, usuario)
    texto = body.content.strip()
    if not texto and comentario.gif_id is None:
        raise HTTPException(422, "O comentário precisa de texto ou de uma figurinha.")
    comentario.content = texto
    await db.flush()
    return _comment_out(await _carregar_comentario(db, comment_id), usuario)

@router.delete("/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Exclui um comentário (autor ou admin)")
async def excluir_comentario(comment_id: int, usuario: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    comentario = await db.get(Comment, comment_id)
    if not comentario:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Comentário não encontrado.")
    _exigir_autor_ou_admin(comentario.user_id, usuario)
    await db.delete(comentario)
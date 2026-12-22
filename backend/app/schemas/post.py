from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, model_validator

# Tipos de reação do front (src/types/reaction.ts) e o emoji guardado em reactions.emoji.
ReactionKey = Literal["like", "clap", "love", "idea", "curious", "laugh", "scared", "happy"]
REACTION_EMOJIS: dict[str, str] = {
    "like": "\U0001F44D",
    "clap": "\U0001F44F",
    "love": "\u2764\uFE0F",
    "idea": "\U0001F4A1",
    "curious": "\U0001F914",
    "laugh": "\U0001F602",
    "scared": "\U0001F628",
    "happy": "\U0001F603",
}


class PostRead(BaseModel):
    id: int
    user_id: int
    author_name: str
    content: str
    media_url: str | None
    media_width: int | None = None
    media_height: int | None = None
    created_at: datetime
    reactions: dict[str, int]          # contagem por tipo, sempre com os 8 tipos
    my_reaction: ReactionKey | None    # reação do usuário logado
    can_delete: bool                   # o usuário logado pode excluir?

class PostUpdate(BaseModel):
    content: str = Field(max_length=1000)


class CommentCreate(BaseModel):
    content: str = Field(default="", max_length=500)
    gif_id: str | None = Field(default=None, max_length=1024)

    @model_validator(mode="after")
    def _texto_ou_figurinha(self):
        if not self.content.strip() and self.gif_id is None:
            raise ValueError("O comentário precisa de texto ou de uma figurinha.")
        if self.gif_id and not (
            len(self.gif_id) <= 40
            and self.gif_id.replace("-", "").replace("_", "").isalnum()
            or self.gif_id.startswith("http://")
            or self.gif_id.startswith("https://")
            or self.gif_id.startswith("/api/")
            or self.gif_id.startswith("/stickers/")
        ):
            raise ValueError("Figurinha inválida.")
        return self


class CommentUpdate(BaseModel):
    content: str = Field(max_length=500)


class CommentRead(BaseModel):
    id: int
    post_id: int
    user_id: int
    author_name: str
    content: str
    gif_id: str | None
    created_at: datetime
    can_delete: bool              #o usuário logado pode excluir?


class ReactionIn(BaseModel):
    reaction: ReactionKey | None  # null remove a reação


class ReactionOut(BaseModel):
    reactions: dict[str, int]
    my_reaction: ReactionKey | None
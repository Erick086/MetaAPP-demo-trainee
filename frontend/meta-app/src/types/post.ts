/** Dados que o formulário entrega ao enviar um post. */
export type PostDraft = {
    content: string;
    image: File | null;
};

/**
 * Formato de um post vindo da API.
 * Confirmar os nomes dos campus na integração
 */
export type Post = {
    id: string;
    user_id: string;
    author_name: string;
    content: string;
    media_url: string | null;
    created_at: string;
};
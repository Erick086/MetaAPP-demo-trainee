/** Formato de um comentário vindo da API.
 /**Confirmar os nomes dos campos com quem faz o backend (author_name pode vir de um join).
 */
export type Comment = {
  id: string;
  post_id: string;
  user_id: string;
  author_name: string;
  content: string;
  created_at: string;
  gif_id?: string | null;
};

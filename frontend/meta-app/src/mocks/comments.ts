import type { Comment } from "@/types/comment";

export const commentsMock: Comment[] = [
  {
    id: "c1",
    post_id: "3",
    user_id: "1",
    author_name: "Camila Vasconcelos",
    content: "Que cantinho bom para começar o dia! ☕",
    created_at: "2026-12-09T09:02:00Z",
  },
  {
    id: "c2",
    post_id: "3",
    user_id: "3",
    author_name: "Lucas Cavalcanti",
    content: "É o meu momento favorito da manhã.",
    created_at: "2026-12-09T09:30:00Z",
  },
  {
    id: "c3",
    post_id: "6",
    user_id: "7",
    author_name: "Mariana Rezende",
    content: "Recomendo um romance curtinho que li no mês passado. Depois te passo o nome!",
    created_at: "2026-12-04T16:10:00Z",
  },
  {
    id: "c4",
    post_id: "5",
    user_id: "2",
    author_name: "Rafael Mendes",
    content:
      "Excelente organização, Larissa! Dividir as entregas em blocos menores fez toda a diferença no meu time também. A gente passou a revisar os critérios de aceite logo no começo de cada semana, e isso evitou retrabalho e aquela correria de sexta-feira à tarde. Vou ler a especificação com calma e mando as minhas dúvidas por aqui mesmo.",
    created_at: "2026-12-01T22:00:00Z",
  },
  {
    id: "c5",
    post_id: "1",
    user_id: "8",
    author_name: "Gabriel Pacheco",
    content: "Vista incrível! Onde é isso? 🌊",
    created_at: "2026-12-07T18:20:00Z",
  },
];

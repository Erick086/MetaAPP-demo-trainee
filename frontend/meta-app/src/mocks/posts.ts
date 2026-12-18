import type { Post } from "@/types/post";

export const postsMock: Post[] = [
    {
        id: "6",
        user_id: "3",
        author_name: "Lucas Cavalcanti",
        content: "Sábado chuvoso combina perfeitamente com terminar aquele livro que estava parado na estante há meses. Alguém tem indicação de leitura boa para o próximo?",
        media_url: "/mock/img5.jpeg",
        created_at: "2026-12-04T15:30:00Z"
    },
    {
        id: "3",
        user_id: "3",
        author_name: "Lucas Cavalcanti",
        content: "Pausa obrigatória antes de começar a rotina de verdade. Café passado na hora, janela aberta e um pouco de silêncio antes das primeiras reuniões.",
        media_url: "/mock/img3.jpeg",
        created_at: "2026-12-09T08:15:00Z"
    },
    {
        id: "5",
        user_id: "5",
        author_name: "Larissa Farias",
        content: "Finalmente consegui organizar todas as tarefas do projeto desta semana e documentar cada etapa do fluxo de desenvolvimento para evitar gargalos na entrega. Quando a gente divide as demandas em blocos menores, revisa os critérios de aceite com calma e mantém a comunicação alinhada entre todo mundo, o resultado flui muito melhor e sem correria de última hora. Para quem quiser conferir a especificação completa, o documento técnico está publicado neste endereço: https://repositorio-interno.exemplo.com.br/projetos/arquitetura-frontend/documentacao/especificacoes-tecnicas-v2/componentes-de-interface-e-responsividade?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9_chave_extensa_sem_espacos_para_validar_quebra_de_linha_no_layout_1234567890abcdef",
        media_url: "/mock/img6.jpeg",
        created_at: "2026-12-01T21:10:00Z"
    },
    {
        id: "1",
        user_id: "1",
        author_name: "Camila Vasconcelos",
        content: "Nada como caminhar perto do mar no fim de tarde para colocar as ideias no lugar. O vento no rosto e essa vista compensam qualquer cansaço da semana.",
        media_url: "/mock/img1.jpeg",
        created_at: "2026-12-07T17:45:00Z"
    },
    {
        id: "8",
        user_id: "8",
        author_name: "Gabriel Pacheco",
        content: "Às vezes a gente passa correndo pelas mesmas praças e não repara nas transformações da estação! Hoje saí à pé bem cedo, comprei pão de queijo e café na padaria perto do ponto de ônibus, aproveitei a sombra das árvores e tirei várias fotos incríveis. Você também sente que é ótimo desacelerar e curtir a própria vizinhança com mais saúde? 🌳🚶‍♂️☀️☕📸✨",
        media_url: "/mock/img7.jpeg",
        created_at: "2026-12-02T11:20:00Z"
    },
    {
        id: "4",
        user_id: "4",
        author_name: "Thiago Alencar",
        content: "Acordar antes do sol nascer tem suas recompensas. O reflexo das montanhas na água parada faz parecer que o tempo parou por alguns minutos.",
        media_url: "/mock/img4.jpeg",
        created_at: "2026-12-08T06:50:00Z"
    },
    {
        id: "2",
        user_id: "2",
        author_name: "Rafael Mendes",
        content: "A luz entrando por entre as árvores logo cedo muda completamente a energia do dia. Trilha silenciosa, ar puro e zero pressa para voltar.",
        media_url: "/mock/img2.jpeg",
        created_at: "2026-12-05T13:05:00Z"
    },
    {
        id: "7",
        user_id: "7",
        author_name: "Mariana Rezende",
        content: "Testei uma receita nova de pão caseiro hoje à tarde e a casa inteira ficou com cheiro de padaria. Às vezes o melhor programa é ficar na cozinha sem hora para acabar.",
        media_url: "/mock/img8.jpeg",
        created_at: "2026-12-06T19:40:00Z"
    }
];

/**
 * Quem está "logado" enquanto o app usa dados fictícios.
 * Para testar como administrador, troque o role para "admin".
 */
export const usuarioAtual = { id: "3", name: "Lucas Cavalcanti", role: "admin" };
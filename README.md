## Visão geral e como subir o projeto

O Meta Post roda em três partes: banco MySQL e API FastAPI em containers Docker, e o frontend Next.js na máquina de quem desenvolve. Este documento reúne o que a equipe do Meta precisa para levar o módulo a outro ambiente.

| Parte | Tecnologia | Onde roda |
| --- | --- | --- |
| Banco | MySQL 8.4 | Docker (serviço `db`, porta 3306) |
| API | FastAPI, SQLAlchemy, Alembic | Docker (serviço `api`, porta 8000, prefixo `/api/v1`) |
| Frontend | Next.js, React, TypeScript, Tailwind | Máquina local, pasta `frontend/meta-app` |

Para subir tudo em um ambiente novo:

1. `docker compose up -d --build db api` (nas execuções seguintes, `--no-build`; use `--build` de novo só se o código do backend mudar).
2. `docker compose ps` até o `db` aparecer `healthy`. Em máquina lenta isso pode levar vários minutos.
3. `docker compose exec api alembic upgrade head`. Se falhar com `Table 'users' already exists`, siga o aviso da seção Banco de dados.
4. Na pasta `frontend/meta-app`: `npm install` e `npm run dev`.

A documentação interativa da API fica em `/api/v1/docs` e só aparece com `DEBUG=true` no `.env`. Os tipos do frontend são gerados com `npm run gen:types` (a API precisa estar rodando).

## Banco de dados

O módulo usa quatro tabelas próprias, criadas pelas migrações do Alembic. A migração mais recente é `e5f6a7b8c9d0` (figurinhas pessoais).

| Tabela | Para que serve |
| --- | --- |
| `posts` | Postagens: autor, texto opcional e imagem |
| `comments` | Comentários de um post: texto e/ou figurinha (`gif_id`, até 1024 caracteres) |
| `reactions` | Reação de um usuário a um post (`post_id`, `user_id`, `emoji`) |
| `user_stickers` | Figurinhas pessoais: dono, arquivo, tipo, tamanho, hash SHA-256 e data. O par `user_id` + `file_hash` é único |

O esquema depende também de `users`, que já existia no sistema.

### Aviso: banco criado pela API sem Alembic

Ao subir, a API cria as tabelas sozinha. Se o banco foi criado assim, a tabela `alembic_version` fica vazia e `alembic upgrade head` falha com `Table 'users' already exists`. Nesse caso, em vez de recriar o banco:

1. Abra o terminal do banco: `docker compose exec db sh`.
2. Aumente a coluna dos comentários, que a criação automática não ajusta (continua com 40 caracteres):

```
mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" -e "ALTER TABLE comments MODIFY gif_id VARCHAR(1024) NULL;"
```

3. Saia com `exit` e registre o estado atual no Alembic: `docker compose exec api alembic stamp head`.
4. Confirme com `docker compose exec api alembic current`, que deve mostrar `e5f6a7b8c9d0 (head)`.

Um banco novo, criado só pelo Alembic, roda `upgrade head` normalmente e não precisa desses passos. Nunca use `docker compose down -v` para resolver isso: o `-v` apaga o volume e todos os dados.

## Regras de acesso

No Meta Post as regras de acesso ficam na API, não no banco: não há RLS, e o MySQL só é acessado pelo backend. Toda rota exige usuário autenticado.

| Ação | Quem pode |
| --- | --- |
| Ler posts e comentários | Qualquer usuário logado |
| Criar comentário e reagir | Qualquer usuário logado |
| Editar post ou comentário | Somente o autor |
| Apagar post ou comentário | O autor ou um administrador (a API devolve `can_delete` para o frontend esconder o botão) |
| Remover a própria reação (`reaction=null`) | O próprio usuário, sobre a sua reação |
| Listar, enviar e remover figurinha pessoal | Somente o dono da figurinha |

Como a proteção está na API, qualquer cliente novo (outro frontend, script) precisa passar por ela.

## Armazenamento de imagens

As imagens dos posts e das figurinhas ficam em arquivos na pasta apontada por `UPLOAD_DIR`, dentro do container da API. O banco guarda só o caminho. Nada disso vai para o Git.

| Conteúdo | Pasta | Regras |
| --- | --- | --- |
| Foto do post | `UPLOAD_DIR/posts` | Obrigatória, até 5 MB, em formatos PNG, JPG ou JPEG. |
| Figurinha pessoal | `UPLOAD_DIR/stickers` | Somente WebP e GIF, até 5 MB, máximo de 15 por usuário, sem repetição (hash SHA-256) |

Se `UPLOAD_DIR` não estiver mapeada para um volume do Docker, os arquivos somem sempre que o container da API é recriado (`--build`), enquanto os registros continuam no banco. O resultado é um post que aparece sem imagem.

Para implantar:

1. Mapeie `UPLOAD_DIR` para um volume nomeado no serviço `api` do `docker-compose.yml` (por exemplo, `uploads:/app/uploads`, com o mesmo caminho de `UPLOAD_DIR`).
2. Inclua essa pasta na rotina de backup, junto com o banco.
3. Ao migrar de ambiente, copie a pasta inteira, não só o banco.

## Variáveis de ambiente

As variáveis ficam no `.env` da raiz do projeto, que não deve ser commitado. O `.env.example` mostra os nomes com valores de exemplo.

| Variável | Serviço | Para que serve |
| --- | --- | --- |
| `DATABASE_URL` | API | Conexão com o MySQL; usa charset `utf8mb4` |
| `DB_HOST`, `DB`, `DB_PORT`| API | Endereço e porta do MySQL |
| `DB_NAME` | API | Nome do banco (metaap)
| `DB_USER`, `DB_PASSWORD` | API | Usuário e senha do MySQL |
| `ALLOWED_ORIGINS` | API | URLs do frontend aceitas pelo CORS. Em outro     ambiente, inclua a URL real do frontend |
| `REFRESH_TOKEN_EXPIRE_DAYS`| API | Validade do token de renovação |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | API | Validade do token de acesso |
| `MYSQL_ROOT_PASSWORD` | Banco | Senha do usuário root do MySQL (segredo) |
| `UPLOAD_DIR` | API | Pasta onde ficam as imagens de posts e figurinhas |
| `DEBUG` | API | Com `true`, libera a documentação em `/api/v1/docs`; em produção deve ser `false` |
| `SECRET KEY`| API | Chave de assinatura do login (JWT). Obrigatória em produção; gere com òpenssl rand -hex 32 |







# MetaAPP — versão de demonstração

Aplicativo interno da empresa júnior Meta Consultoria: comercial (funil e leads),
financeiro (contratos, parcelas e fluxo de caixa), acompanhamento de projetos,
RH e organograma, formulários periódicos e dashboards.

Esta é uma cópia pública para demonstração. **Todos os dados são fictícios**,
gerados por [`backend/scripts/seed_mock.py`](backend/scripts/seed_mock.py):
nomes, empresas, valores e datas não correspondem a nenhuma pessoa ou cliente real.

## Stack

- **Backend:** FastAPI + SQLAlchemy (async) + MySQL, em `backend/`
- **Frontend:** Next.js 16 + TypeScript, em `frontend/meta-app/`

## Rodar com Docker (recomendado)

Precisa só do [Docker Desktop](https://www.docker.com/products/docker-desktop/)
instalado e aberto.

```bash
git clone https://github.com/MetaConsultoria-DeV/MetaAPP-demo-trainee.git
cd MetaAPP-demo-trainee
docker compose up --build
```

A primeira subida demora alguns minutos (baixa as imagens e instala as
dependências). Quando o terminal parar de rolar, abra http://localhost:3000
e entre com um dos logins abaixo.

- Frontend: http://localhost:3000
- API: http://localhost:8000/api/v1

Na primeira subida a API cria as tabelas e popula o banco com os dados fictícios.
Para recomeçar do zero: `docker compose down -v`.

### Logins de demonstração

Senha de todos: `demo1234`

| E-mail | Papel | O que vê |
|---|---|---|
| `admin@demo.example.com` | admin | tudo, inclusive gestão de usuários |
| `diretoria@demo.example.com` | director | áreas de diretoria (financeiro, comercial etc.) |
| `membro@demo.example.com` | member | visão de membro: home, perfil, formulários |

## Rodar sem Docker

Precisa de Python 3.12, Node 20 e um MySQL 8 local com um banco vazio.

```bash
cd backend
python -m venv venv && venv\Scripts\activate     # Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env                            # ajuste DB_* para o seu MySQL
python -m scripts.seed_mock                       # cria tabelas + dados fictícios
uvicorn app.main:app --reload --port 8000
```

```bash
cd frontend/meta-app
npm install
copy .env.local.example .env.local
npm run dev                                       # http://localhost:3000
```

Mais detalhes do backend em [`backend/README.md`](backend/README.md).

## Contribuir (trainees)

1. Faça um **fork** deste repositório (botão *Fork*, no canto superior direito).
2. Clone o seu fork e crie uma branch para a tarefa:
   ```bash
   git clone https://github.com/<seu-usuario>/MetaAPP-demo-trainee.git
   cd MetaAPP-demo-trainee
   git switch -c minha-tarefa
   ```
3. Faça as alterações, teste rodando o app e faça commit.
4. Envie para o seu fork (`git push -u origin minha-tarefa`) e abra um
   **Pull Request** para este repositório pelo GitHub.

Quem for adicionado como colaborador pode criar a branch direto aqui, sem fork.

Nunca coloque dados reais da Meta (nomes, e-mails, clientes, valores) neste
repositório: ele é público.

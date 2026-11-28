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

```bash
docker compose up --build
```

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

Mais detalhes da arquitetura em [`MAPA-DO-PROJETO.md`](MAPA-DO-PROJETO.md).

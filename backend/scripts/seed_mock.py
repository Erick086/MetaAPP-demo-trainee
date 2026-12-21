"""
Banco mockado para a versão de demonstração do MetaAPP.

Cria TODAS as tabelas que o app usa (as 12 do MetaAPP e as 27 que, em
produção, pertencem a outro sistema) direto dos models, e preenche com dados
inventados: nomes, empresas, valores e datas são gerados aqui, com semente
fixa, e não têm relação com nenhuma pessoa ou cliente real.

NÃO rode isto contra o banco de produção. O script se recusa a popular um
banco que já tenha membros cadastrados.

Uso:
    cd backend
    python -m scripts.seed_mock

Logins criados (senha de todos: demo1234):
    admin@demo.example.com     papel admin
    diretoria@demo.example.com papel director
    membro@demo.example.com    papel member
"""
import asyncio
import random
import shutil
import uuid
from datetime import date, datetime, timedelta
from decimal import Decimal
from pathlib import Path

from sqlalchemy import func, inspect, select, text

import app.core.database as banco
import app.models  # noqa: F401  (registra todas as tabelas no Base.metadata)
from app.core.config import settings
from app.core.imagens import medir_imagem
from app.core.security import get_password_hash
from app.models.auth import PasswordResetToken  # noqa: F401
from app.models.commercial import (
    DimLeadOrigem, DimMotivoPerdida, Lead, Oportunidade, OportunidadePhaseHistory,
)
from app.models.financial import (
    CategoriaTransacao, Cliente, ContaBancaria, Contrato, ContratoPagamento,
    FormaPagamento, Transacao,
)
from app.models.forms import FormSubmission, FormTemplate
from app.models.hr import (
    Cargo, Celula, Coordenacao, Membro, MembroCargo, MembroCelula,
    MembroCoordenacao, MembroPerfilMetaapp, MembroProjeto, OrgDivisao, OrgNo,
    OrgNoMembro,
)
from app.models.project_tracking import (
    AcompanhamentoProjeto, AcompImpedimento, AcompOrientador, AcompSprint,
    ProjetoExterno,
)
from app.models.service import ProjetoServico, Servico
from app.models.user import User
from app.models.post import Comment, Post, Reaction
from app.schemas.post import REACTION_EMOJIS

SENHA_DEMO = "demo1234"
DOMINIO = "demo.example.com"
FOTOS_SEED = Path(__file__).resolve().parent / "seed_fotos"
HOJE = date.today()
rnd = random.Random(2003)

PRIMEIROS = [
    "Ana", "Bruno", "Carla", "Diego", "Elisa", "Felipe", "Gabriela", "Heitor",
    "Isabela", "João", "Karina", "Lucas", "Mariana", "Nicolas", "Olívia",
    "Pedro", "Rafaela", "Samuel", "Tatiana", "Vinícius", "Yasmin", "Igor",
    "Luana", "Matheus", "Bianca", "Caio", "Débora", "Enzo", "Fernanda", "Gustavo",
]
SOBRENOMES = [
    "Almeida", "Barros", "Cardoso", "Duarte", "Esteves", "Figueira", "Gomes",
    "Henriques", "Lacerda", "Machado", "Nogueira", "Pacheco", "Queiroz",
    "Rezende", "Siqueira", "Teixeira", "Valadares", "Xavier", "Moura", "Paiva",
]
EMPRESAS = [
    "Padaria Bom Grão", "Construtora Horizonte Azul", "Clínica Vida Plena",
    "Ótica Visão Clara", "Mercado Dois Irmãos", "Studio Pilates Equilíbrio",
    "Transportadora Rota Sul", "Café do Largo", "Escola Pequeno Saber",
    "Pet Shop Patas Felizes", "Restaurante Sabor da Serra", "Academia Força Total",
    "Loja Tecido Fino", "Floricultura Jardim Secreto", "Oficina Motor Certo",
    "Farmácia Bem Estar", "Imobiliária Porto Seguro", "Hotel Recanto Verde",
    "Cervejaria Lúpulo Bravo", "Gráfica Ponto Final", "Laboratório Analisa",
    "Coworking Colmeia", "Distribuidora Atlântica", "Confeitaria Doce Encanto",
    "Marcenaria Veio da Madeira", "Consultório Sorriso Leve", "Agência Viagem Boa",
    "Lavanderia Bolha Limpa", "Sorveteria Polo Norte", "Estúdio Foto Clique",
    "Cooperativa Terra Viva", "Livraria Página Virada", "Barbearia Navalha de Ouro",
    "Instituto Aprender Mais", "Hortifruti Folha Verde", "Clínica Veterinária Bicho Bom",
]

CELULAS = [
    ("Presidência", "PRES"), ("Projetos", "PROJ"), ("Comercial", "COM"),
    ("Gestão de Pessoas", "GP"), ("Administrativo-Financeiro", "ADM"),
]
COORDENACOES = [  # (nome, sigla, índice da célula)
    ("Engenharia Civil", "CE", 1), ("Gestão e Negócios", "GN", 1),
    ("Tecnologia e Desenvolvimento", "TD", 1), ("Marketing", "MKT", 2),
    ("Vendas", "VEN", 2), ("Desenvolvimento Humano", "DH", 3),
    ("Financeiro", "FIN", 4),
]
SERVICOS = [  # (nome, sigla, índice da coordenação)
    ("Autovistoria Predial", "AVP", 0), ("Projeto Arquitetônico", "PA", 0),
    ("Laudo Técnico", "LT", 0), ("Análise de Mercado", "AM", 1),
    ("Plano de Negócios", "PN", 1), ("Mapeamento de Processos", "MP", 1),
    ("Desenvolvimento de Site", "SITE", 2), ("Sistema Web", "SW", 2),
    ("Identidade Visual", "IV", 3), ("Plano de Marketing", "PM", 3),
]
CARGOS = [
    "Presidente", "Diretor", "Gerente de Projetos", "Coordenador",
    "Assessor", "Consultor", "Trainee",
]
FASES = [
    "Caixa de Entrada", "Ligação Diagnóstico", "Reunião Diagnóstico",
    "Proposta Comercial", "Negociação", "Pré-Assinatura de Contrato",
]
ORIGENS = ["Indicação", "Site", "Instagram", "Evento", "LinkedIn", "Prospecção ativa"]
MOTIVOS = ["Preço", "Prazo", "Escolheu concorrente", "Sem resposta", "Projeto adiado"]


def _nome() -> str:
    return f"{rnd.choice(PRIMEIROS)} {rnd.choice(SOBRENOMES)}"


def _email(nome: str, usados: set) -> str:
    base = (
        nome.lower().replace(" ", ".")
        .translate(str.maketrans("áàâãéêíóôõúç", "aaaaeeiooouc"))
    )
    email, n = f"{base}@{DOMINIO}", 2
    while email in usados:
        email, n = f"{base}{n}@{DOMINIO}", n + 1
    usados.add(email)
    return email


def _telefone() -> str:
    return f"(21) 9{rnd.randint(1000, 9999)}-{rnd.randint(1000, 9999)}"


def _cnpj_ficticio() -> str:
    # 14 dígitos como no banco real, com dígito verificador "00" inválido:
    # tem cara de CNPJ, mas não é de ninguém.
    return f"00{rnd.randint(100000, 999999)}000100"


def _dias_atras(minimo: int, maximo: int) -> date:
    return HOJE - timedelta(days=rnd.randint(minimo, maximo))


def _colunas_de_foto(conn) -> None:
    existentes = {coluna["name"] for coluna in inspect(conn).get_columns("posts")}
    for coluna in ("media_width", "media_height"):
        if coluna not in existentes:
            conn.execute(text(f"ALTER TABLE posts ADD COLUMN {coluna} INTEGER NULL"))


async def criar_tabelas() -> None:
    async with banco.engine.begin() as conn:
        await conn.run_sync(banco.Base.metadata.create_all)
        await conn.run_sync(_colunas_de_foto)


async def popular() -> None:
    async with banco.AsyncSessionLocal() as s:
        if (await s.execute(select(func.count(Membro.id)))).scalar():
            print("O banco já tem membros. Nada foi alterado (o seed só roda em banco vazio).")
            return

        def add(obj):
            s.add(obj)
            return obj

        # ---------- Estrutura organizacional ----------
        celulas = [add(Celula(nome=n, sigla=sg)) for n, sg in CELULAS]
        await s.flush()
        coords = [
            add(Coordenacao(nome=n, sigla=sg, celula_id=celulas[ic].id))
            for n, sg, ic in COORDENACOES
        ]
        cargos = {n: add(Cargo(nome=n)) for n in CARGOS}
        await s.flush()
        servicos = [
            add(Servico(nome=n, sigla=sg, coordenacao_id=coords[ic].id))
            for n, sg, ic in SERVICOS
        ]

        # ---------- Membros e perfis ----------
        emails: set = set()
        membros = []
        especiais = [
            ("Diretoria Demo", f"diretoria@{DOMINIO}", "Diretor"),
            ("Membro Demo", f"membro@{DOMINIO}", "Consultor"),
        ]
        for nome, email, cargo in especiais:
            emails.add(email)
            membros.append((add(Membro(nome=nome, email=email)), cargo))
        distribuicao = (
            ["Presidente"] + ["Diretor"] * 4 + ["Gerente de Projetos"] * 6
            + ["Coordenador"] * 5 + ["Assessor"] * 8 + ["Consultor"] * 10 + ["Trainee"] * 6
        )
        for cargo in distribuicao:
            nome = _nome()
            membros.append((add(Membro(nome=nome, email=_email(nome, emails))), cargo))
        await s.flush()

        for i, (m, cargo) in enumerate(membros):
            coord = coords[i % len(coords)]
            add(MembroCargo(membro_id=m.id, cargo_id=cargos[cargo].id))
            add(MembroCoordenacao(membro_id=m.id, coordenacao_id=coord.id))
            add(MembroCelula(membro_id=m.id, celula_id=coord.celula_id))
            ativo = i < len(membros) - 3  # três ex-membros para a aba de desligados
            add(MembroPerfilMetaapp(
                membro_id=m.id,
                telefone=_telefone(),
                data_entrada=_dias_atras(60, 900),
                # Aniversários espalhados pelo ano, alguns caindo neste mês.
                data_nascimento=date(rnd.randint(1999, 2006), HOJE.month if i % 6 == 0 else rnd.randint(1, 12), rnd.randint(1, 28)),
                destaque_texto="Mandou muito bem na entrega do último projeto!" if i % 9 == 0 else None,
                ativo=ativo,
                status_vinculo="ativo" if ativo else "desligado",
            ))

        # ---------- Usuários de login ----------
        hash_demo = get_password_hash(SENHA_DEMO)
        add(User(email=f"admin@{DOMINIO}", full_name="Administrador Demo",
                 hashed_password=hash_demo, role="admin"))
        u_dir = add(User(email=f"diretoria@{DOMINIO}", full_name="Diretoria Demo",
                         hashed_password=hash_demo, role="director"))
        u_mem = add(User(email=f"membro@{DOMINIO}", full_name="Membro Demo",
                         hashed_password=hash_demo, role="member"))
        await s.flush()
        perfis = {
            p.membro_id: p
            for p in (await s.execute(select(MembroPerfilMetaapp))).scalars()
        }
        perfis[membros[0][0].id].user_id = u_dir.id
        perfis[membros[1][0].id].user_id = u_mem.id

        # ---------- Organograma ----------
        div = add(OrgDivisao(nome="Diretoria Executiva", slug="diretoria-executiva", ordem=0))
        div2 = add(OrgDivisao(nome="Projetos", slug="projetos", ordem=1))
        await s.flush()
        pres = next(m for m, c in membros if c == "Presidente")
        raiz = add(OrgNo(divisao_id=div.id, membro_id=pres.id, titulo="Presidente", ordem=0))
        await s.flush()
        diretores = [m for m, c in membros if c == "Diretor"]
        for k, d in enumerate(diretores):
            add(OrgNo(divisao_id=div.id, parent_id=raiz.id, membro_id=d.id,
                      titulo=f"Diretor de {CELULAS[1 + k % 4][0]}", ordem=k))
        raiz2 = add(OrgNo(divisao_id=div2.id, titulo="Gerência de Projetos",
                          cargo_id=cargos["Gerente de Projetos"].id, ordem=0))
        await s.flush()
        time_conteudo = add(OrgNo(divisao_id=div2.id, parent_id=raiz2.id,
                                  titulo="Equipe de Conteúdo", ordem=1))
        await s.flush()
        for m, _ in membros[10:14]:
            add(OrgNoMembro(org_no_id=time_conteudo.id, membro_id=m.id))

        # ---------- Comercial ----------
        origens = [add(DimLeadOrigem(raw_value=o, canonical_value=o, source_field="origem")) for o in ORIGENS]
        motivos = [add(DimMotivoPerdida(raw_value=m, canonical_value=m, source_field="motivo")) for m in MOTIVOS]
        formas = [add(FormaPagamento(nome=n)) for n in ("PIX", "Boleto", "Transferência")]
        contas = [
            add(ContaBancaria(nome="Conta Corrente Demo", tipo="banco")),
            add(ContaBancaria(nome="PIX Demo", tipo="pix")),
            add(ContaBancaria(nome="Caixa", tipo="dinheiro")),
        ]
        await s.flush()

        clientes = []
        for empresa in EMPRESAS:
            contato = _nome()
            lead = add(Lead(nome=contato, empresa=empresa, cargo="Sócio(a)",
                            email=_email(contato, emails), telefone=_telefone(),
                            external_source="demo"))
            await s.flush()
            criado = datetime.combine(_dias_atras(5, 420), datetime.min.time()) + timedelta(hours=rnd.randint(8, 18))
            status = rnd.choices(
                ["ativo", "fechado", "desistido", "recusado", "postergado"],
                weights=[35, 45, 7, 10, 3],
            )[0]
            cliente = None
            if status == "fechado":
                cliente = add(Cliente(nome=empresa, cpf_cnpj=_cnpj_ficticio(),
                                      email=lead.email, telefone=lead.telefone,
                                      external_source="demo"))
                await s.flush()
                clientes.append((cliente, criado))
            fase_final = rnd.randint(0, len(FASES) - 1) if status == "ativo" else len(FASES) - 1
            op = add(Oportunidade(
                lead_id=lead.id,
                cliente_id=cliente.id if cliente else None,
                fase_atual_nome=FASES[fase_final],
                fase_atual_id=str(fase_final + 1),
                responsaveis=_nome(),
                valor_fechado=Decimal(rnd.randrange(3000, 40000, 500)) if status == "fechado" else None,
                origem_id=rnd.choice(origens).id,
                motivo_perda_id=rnd.choice(motivos).id if status in ("desistido", "recusado") else None,
                coordenacao_id=rnd.choice(coords[:5]).id,
                status_terminal=status,
                criado_em=criado,
                finalizado_em=criado + timedelta(days=rnd.randint(10, 60)) if status != "ativo" else None,
                external_source="demo",
            ))
            await s.flush()
            momento = criado
            for f in range(1, fase_final + 1):
                dur = rnd.randint(1, 12) * 86400
                momento += timedelta(seconds=dur)
                add(OportunidadePhaseHistory(
                    oportunidade_id=op.id,
                    from_phase_id=str(f), from_phase_nome=FASES[f - 1],
                    to_phase_id=str(f + 1), to_phase_nome=FASES[f],
                    moved_at=min(momento, datetime.now()), moved_by="Equipe Comercial Demo",
                    duration_previous_phase_seconds=dur, external_source="demo",
                ))

        # ---------- Projetos, contratos e parcelas ----------
        gerentes = [m for m, c in membros if c == "Gerente de Projetos"]
        equipe = [m for m, c in membros if c in ("Consultor", "Assessor", "Trainee")]
        projetos = []
        for n, (cliente, criado) in enumerate(clientes):
            inicio = criado.date() + timedelta(days=rnd.randint(15, 40))
            if inicio > HOJE:
                inicio = HOJE - timedelta(days=3)
            servico = rnd.choice(servicos)
            duracao = rnd.randint(60, 150)
            status_proj = "finalizado" if inicio + timedelta(days=duracao) < HOJE else rnd.choice(["ativo"] * 5 + ["pausado"])
            proj = add(ProjetoExterno(
                nome=f"{servico.nome} — {cliente.nome}",
                descricao=f"Projeto fictício de {servico.nome.lower()} para demonstração.",
                descricao_projeto=f"{servico.nome} para {cliente.nome}",
                data_inicio=inicio,
                possui_orientador=n % 3 == 0,
                nome_orientador=f"Prof. {_nome()}" if n % 3 == 0 else None,
                status=status_proj,
                external_source="demo",
            ))
            await s.flush()
            projetos.append(proj)
            add(ProjetoServico(projeto_externo_id=proj.id, servico_id=servico.id))
            add(MembroProjeto(projeto_externo_id=proj.id, membro_id=gerentes[n % len(gerentes)].id,
                              cargo_id=cargos["Gerente de Projetos"].id,
                              coordenacao_id=servico.coordenacao_id, data_entrada=inicio))
            for m in rnd.sample(equipe, 3):
                add(MembroProjeto(projeto_externo_id=proj.id, membro_id=m.id,
                                  cargo_id=cargos["Consultor"].id,
                                  coordenacao_id=servico.coordenacao_id, data_entrada=inicio))
            if n == 0:  # o usuário "membro" demo participa de um projeto
                add(MembroProjeto(projeto_externo_id=proj.id, membro_id=membros[1][0].id,
                                  cargo_id=cargos["Consultor"].id,
                                  coordenacao_id=servico.coordenacao_id, data_entrada=inicio))

            parcelas = rnd.choice([1, 2, 3, 4])
            valor_total = Decimal(rnd.randrange(4000, 36000, 500))
            forma = rnd.choice(formas)
            contrato = add(Contrato(
                cliente_id=cliente.id, projeto_externo_id=proj.id,
                numero=f"{HOJE.year % 100:02d}{n + 1:03d}.{rnd.randint(1000, 9999)}",
                valor_total=valor_total, data_inicio=inicio,
                data_fim=inicio + timedelta(days=duracao),
                quantidade_parcelas=parcelas, forma_pagamento_id=forma.id,
                estimativa_gastos_ppp=(valor_total * Decimal("0.15")).quantize(Decimal("0.01")),
                fase_atual="Finalizado" if status_proj == "finalizado" else "Em execução",
                data_vencimento_base=inicio,
                finalizado_em=datetime.combine(inicio + timedelta(days=duracao), datetime.min.time()) if status_proj == "finalizado" else None,
                external_source="demo",
            ))
            await s.flush()
            valor_parcela = (valor_total / parcelas).quantize(Decimal("0.01"))
            for p in range(parcelas):
                venc = inicio + timedelta(days=30 * p)
                if venc < HOJE - timedelta(days=5):
                    st = "pago" if rnd.random() < 0.85 else "atrasado"
                else:
                    st = "pendente"
                parcela = add(ContratoPagamento(
                    contrato_id=contrato.id, cliente_id=cliente.id,
                    projeto_externo_id=proj.id, forma_pagamento_id=forma.id,
                    valor=valor_parcela, data_vencimento=venc,
                    data_pagamento=venc + timedelta(days=rnd.randint(0, 4)) if st == "pago" else None,
                    status=st, numero_parcela=p + 1, total_parcelas=parcelas,
                    external_source="demo",
                ))
                await s.flush()
                if st == "pago":
                    add(Transacao(
                        data=parcela.data_pagamento, conta_id=contas[0].id, tipo="entrada",
                        celula_id=celulas[1].id, valor=valor_parcela,
                        projeto_externo_id=proj.id, contrato_pagamento_id=parcela.id,
                        external_source="demo",
                    ))

            # ---------- Acompanhamento (PAPE) ----------
            for k in range(rnd.randint(1, 3)):
                resposta = min(inicio + timedelta(days=15 * (k + 1)), HOJE)
                cron = "Concluido" if status_proj == "finalizado" else rnd.choices(
                    ["Dentro do prazo", "Com risco de atraso", "Atrasado"], weights=[6, 3, 1])[0]
                acomp = add(AcompanhamentoProjeto(
                    projeto_externo_id=proj.id, contrato_id=contrato.id,
                    data_resposta=resposta,
                    modelo_gerenciamento=rnd.choice(["Tradicional", "Agil", "Hibrido"]),
                    pct_conclusao=["0-20%", "21-40%", "41-60%", "61-80%", "81-100%"][min(k + rnd.randint(0, 2), 4)],
                    status_cronograma=cron,
                    motivos_atraso="Cliente demorou para enviar documentos." if cron == "Atrasado" else None,
                    capacitacao_equipe=rnd.randint(3, 5), eficacia_metodologia=rnd.randint(3, 5),
                    nivel_retrabalho=rnd.randint(1, 3), comunicacao_cliente=rnd.randint(3, 5),
                    suficiencia_orcamento=rnd.randint(3, 5), orcamento_nao_necessario=False,
                    primeira_resposta=k == 0, cliente_percebeu_valor=rnd.randint(3, 5),
                    pct_marcos_prazo=rnd.choice(["80%", "90%", "100%"]),
                    variacao_escopo=rnd.randint(1, 3), impacto_cliente="Médio",
                    abertura_cliente=rnd.randint(3, 5), satisfacao_cliente=rnd.randint(3, 5),
                    suficiencia_orcamento_nota=rnd.randint(3, 5),
                    external_source="demo",
                ))
                await s.flush()
                add(AcompImpedimento(acompanhamento_id=acomp.id, houve_impedimentos=cron == "Atrasado",
                                     tipo_impedimento="Atraso do cliente" if cron == "Atrasado" else None))
                add(AcompOrientador(acompanhamento_id=acomp.id, possui_orientador=bool(proj.possui_orientador),
                                    nome_orientador=proj.nome_orientador,
                                    efetividade_orientador=rnd.randint(3, 5) if proj.possui_orientador else None,
                                    disponibilidade_orientador=rnd.randint(3, 5) if proj.possui_orientador else None))
                add(AcompSprint(acompanhamento_id=acomp.id, pct_story_points=rnd.choice(["61-80%", "81-100%"])))

        # ---------- Despesas ----------
        cats = [
            add(CategoriaTransacao(nome=n, tipo="saida", celula_id=celulas[ic].id))
            for n, ic in [("Eventos", 3), ("Marketing digital", 2), ("Software e assinaturas", 4),
                          ("Transporte", 1), ("Materiais de escritório", 4), ("Capacitação", 3)]
        ]
        await s.flush()
        for _ in range(60):
            cat = rnd.choice(cats)
            add(Transacao(data=_dias_atras(0, 400), conta_id=rnd.choice(contas).id, tipo="saida",
                          categoria_id=cat.id, celula_id=cat.celula_id,
                          valor=Decimal(rnd.randrange(50, 2500, 10)), external_source="demo"))

        # ---------- Submissões de formulário ----------
        await s.flush()
        templates = (await s.execute(select(FormTemplate))).scalars().all()
        ciclo = HOJE.strftime("%Y-%m")
        for t in templates:
            for m, _ in membros[:15]:
                st = rnd.choice(["concluido", "concluido", "em-andamento", "pendente"])
                add(FormSubmission(
                    template_id=t.id, membro_id=m.id, ciclo=ciclo, status=st,
                    progresso={"concluido": 100, "em-andamento": 50, "pendente": 0}[st],
                    data_submissao=datetime.now() - timedelta(days=rnd.randint(0, 10)) if st == "concluido" else None,
                    projeto_externo_id=rnd.choice(projetos).id if projetos else None,
                ))

        await s.commit()
        print(f"Banco mockado: {len(membros)} membros, {len(EMPRESAS)} leads, "
              f"{len(clientes)} clientes/projetos. Senha dos logins demo: {SENHA_DEMO}")

async def popular_posts() -> None:
    """Posts e comentários fictícios. Roda só se a tabela posts estiver vazia."""
    async with banco.AsyncSessionLocal() as s:
        if (await s.execute(select(func.count(Post.id)))).scalar():
            print("A tabela posts já tem dados. Nada foi alterado.")
            return

        usuarios = (await s.execute(select(User).order_by(User.id))).scalars().all()
        if not usuarios:
            print("Sem usuários para criar posts. Rode o seed de membros primeiro.")
            return

        textos = [
            "Bem-vindos ao Meta Post! Aqui a gente compartilha novidades do dia a dia.",
            "Finalizamos a sprint com todas as entregas no prazo. Parabéns, time!",
            "Alguém tem indicação de leitura boa sobre gestão de projetos?",
            "Reunião de alinhamento amanhã às 10h. Confirmem presença.",
            "Pausa para o café: qual foi o melhor momento da semana de vocês?",
        ]
        comentarios = [
            "Concordo totalmente!",
            "Ótima ideia, vou participar.",
            "Obrigado por compartilhar.",
        ]

        for i, texto in enumerate(textos):
            autor = usuarios[i % len(usuarios)]
            post = Post(user_id=autor.id, content=texto, media_url=None)
            s.add(post)
            await s.flush()  # gera o post.id para usar nos comentários
            for j, c in enumerate(comentarios):
                outro = usuarios[(i + j + 1) % len(usuarios)]
                s.add(Comment(post_id=post.id, user_id=outro.id, content=c))

        await s.commit()
        print(f"Posts fictícios: {len(textos)} posts e {len(textos) * len(comentarios)} comentários.")

async def popular_posts() -> None:
    """Posts, comentários e reações fictícios. Roda só se a tabela posts estiver vazia."""
    async with banco.AsyncSessionLocal() as s:
        if (await s.execute(select(func.count(Post.id)))).scalar():
            print("A tabela posts já tem dados. Nada foi alterado.")
            return

        # Só usuários do seed de demonstração: nunca cria posts em nome de usuários reais.
        usuarios = (await s.execute(
            select(User).where(User.email.like(f"%@{DOMINIO}")).order_by(User.id)
        )).scalars().all()
        if not usuarios:
            print("Sem usuários de demonstração para criar posts.")
            return

        legendas = [
            ("Bem-vindos ao Meta Post! Aqui a gente compartilha novidades do dia a dia.", "boas-vindas.jpg"),
            ("Finalizamos a sprint com todas as entregas no prazo. Parabéns, time!", "sprint.jpg"),
            ("Reunião de alinhamento amanhã às 10h. Confirmem presença.", "reuniao.jpg"),
            ("", "lago.jpg"),
        ]
        comentarios = [("Concordo totalmente!", None), ("", "aurora"), ("Obrigado por compartilhar.", None)]
        tipos = list(REACTION_EMOJIS)
        pasta = settings.UPLOAD_PATH / "posts"
        pasta.mkdir(parents=True, exist_ok=True)

        for i, (legenda, foto) in enumerate(legendas):
            autor = usuarios[i % len(usuarios)]
            nome, largura, altura = None, None, None
            if (FOTOS_SEED / foto).is_file():
                nome = f"{uuid.uuid4().hex}.jpg"
                shutil.copyfile(FOTOS_SEED / foto, pasta / nome)
                largura, altura = medir_imagem(pasta / nome)
            post = Post(
                user_id=autor.id,
                content=legenda,
                media_url=nome,
                media_width=largura,
                media_height=altura,
            )
            s.add(post)
            await s.flush()  # gera o post.id
            for j, (texto, gif) in enumerate(comentarios):
                outro = usuarios[(i + j + 1) % len(usuarios)]
                s.add(Comment(post_id=post.id, user_id=outro.id, content=texto, gif_id=gif))
            for j, u in enumerate(usuarios):  # uma reação de cada usuário, tipos variados
                s.add(Reaction(post_id=post.id, user_id=u.id, emoji=REACTION_EMOJIS[tipos[(i + j) % len(tipos)]]))

        await s.commit()
        print(f"Posts fictícios: {len(legendas)} posts, {len(legendas) * len(comentarios)} comentários "
              f"e {len(legendas) * len(usuarios)} reações.")

async def medir_fotos_antigas() -> None:
    pasta = settings.UPLOAD_PATH / "posts"
    async with banco.AsyncSessionLocal() as s:
        posts = (await s.execute(
            select(Post).where(Post.media_url.is_not(None), Post.media_width.is_(None))
        )).scalars().all()
        for post in posts:
            post.media_width, post.media_height = medir_imagem(pasta / post.media_url)
        await s.commit()


async def main() -> None:
    from scripts.seed_forms import (
        ACOMP_CONSULTORES_DATA, AVALIACAO_360_DATA, PAPE_DATA, seed_template,
    )
    try:
        await criar_tabelas()
        async with banco.AsyncSessionLocal() as s:
            for dados in (PAPE_DATA, AVALIACAO_360_DATA, ACOMP_CONSULTORES_DATA):
                await seed_template(s, dados)
        await popular()
        await popular_posts()
        await medir_fotos_antigas()
    finally:
        await banco.engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())

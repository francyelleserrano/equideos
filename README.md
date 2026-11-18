# equideos

O presente projeto visa substituir o atual controle zootécnico manual (realizado em cadernos) por um aplicativo digital focado na equideocultura. O sistema servirá como um catálogo de fichas individuais virtuais, centralizando todas as informações de cada animal do plantel, facilitando a busca, a rotina e o manejo no setor.

Este repositório contém a **API backend**, construída com [NestJS](https://nestjs.com/), TypeORM e SQLite.

## Tecnologias

- **NestJS 11** (TypeScript)
- **TypeORM** com **better-sqlite3** — banco em arquivo (`database.sqlite`)
- **JWT** (`@nestjs/jwt`) para autenticação e **bcrypt** para hash de senhas
- **class-validator / class-transformer** para validação dos dados de entrada
- **Multer** para upload de fotos
- **Jest** para testes

## Pré-requisitos

- Node.js 20 ou superior
- npm

## Instalação

```bash
git clone https://github.com/francyelleserrano/equideos.git
cd equideos
npm install
```

## Configuração

Copie o arquivo de exemplo e ajuste os valores:

```bash
cp .env.example .env
```

| Variável              | Descrição                                       | Exemplo        |
| --------------------- | ----------------------------------------------- | -------------- |
| `JWT_SECRET`          | Chave usada para assinar os tokens JWT          | `uma-chave-forte` |
| `JWT_EXPIRATION_TIME` | Tempo de validade do token, em segundos         | `3600`         |
| `PORT` _(opcional)_   | Porta do servidor (padrão: `3000`)              | `3000`         |
| `ADMIN_NOME` _(opcional)_  | Nome do primeiro admin, criado ao iniciar se ainda não houver nenhum | `admin` |
| `ADMIN_SENHA` _(opcional)_ | Senha desse primeiro admin                 | `troque-esta-senha` |

> A aplicação não inicia se `JWT_SECRET` ou `JWT_EXPIRATION_TIME` estiverem ausentes.

O banco `database.sqlite` é criado automaticamente na raiz do projeto. Como `synchronize: true` está ativo, o esquema das tabelas é ajustado às entidades a cada inicialização — use apenas em desenvolvimento.

## Executando

```bash
# desenvolvimento (com recarga automática)
npm run start:dev

# desenvolvimento simples
npm run start

# produção
npm run build
npm run start:prod
```

A API fica disponível em `http://localhost:3000`.

## Autenticação

Todas as rotas exigem um token JWT, exceto o login (`POST /auth/login`) e as fotos enviadas (`GET /uploads/<arquivo>`). Sem token, ou com o token vencido, a resposta é `401 Unauthorized`.

### Perfis

| Perfil    | Pode fazer                                                        |
| --------- | ----------------------------------------------------------------- |
| `admin`   | Tudo: consultar, cadastrar, alterar e remover, inclusive usuários |
| `usuario` | Apenas consultar (requisições `GET`)                               |

Um `usuario` que tenta criar, alterar ou remover dados recebe `403 Forbidden`.

O primeiro admin é criado ao iniciar a aplicação, a partir de `ADMIN_NOME` e `ADMIN_SENHA` no `.env`, quando o banco ainda não tem nenhum admin. Depois disso, novos usuários são cadastrados por um admin.

Para obter o token:

1. Faça login (com o admin do `.env` ou com um usuário já cadastrado):

   ```bash
   curl -X POST http://localhost:3000/auth/login \
     -H "Content-Type: application/json" \
     -d '{"nome": "admin", "senha": "troque-esta-senha"}'
   ```

   Resposta:

   ```json
   { "token": "eyJhbGciOi...", "expiresIn": 3600 }
   ```

2. Envie o token no cabeçalho das demais requisições:

   ```
   Authorization: Bearer <token>
   ```

3. Como admin, cadastre outros usuários. O `perfil` é opcional; sem ele, o usuário é criado como `usuario`:

   ```bash
   curl -X POST http://localhost:3000/users \
     -H "Authorization: Bearer <token>" \
     -H "Content-Type: application/json" \
     -d '{"nome": "maria", "senha": "1234", "perfil": "usuario"}'
   ```

## Endpoints

### Usuários e autenticação

| Método | Rota          | Acesso  | Descrição                                              |
| ------ | ------------- | ------- | ------------------------------------------------------ |
| POST   | `/users`      | admin   | Cadastra um usuário (`nome`, `senha`, `perfil` opcional) |
| POST   | `/auth/login` | público | Autentica e retorna o token JWT                        |

### Resumo dos equídeos

| Método | Rota                         | Descrição                                               |
| ------ | ---------------------------- | ------------------------------------------------------- |
| POST   | `/resumo`                     | Cria um resumo                                           |
| GET    | `/resumo`                     | Lista os resumos (com filtros opcionais, ver abaixo)   |
| GET    | `/resumo/:id`                 | Busca um resumo pelo id                                  |
| PUT    | `/resumo`                     | Atualiza um resumo (o `id` vai no corpo)                 |
| DELETE | `/resumo/:id`                 | Remove o resumo e os arquivos de foto associados        |
| POST   | `/resumo/:id/fotos`           | Envia até 10 imagens (`multipart/form-data`, campo `files`) |
| POST   | `/resumo/:id/fotos/urls`      | Associa fotos por URL (`{ "fotos": ["https://..."] }`)  |
| DELETE | `/resumo/:id/fotos/:fotoId`   | Remove uma foto do resumo                                |

#### Corpo de um resumo

```json
{
  "nome": "Trovão",
  "sexo": "M",
  "dataNascimento": "2018-03-15",
  "raca": "Mangalarga Marchador",
  "pelagemId": "3f2b8c1e-0000-4000-8000-000000000000",
  "paiId": "11111111-0000-4000-8000-000000000000",
  "nomeMae": "Lua (Haras Vizinho)",
  "fotos": ["https://exemplo.com/trovao.jpg"]
}
```

| Campo       | Regras                                                  |
| ----------- | ------------------------------------------------------- |
| `id`        | UUID; gerado na criação, obrigatório na atualização     |
| `nome`      | Texto, 3 a 256 caracteres                               |
| `sexo`      | `M` ou `F` (minúsculas são aceitas e convertidas)       |
| `dataNascimento` | Data no formato `AAAA-MM-DD`; não pode ser no futuro |
| `raca`      | Texto, 3 a 256 caracteres                               |
| `pelagemId` | UUID de uma pelagem cadastrada (ver [Pelagens](#pelagens)); um id inexistente retorna `400` |
| `paiId`     | _(opcional)_ UUID do resumo do pai; precisa ser um macho |
| `maeId`     | _(opcional)_ UUID do resumo da mãe; precisa ser uma fêmea |
| `nomePai`   | _(opcional)_ nome do pai, quando ele não tem resumo |
| `nomeMae`   | _(opcional)_ nome da mãe, quando ela não tem resumo |
| `fotos`     | _(opcional)_ lista de URLs                              |

#### Filiação

A filiação ajuda a planejar os cruzamentos. Para cada progenitor, informe **uma** das opções:

- **O id (`paiId`/`maeId`)**, se o animal tem resumo cadastrado. Nesse caso, a resposta traz os dados dele em `pai`/`mae`, e o nome em texto livre é ignorado.
- **Só o nome (`nomePai`/`nomeMae`)**, se o animal não está cadastrado (por exemplo, um cavalo de outro haras).

A API retorna `400` se o id não existir, se o pai não for macho, se a mãe não for fêmea ou se o animal for indicado como pai ou mãe de si mesmo. Quando um resumo é removido, os filhos mantêm o nome do animal em `nomePai`/`nomeMae`.

#### Filtros da listagem

`GET /resumo` aceita os parâmetros de consulta `sexo`, `raca` e `pelagemId`, que podem ser combinados:

```bash
curl "http://localhost:3000/resumo?sexo=F&raca=crioulo" \
  -H "Authorization: Bearer <token>"
```

#### Upload de fotos

```bash
curl -X POST http://localhost:3000/resumo/<id>/fotos \
  -H "Authorization: Bearer <token>" \
  -F "files=@cavalo1.jpg" \
  -F "files=@cavalo2.png"
```

São aceitos os formatos jpg, jpeg, png, gif e webp. Os arquivos são salvos na pasta `uploads/` e servidos em `http://localhost:3000/uploads/<arquivo>`.

### Pelagens

| Método | Rota       | Descrição                                     |
| ------ | ---------- | --------------------------------------------- |
| POST   | `/pelagem` | Cadastra uma pelagem (`nome`, 3 a 256 caracteres) |
| GET    | `/pelagem` | Lista as pelagens cadastradas, em ordem alfabética |

Cadastre as pelagens antes de criar os resumos e use o `id` retornado no campo `pelagemId`. Nomes repetidos são recusados (`409 Conflict`), mesmo com maiúsculas e minúsculas diferentes.

```bash
curl -X POST http://localhost:3000/pelagem \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"nome": "Tordilho"}'
```

```json
{ "id": "3f2b8c1e-...", "nome": "Tordilho" }
```

### Ficha sanitária

Cada equídeo tem uma ficha sanitária, criada automaticamente quando o resumo dele é cadastrado. As rotas usam o **id do equídeo**, o mesmo do resumo. Quando o resumo é removido, a ficha sanitária, os atendimentos e as vacinações do animal são apagados junto.

| Método | Rota                                                   | Descrição                                                     |
| ------ | ------------------------------------------------------ | ------------------------------------------------------------- |
| GET    | `/ficha-sanitaria/:equideoId`                          | Ficha do animal, com atendimentos e vacinações (mais recentes primeiro) |
| PUT    | `/ficha-sanitaria/:equideoId`                          | Atualiza as observações gerais (`{ "observacoesGerais": "..." }`) |
| POST   | `/ficha-sanitaria/:equideoId/atendimentos`             | Registra um atendimento                                       |
| PUT    | `/ficha-sanitaria/:equideoId/atendimentos/:atendimentoId` | Atualiza um atendimento (corpo completo)                   |
| DELETE | `/ficha-sanitaria/:equideoId/atendimentos/:atendimentoId` | Remove um atendimento                                      |
| POST   | `/ficha-sanitaria/:equideoId/vacinacoes`               | Registra uma vacinação                                        |
| PUT    | `/ficha-sanitaria/:equideoId/vacinacoes/:vacinacaoId`  | Atualiza uma vacinação (corpo completo)                       |
| DELETE | `/ficha-sanitaria/:equideoId/vacinacoes/:vacinacaoId`  | Remove uma vacinação                                          |
| GET    | `/ficha-sanitaria/vacinacoes/pendentes?dias=30`        | Próximas doses de todo o plantel nos próximos `dias` (padrão 30), incluindo as atrasadas |

#### Atendimento

```json
{
  "dataAtendimento": "2026-10-20",
  "veterinario": "Dra. Ana",
  "motivo": "Claudicação no membro anterior esquerdo",
  "diagnostico": "Abscesso de casco",
  "observacoes": "Retorno em 7 dias"
}
```

| Campo             | Regras                                              |
| ----------------- | --------------------------------------------------- |
| `dataAtendimento` | Data `AAAA-MM-DD`; não pode ser no futuro           |
| `veterinario`     | Texto, 3 a 256 caracteres                           |
| `motivo`          | Texto obrigatório                                   |
| `diagnostico`     | _(opcional)_ texto                                  |
| `observacoes`     | _(opcional)_ texto                                  |

#### Vacinação

```json
{
  "nomeVacina": "V8",
  "dataAplicacao": "2026-10-01",
  "dose": "Reforço anual",
  "lote": "A1234",
  "proximaDose": "2027-10-01"
}
```

| Campo           | Regras                                                    |
| --------------- | --------------------------------------------------------- |
| `nomeVacina`    | Texto obrigatório, até 256 caracteres                     |
| `dataAplicacao` | Data `AAAA-MM-DD`; não pode ser no futuro                 |
| `dose`          | _(opcional)_ texto, até 100 caracteres                    |
| `lote`          | _(opcional)_ texto, até 100 caracteres                    |
| `proximaDose`   | _(opcional)_ data `AAAA-MM-DD`, depois da `dataAplicacao` |

#### Vacinas pendentes

`GET /ficha-sanitaria/vacinacoes/pendentes` considera só a aplicação **mais recente** de cada vacina em cada animal. Assim, uma dose antiga que já foi reforçada não aparece. Cada item traz `atrasada: true` quando a próxima dose já passou, e a lista vem ordenada pela data da próxima dose:

```json
[
  {
    "id": "7337d696-...",
    "nomeVacina": "V8",
    "dataAplicacao": "2025-11-12",
    "proximaDose": "2026-11-12",
    "atrasada": false,
    "equideo": { "id": "b9cd29b8-...", "nome": "Trovão" }
  }
]
```

### Reprodução

Acompanha o ciclo reprodutivo de cada égua: cobertura, confirmação da prenhez, previsão do parto e parto. As rotas usam o **id da égua** (o mesmo do resumo).

| Método | Rota                                   | Descrição                                                        |
| ------ | -------------------------------------- | ---------------------------------------------------------------- |
| GET    | `/reproducao/em-andamento`             | Reproduções em andamento do plantel, pelo parto mais próximo     |
| GET    | `/reproducao/:equideoId`               | Histórico reprodutivo da égua, da cobertura mais recente para a mais antiga |
| POST   | `/reproducao/:equideoId`               | Registra uma cobertura                                           |
| PUT    | `/reproducao/:equideoId/:reproducaoId` | Atualiza a reprodução (corpo completo), por exemplo para registrar a confirmação ou o parto |
| DELETE | `/reproducao/:equideoId/:reproducaoId` | Remove a reprodução                                              |

```json
{
  "tipoCobertura": "Monta natural",
  "reprodutorId": "22222222-0000-4000-8000-000000000000",
  "dataCobertura": "2026-01-10",
  "dataConfirmacaoPrenhez": "2026-01-28"
}
```

| Campo                    | Regras                                                                 |
| ------------------------ | ---------------------------------------------------------------------- |
| `tipoCobertura`          | `"Monta natural"` ou `"Inseminação artificial"`                       |
| `reprodutorId`           | _(opcional)_ UUID do resumo do garanhão; precisa ser um macho          |
| `nomeReprodutor`         | _(opcional)_ nome do garanhão, quando ele não tem resumo (ex.: sêmen comprado) |
| `dataCobertura`          | _(opcional)_ data `AAAA-MM-DD`; não pode ser no futuro                 |
| `dataConfirmacaoPrenhez` | _(opcional)_ data `AAAA-MM-DD`; não pode ser no futuro nem antes da cobertura |
| `dataPrevistaParto`      | _(opcional)_ se não for enviada, é calculada como cobertura + 340 dias |
| `dataParto`              | _(opcional)_ data `AAAA-MM-DD`; não pode ser no futuro nem antes da cobertura ou da confirmação |
| `situacao`               | _(opcional)_ `"Em andamento"` (padrão), `"Concluída"` ou `"Interrompida"` |

Regras:

- A rota precisa ser de uma **fêmea** (`400` caso contrário).
- Para o reprodutor, vale a mesma regra da filiação: se vier o `reprodutorId`, o `nomeReprodutor` é ignorado.
- Ao informar a `dataParto`, a situação passa a ser `"Concluída"` automaticamente. `"Concluída"` sem `dataParto` é recusada.
- Cada égua pode ter **uma** reprodução `"Em andamento"` por vez (`409` na segunda).
- O potro não é criado automaticamente. Depois do parto, cadastre o resumo dele com `paiId`/`maeId`.
- Quando a égua é removida, o histórico reprodutivo dela é apagado junto. Quando o garanhão é removido, as reproduções mantêm o nome dele em `nomeReprodutor`.

## Estrutura do projeto

```
src/
├── main.ts                 # Inicialização, validação global e arquivos estáticos
├── app.module.ts           # Módulo raiz: banco, configuração e guard global de JWT
├── auth/                   # Login, AuthGuard e decorador @Public()
├── users/                  # Cadastro de usuários (entidade Usuario)
├── resumo/                 # Resumo dos equídeos (rotas /resumo)
├── entities/               # Entidades compartilhadas: Equideo, Foto, Pelagem, Local, FichaSanitaria, Atendimento, Vacinacao, Reproducao
├── pelagem/                # Cadastro e listagem de pelagens
├── ficha-sanitaria/        # Ficha sanitária: atendimentos, vacinações e vacinas pendentes
├── reproducao/             # Coberturas, prenhez e partos das éguas
├── common/storage/         # Gerenciamento dos arquivos enviados
└── __mocks__/              # Mocks usados nos testes
uploads/                    # Fotos enviadas
database.sqlite             # Banco de dados SQLite
```

## Testes

```bash
npm run test        # testes unitários
npm run test:watch  # modo observação
npm run test:cov    # cobertura
npm run test:e2e    # testes end-to-end
```

## Qualidade de código

```bash
npm run lint    # ESLint
npm run format  # Prettier
```

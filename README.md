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

Todas as rotas exigem um token JWT, exceto o cadastro de usuário e o login.

1. Crie um usuário:

   ```bash
   curl -X POST http://localhost:3000/users \
     -H "Content-Type: application/json" \
     -d '{"nome": "maria", "senha": "1234"}'
   ```

2. Faça login para obter o token:

   ```bash
   curl -X POST http://localhost:3000/auth/login \
     -H "Content-Type: application/json" \
     -d '{"nome": "maria", "senha": "1234"}'
   ```

   Resposta:

   ```json
   { "token": "eyJhbGciOi...", "expiresIn": 3600 }
   ```

3. Envie o token no cabeçalho das demais requisições:

   ```
   Authorization: Bearer <token>
   ```

## Endpoints

### Usuários e autenticação

| Método | Rota          | Público | Descrição                                   |
| ------ | ------------- | :-----: | ------------------------------------------- |
| POST   | `/users`      |   ✅    | Cadastra um usuário (`nome`, `senha`)       |
| POST   | `/auth/login` |   ✅    | Autentica e retorna o token JWT             |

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

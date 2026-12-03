# equideos

O presente projeto visa substituir o atual controle zootécnico manual (realizado em cadernos) por um aplicativo digital focado na equideocultura. O sistema servirá como um catálogo de fichas individuais virtuais, centralizando todas as informações de cada animal do plantel, facilitando a busca, a rotina e o manejo no setor.

Este repositório reúne o **backend** (API em [NestJS](https://nestjs.com/), TypeORM e SQLite) e o **frontend** do aplicativo.

```
equideos/
├── backend/             # API NestJS (código, testes, .env, uploads)
├── frontend/            # Aplicativo frontend
├── database/            # Diagramas do banco
└── docker-compose.yml   # Sobe o backend com os volumes do banco e das fotos
```

As instruções abaixo se referem ao backend e devem ser executadas dentro da pasta `backend/`.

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
cd equideos/backend
npm install
```

## Configuração

Dentro de `backend/`, copie o arquivo de exemplo e ajuste os valores:

```bash
cp .env.example .env
```

| Variável              | Descrição                                       | Exemplo        |
| --------------------- | ----------------------------------------------- | -------------- |
| `JWT_SECRET`          | Chave usada para assinar os tokens JWT          | `uma-chave-forte` |
| `JWT_EXPIRATION_TIME` | Tempo de validade do token, em segundos         | `3600`         |
| `PORT` _(opcional)_   | Porta do servidor (padrão: `3000`)              | `3000`         |
| `DB_PATH` _(opcional)_ | Caminho do arquivo SQLite (padrão: `database.sqlite`, dentro de `backend/`) | `/database/database.sqlite` |
| `CORS_ORIGINS` _(opcional)_ | Origens do front autorizadas a chamar a API, separadas por vírgula. Se ficar vazio, aceita qualquer porta de `localhost`/`127.0.0.1` | `http://localhost:5173,https://equideos.app` |
| `SUPER_ADMIN_NOME` _(opcional)_  | Nome do super admin, criado ao iniciar se ainda não houver nenhum | `Maria Souza` |
| `SUPER_ADMIN_EMAIL` _(opcional)_ | Email de login do super admin | `maria@exemplo.com` |
| `SUPER_ADMIN_SENHA` _(opcional)_ | Senha provisória do super admin (deve ser trocada no primeiro acesso) | `troque-esta-senha` |

> A aplicação não inicia se `JWT_SECRET` ou `JWT_EXPIRATION_TIME` estiverem ausentes.

O banco `database.sqlite` é criado automaticamente dentro de `backend/` (ou no caminho definido em `DB_PATH`; a pasta precisa existir ou poder ser criada pelo seu usuário). Como `synchronize: true` está ativo, o esquema das tabelas é ajustado às entidades a cada inicialização — use apenas em desenvolvimento.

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

Todas as rotas exigem um token JWT, exceto o login (`POST /auth/login`) e a **visualização** dos arquivos de foto (`GET /uploads/<arquivo>`). Enviar, associar ou remover fotos exige token de admin, como qualquer outra alteração. Sem token, ou com o token vencido, a resposta é `401 Unauthorized`.

### Perfis

| Perfil        | Pode fazer                                                                 |
| ------------- | -------------------------------------------------------------------------- |
| `super_admin` | Tudo o que o admin faz, e também gerenciar as contas (criar, listar, alterar perfil, redefinir senha e remover) |
| `admin`       | Consultar, cadastrar, alterar e remover dados                              |
| `usuario`     | Apenas consultar (requisições `GET`)                                       |

Um `usuario` que tenta criar, alterar ou remover dados recebe `403 Forbidden`. Um `admin` ou `usuario` que tenta acessar `/users` também recebe `403 Forbidden`.

Existe um único super admin. Ele é criado ao iniciar a aplicação, a partir de `SUPER_ADMIN_NOME`, `SUPER_ADMIN_EMAIL` e `SUPER_ADMIN_SENHA` no `.env`, quando o banco ainda não tem nenhum. Não é possível criar outro super admin pela API, nem alterar ou remover a conta dele.

### Senha provisória

Toda conta nova (inclusive a do super admin criada pelo `.env`) começa com uma **senha provisória**. Enquanto ela não for trocada, o login retorna `"trocarSenha": true` e o token só serve para trocar a senha: qualquer outra rota responde `403 Forbidden`. O mesmo acontece depois que o super admin redefine a senha de alguém.

### Passo a passo

1. Faça login com email e senha:

   ```bash
   curl -X POST http://localhost:3000/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email": "maria@exemplo.com", "senha": "troque-esta-senha"}'
   ```

   Resposta:

   ```json
   { "token": "eyJhbGciOi...", "expiresIn": 3600, "trocarSenha": true }
   ```

2. Se `trocarSenha` vier `true`, troque a senha. A nova senha precisa ter no mínimo 8 caracteres e ser diferente da atual. A resposta traz um **token novo**, que deve substituir o anterior:

   ```bash
   curl -X PATCH http://localhost:3000/auth/senha \
     -H "Authorization: Bearer <token>" \
     -H "Content-Type: application/json" \
     -d '{"senhaAtual": "troque-esta-senha", "novaSenha": "uma-senha-forte"}'
   ```

3. Envie o token no cabeçalho das demais requisições:

   ```
   Authorization: Bearer <token>
   ```

4. Como super admin, cadastre as pessoas do setor. O `perfil` é opcional (`admin` ou `usuario`; sem ele, a conta é criada como `usuario`). A `senha` informada é provisória:

   ```bash
   curl -X POST http://localhost:3000/users \
     -H "Authorization: Bearer <token>" \
     -H "Content-Type: application/json" \
     -d '{"nome": "João Silva", "email": "joao@exemplo.com", "senha": "1234", "perfil": "usuario"}'
   ```

> O email é usado no login e não pode se repetir (maiúsculas e espaços nas pontas são ignorados). O nome serve para identificar a pessoa na lista de contas.
>
> Remover uma conta ou mudar o perfil passa a valer quando o token atual da pessoa vencer (`JWT_EXPIRATION_TIME`).

## Endpoints

### Usuários e autenticação

| Método | Rota                  | Acesso      | Descrição                                              |
| ------ | --------------------- | ----------- | ------------------------------------------------------ |
| POST   | `/auth/login`         | público     | Autentica com `email` e `senha` e retorna o token JWT |
| PATCH  | `/auth/senha`         | todos       | Troca a própria senha (`senhaAtual`, `novaSenha`) e retorna um token novo |
| POST   | `/users`              | super admin | Cadastra uma conta (`nome`, `email`, `senha` provisória, `perfil` opcional) |
| GET    | `/users`              | super admin | Lista as contas em ordem de nome (sem as senhas)        |
| PATCH  | `/users/:id/perfil`   | super admin | Altera o perfil (`{ "perfil": "admin" }` ou `"usuario"`) |
| PATCH  | `/users/:id/senha`    | super admin | Define uma nova senha provisória (`{ "senha": "..." }`) |
| DELETE | `/users/:id`          | super admin | Remove a conta                                          |

### Resumo dos equídeos

| Método | Rota                          | Acesso | Descrição                                               |
| ------ | ----------------------------- | ------ | ------------------------------------------------------- |
| POST   | `/resumo`                     | admin  | Cria um resumo                                           |
| GET    | `/resumo`                     | todos  | Lista os resumos (com filtros opcionais, ver abaixo)   |
| GET    | `/resumo/:id`                 | todos  | Busca um resumo pelo id                                  |
| PUT    | `/resumo`                     | admin  | Atualiza um resumo (o `id` vai no corpo)                 |
| DELETE | `/resumo/:id`                 | admin  | Remove o resumo e os arquivos de foto associados        |
| POST   | `/resumo/:id/fotos`           | admin  | Envia até 10 imagens (`multipart/form-data`, campo `files`) |
| POST   | `/resumo/:id/fotos/urls`      | admin  | Associa fotos por URL (`{ "fotos": ["https://..."] }`)  |
| DELETE | `/resumo/:id/fotos/:fotoId`   | admin  | Remove uma foto do resumo                                |

"Todos" significa qualquer usuário logado (`super_admin`, `admin` ou `usuario`). Onde está "admin", o `super_admin` também tem acesso.

#### Corpo de um resumo

```json
{
  "nome": "Trovão",
  "sexo": "M",
  "dataNascimento": "2018-03-15",
  "racaId": "7d1c2a3b-0000-4000-8000-000000000000",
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
| `racaId`    | UUID de uma raça cadastrada (ver [Raças](#raças)); um id inexistente retorna `400` |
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

`GET /resumo` aceita os parâmetros de consulta `sexo`, `racaId`, `raca` e `pelagemId`, que podem ser combinados:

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

São aceitos os formatos jpg, jpeg, png, gif e webp. Os arquivos são salvos na pasta `uploads/` e servidos em `http://localhost:3000/uploads/<arquivo>`. Enviar e remover fotos é restrito ao admin; já os arquivos em `/uploads` podem ser abertos sem token, para que funcionem direto numa tag `<img>`.

### Raças

| Método | Rota        | Acesso | Descrição                                     |
| ------ | ----------- | ------ | --------------------------------------------- |
| POST   | `/raca`     | admin  | Cadastra uma raça (`nome`, 3 a 256 caracteres) |
| GET    | `/raca`     | todos  | Lista as raças cadastradas, em ordem alfabética; com `q`, funciona como autocomplete |
| PUT    | `/raca/:id` | admin  | Renomeia a raça (`{ "nome": "..." }`); o novo nome aparece em todos os equídeos dela |
| DELETE | `/raca/:id` | admin  | Remove a raça da lista                          |

Cadastre as raças antes de criar os resumos e use o `id` retornado no campo `racaId`. Nomes repetidos são recusados (`409 Conflict`), mesmo com maiúsculas, minúsculas ou acentos diferentes ("Árabe" e "arabe" são a mesma raça). Uma raça inexistente retorna `404 Not Found`.

```bash
curl -X POST http://localhost:3000/raca \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"nome": "Mangalarga Marchador"}'
```

```json
{ "id": "7d1c2a3b-...", "nome": "Mangalarga Marchador" }
```

Para autocomplete, envie `q` (e, se quiser, `limite`, de 1 a 50, padrão 10). A busca ignora maiúsculas e acentos, e as raças que começam com o trecho vêm primeiro.

```bash
curl "http://localhost:3000/raca?q=man" -H "Authorization: Bearer <token>"
```

A remoção é lógica (soft delete): a raça some da listagem e não pode ser escolhida em novos resumos, mas os equídeos que já a usam continuam mostrando o nome dela. Na resposta do resumo, a raça vem no objeto `raca` (`{ "id", "nome" }`), junto com o `racaId`.

#### Migração das raças antigas

Antes deste cadastro, a raça era um texto livre no resumo. Ao iniciar, a API converte esses textos automaticamente: cada raça diferente (ignorando maiúsculas, acentos e espaços nas pontas) vira uma raça cadastrada, e os equídeos passam a apontar para ela. A conversão roda só para os equídeos que ainda não têm `racaId` e não precisa de nenhuma ação manual. O texto antigo continua guardado na coluna `raca` da tabela, mas não aparece mais na API.

### Pelagens

| Método | Rota       | Acesso | Descrição                                     |
| ------ | ---------- | ------ | --------------------------------------------- |
| POST   | `/pelagem` | admin  | Cadastra uma pelagem (`nome`, 3 a 256 caracteres) |
| GET    | `/pelagem` | todos  | Lista as pelagens cadastradas, em ordem alfabética; com `q`, funciona como autocomplete |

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

Para autocomplete, envie `q` (e, se quiser, `limite`, de 1 a 50, padrão 10). A busca ignora maiúsculas e acentos, e as pelagens que começam com o trecho vêm primeiro. Sem `q`, a lista completa é devolvida como antes. A resposta traz o `id`, que vai no `pelagemId` do resumo.

```bash
curl "http://localhost:3000/pelagem?q=alazao" -H "Authorization: Bearer <token>"
```

```json
[{ "id": "9a1c...", "nome": "Alazão" }]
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
| `dataPrevistaParto`      | _(opcional)_ se não for enviada, é calculada como cobertura + 330 dias |
| `dataParto`              | _(opcional)_ data `AAAA-MM-DD`; não pode ser no futuro nem antes da cobertura ou da confirmação |
| `situacao`               | _(opcional)_ `"Em andamento"` (padrão), `"Concluída"` ou `"Interrompida"` |

Regras:

- A rota precisa ser de uma **fêmea** (`400` caso contrário).
- Para o reprodutor, vale a mesma regra da filiação: se vier o `reprodutorId`, o `nomeReprodutor` é ignorado.
- Ao informar a `dataParto`, a situação passa a ser `"Concluída"` automaticamente. `"Concluída"` sem `dataParto` é recusada.
- Cada égua pode ter **uma** reprodução `"Em andamento"` por vez (`409` na segunda).
- O potro não é criado automaticamente. Depois do parto, cadastre o resumo dele com `paiId`/`maeId`.
- Quando a égua é removida, o histórico reprodutivo dela é apagado junto. Quando o garanhão é removido, as reproduções mantêm o nome dele em `nomeReprodutor`.

### Características

As características são símbolos pré-prontos (marcas, cicatrizes, redemoinhos etc.) que a pessoa arrasta até o desenho do cavalo no resumo. O catálogo de símbolos fica no front; o back guarda cada símbolo posicionado: qual é (`nome`, `descricao`, `imagem`, `alt`) e onde está no desenho (`coordenadaX`, `coordenadaY`).

Cada "ok" salva um símbolo: `POST` ao posicionar um novo, `PUT` ao confirmar depois de movê-lo. As rotas usam o **id do equídeo** (o mesmo do resumo).

| Método | Rota                                           | Acesso | Descrição                                          |
| ------ | ---------------------------------------------- | ------ | -------------------------------------------------- |
| GET    | `/caracteristica/:equideoId`                   | todos  | Lista as características                            |
| POST   | `/caracteristica/:equideoId`                   | admin  | Salva um símbolo posicionado                        |
| PUT    | `/caracteristica/:equideoId/:caracteristicaId` | admin  | Atualiza o símbolo (corpo completo), por exemplo a nova posição |
| DELETE | `/caracteristica/:equideoId/:caracteristicaId` | admin  | Remove o símbolo do desenho                         |

| Campo         | Obrigatório | Descrição                                                              |
| ------------- | :---------: | ---------------------------------------------------------------------- |
| `nome`        |     ✅      | Nome do símbolo, até 256 caracteres                                      |
| `descricao`   |             | Descrição livre da característica (ex.: tamanho, cor, localização)       |
| `coordenadaX` |     ✅      | Posição horizontal, de `0` (borda esquerda) a `1` (borda direita) do desenho |
| `coordenadaY` |     ✅      | Posição vertical, de `0` (topo) a `1` (base) do desenho                  |
| `imagem`      |             | Caminho ou URL da imagem do símbolo no front                             |
| `alt`         |             | Texto alternativo da imagem. Se não vier, é usado o `nome`               |

As coordenadas são **relativas** ao tamanho do desenho, com a origem no canto superior esquerdo. Assim o símbolo fica no mesmo ponto do cavalo em qualquer tamanho de tela. Para converter no front:

```js
// ao soltar o símbolo
const coordenadaX = (evento.clientX - desenho.left) / desenho.width;
const coordenadaY = (evento.clientY - desenho.top) / desenho.height;

// ao exibir
simbolo.style.left = `${coordenadaX * 100}%`;
simbolo.style.top = `${coordenadaY * 100}%`;
```

```bash
curl -X POST http://localhost:3000/caracteristica/<equideoId> \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"nome": "Estrela", "descricao": "Estrela pequena, no centro da testa", "coordenadaX": 0.42, "coordenadaY": 0.18, "imagem": "/simbolos/estrela.svg"}'
```

```json
{
  "id": "5c9e0f2a-...",
  "equideoId": "<equideoId>",
  "nome": "Estrela",
  "descricao": "Estrela pequena, no centro da testa",
  "coordenadaX": 0.42,
  "coordenadaY": 0.18,
  "imagem": "/simbolos/estrela.svg",
  "alt": "Estrela"
}
```

- `GET /resumo/:id` já traz as características do equídeo no campo `caracteristicas`, para o desenho abrir com os símbolos no lugar.
- Coordenadas fora de 0 a 1 retornam `400 Bad Request`. Equídeo inexistente ou característica de outro equídeo retornam `404 Not Found`.
- Quando o resumo é removido, as características dele são apagadas junto.

## Estrutura do backend

```
src/
├── main.ts                 # Inicialização, validação global e arquivos estáticos
├── app.module.ts           # Módulo raiz: banco, configuração e guard global de JWT
├── auth/                   # Login, AuthGuard e decorador @Public()
├── users/                  # Cadastro de usuários (entidade Usuario)
├── resumo/                 # Resumo dos equídeos (rotas /resumo)
├── entities/               # Entidades compartilhadas: Equideo, Foto, Pelagem, Raca, Local, FichaSanitaria, Atendimento, Vacinacao, Reproducao, Caracteristica
├── pelagem/                # Cadastro e listagem de pelagens
├── raca/                   # Cadastro de raças e migração das raças em texto
├── ficha-sanitaria/        # Ficha sanitária: atendimentos, vacinações e vacinas pendentes
├── reproducao/             # Coberturas, prenhez e partos das éguas
├── caracteristica/         # Símbolos posicionados no desenho do cavalo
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

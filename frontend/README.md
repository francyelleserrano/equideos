# Projeto Equídeos — aplicativo (React Native + Expo)

Aplicativo (celular e navegador) para o controle zootécnico digital do plantel de equídeos. Consome a API do
repositório [`equideos`](https://github.com/francyelleserrano/equideos) (NestJS + SQLite, pasta `backend/`).

**O que tem:**

- **Resumo** (início): totais do plantel, vacinas pendentes e próximos partos.
- **Cavalos**: lista com busca e filtros (sexo, raça, pelagem), cadastro, edição e exclusão.
- **Dentro de cada cavalo**: Detalhes (genealogia e fotos), Ficha sanitária, Reprodução e Resenha.
- **Resenha**: dados resumidos do animal, a ficha com as características posicionadas e a descrição de cada uma.
- **Cadastros**: raças, pelagens (cadastrar, renomear e excluir), usuários (só o super admin) e minha conta (trocar senha, sair).

---

## Pré-requisitos

- **Node.js 20 ou superior** e **npm**.
- A **API rodando** (passo 1).
- Para testar no celular: o app **Expo Go**, com o celular na **mesma rede Wi-Fi** do computador.
- Opcional: Android Studio (emulador Android) ou Xcode (simulador iOS, só no Mac).

---

## 1. Subir a API

No repositório do backend:

```bash
git clone https://github.com/francyelleserrano/equideos.git
cd equideos/backend
npm install
cp .env.example .env      # e edite o .env (abaixo)
npm run start:dev
```

No `.env` **do backend**, defina:

| Variável | Para quê |
| --- | --- |
| `JWT_SECRET` e `JWT_EXPIRATION_TIME` | Obrigatórias (a API não inicia sem elas). |
| `SUPER_ADMIN_NOME`, `SUPER_ADMIN_EMAIL` e `SUPER_ADMIN_SENHA` | Criam o **super admin** ao iniciar (se ainda não existir). É o login para o primeiro acesso ao app. A senha é provisória. |
| `CORS_ORIGINS` | *(opcional)* Se vazio, a API aceita qualquer porta de `localhost`. Se abrir o app no navegador por outro endereço (ex.: `http://192.168.0.20:8081`), coloque esse endereço aqui. |

A API sobe em `http://localhost:3000`.

---

## 2. Configurar o endereço da API no app

O arquivo `.env` da raiz deste projeto diz onde está a API:

```
EXPO_PUBLIC_API_URL=http://192.168.0.107:3000
```

| Onde você abre o app | Endereço |
| --- | --- |
| Navegador, no mesmo computador da API | `http://localhost:3000` |
| Emulador Android | `http://10.0.2.2:3000` |
| Celular físico (Expo Go) | `http://IP-DO-COMPUTADOR:3000` (ex.: `http://192.168.0.107:3000`) |

Para descobrir o IP do computador: `ipconfig` (Windows) ou `ifconfig` / `ip a` (Mac/Linux).
Depois de mudar o `.env`, reinicie com `npm start -- -c`.

---

## 3. Instalar e rodar o app

```bash
npm install
npx expo install --fix     # ajusta as versões das bibliotecas ao Expo
npm start -- -c
```

No terminal do Expo: tecla **`w`** abre no navegador, **`a`** no emulador Android, **`i`** no simulador iOS, ou
escaneie o **QR code** com o Expo Go. Atalhos: `npm run web`, `npm run android`, `npm run ios`.

---

## 4. Primeiro acesso, perfis e senhas

O login é por **e-mail e senha**. Não existe cadastro público.

1. Entre com o super admin definido no `.env` do backend.
2. Como a senha dele é **provisória**, o app abre direto a tela **Defina sua senha** (mínimo de 8 caracteres,
   diferente da atual). Só depois disso o app libera o resto.
3. Para dar acesso a outras pessoas: **Cadastros → Usuários** (aparece só para o super admin). Lá dá para cadastrar
   (nome, e-mail, senha provisória e perfil), listar, mudar o perfil, redefinir a senha e remover contas.
   Toda conta nova entra com senha provisória e precisa trocá-la no primeiro acesso.

| Perfil | Pode |
| --- | --- |
| `super_admin` | Tudo o que o admin faz, mais gerenciar contas. Existe um só. |
| `admin` | Consultar, cadastrar, alterar e remover dados. |
| `usuario` | Só consultar. |

Quem entra como `usuario` vê o app **só para consulta**: somem os botões de cadastrar, editar e excluir (cavalos,
ficha sanitária, reprodução, raças, pelagens) e a resenha fica apenas para visualização. O app descobre o perfil lendo o
token ou, se o token não trouxer, perguntando à API (sem alterar nada). Quem de fato barra é o backend: se alguém
sem permissão chegar a tentar uma alteração, a API responde 403 e o app explica.
Mudar perfil ou remover uma conta passa a valer quando o token atual da pessoa vencer.
Qualquer pessoa pode trocar a própria senha em **Cadastros → Minha conta**.

**Raças e pelagens.** A raça e a pelagem de cada cavalo são escolhidas de listas cadastradas, então antes de
cadastrar o primeiro cavalo cadastre pelo menos uma de cada em **Cadastros → Raças** e **Cadastros → Pelagens**.
Nas duas listas dá para **cadastrar, renomear e excluir** (nomes repetidos são recusados, mesmo com maiúsculas ou
acentos diferentes). Detalhes de cada uma:

- **Raça**: renomear muda o nome em todos os cavalos dela. Excluir é lógico: a raça some da lista e não pode ser
  escolhida em novos cadastros, mas os cavalos que já a usam continuam mostrando o nome. O app avisa quantos animais
  são afetados antes de excluir.
- **Pelagem**: o app não deixa excluir uma pelagem enquanto houver cavalos usando. Renomear e excluir dependem de
  rotas que a API ainda não tem (veja as pendências).

---

## 5. Resenha (ficha com as características)

**A imagem da ficha** — troque `assets/images/ficha-cavalo.png` pela sua (ou mude o caminho em `src/assets.ts`).
Se aparecer com sobras brancas nas laterais ou em cima, ajuste `FICHA_PROPORCAO` (largura ÷ altura) no mesmo arquivo.

**As imagens das características — é só colocar na pasta:**

1. Copie as imagens para **`assets/simbolos/`** (PNG de preferência, com fundo transparente; também JPG, WEBP, GIF.
   SVG não aparece no celular).
2. Rode `npm start` (ou `npm run web`). O catálogo é montado sozinho a partir da pasta.
   Com o app já aberto, rode `npm run simbolos` em outro terminal.

O nome da característica vem do nome do arquivo. Os 28 nomes da lista do projeto já estão cadastrados **com
acentuação** em `scripts/nomes-simbolos.json` (ex.: `Cordao.png` → "Cordão", `Calcado medio 2.png` → "Calçado
médio 2", `Bebe em branco.png` → "Bebê em branco"). O arquivo pode ter ou não acento, maiúsculas, espaços, `_` ou `-`.
Para um nome novo, é só colocar o arquivo; para acentuá-lo, acrescente uma linha no JSON.
Enquanto a pasta estiver vazia, aparecem alguns símbolos de exemplo.

**Como usar:**

- **+ Nova característica** (na lateral): cadastra uma nova com nome, símbolo de até 3 caracteres, cor e, se quiser,
  uma imagem de até 300 KB. Ela entra no catálogo na hora, mas fica salva só naquele navegador/aparelho; para todos
  verem o desenho, coloque a imagem em `assets/simbolos`. As criadas no app têm um ✕ para excluir do catálogo.
- Toque numa característica para colocá-la na ficha e arraste até o ponto exato. Confirme com **OK**
  (salva: `POST` se for nova, `PUT` se já estava salva e foi alterada). **OK em todos** confirma de uma vez.
- Com um símbolo selecionado: escreva a **descrição**, mude o **tamanho**, **gire** (de 15 em 15 graus) e use o
  **ajuste fino** (setas). Imagens de qualquer tamanho funcionam; a selecionada ganha um brilho no contorno.
- Acima da ficha ficam os dados resumidos do animal; abaixo, a caixa **Descrição das características**, com o
  símbolo, o nome e o texto de cada uma.

---

## 6. Estrutura

```
App.tsx                      # raiz: autenticação, navegação, título e ícone do navegador
.env                         # EXPO_PUBLIC_API_URL
assets/
├── images/ficha-cavalo.png  # a ficha
├── simbolos/                # as imagens das características (coloque aqui)
└── icon.png, favicon.png    # ícone de cavalo
scripts/
├── gerar-simbolos.js        # monta o catálogo a partir de assets/simbolos
└── nomes-simbolos.json      # nomes com acentuação
src/
├── assets.ts, config.ts     # imagem/proporção da ficha; flags de tamanho e giro
├── navigation/              # abas, telas e URLs do navegador
├── contexts/AuthContext.tsx # login, token, senha provisória e perfil
├── services/                # chamadas à API (axios), upload, ajustes locais
├── data/                    # simbolos.ts e simbolos.generated.ts (gerado)
├── components/              # Select, Accordion, NomeCrud, FichaCavalo, UsersPanel, ChangePasswordForm...
└── screens/                 # Login, TrocarSenha, Dashboard, HorseList, HorseForm, HorseDetails, Cadastros...
```

---

## 7. Pendências conhecidas

- **Editar/excluir pelagem**: a tela existe, mas a API só tem `GET` e `POST` em `/pelagem`. O backend precisa de
  `PUT` e `DELETE` em `/pelagem/:id`; sem isso o app avisa na tela.
- **Tamanho e giro dos símbolos**: a API não tem esses campos; por enquanto ficam salvos só no navegador/aparelho
  de quem ajustou. Quando o back aceitar `escala` (número, padrão 1) e `rotacao` (graus), troque
  `ENVIAR_ESCALA_API` e `ENVIAR_ROTACAO_API` para `true` em `src/config.ts`.

---

## 8. Problemas comuns

| Sintoma | O que fazer |
| --- | --- |
| "Sem conexão com o servidor" / Network Error | Confira `EXPO_PUBLIC_API_URL` e se a API está no ar. No celular, use o IP do computador (não `localhost`) e a mesma rede Wi-Fi. No navegador, veja o `CORS_ORIGINS` do backend. Reinicie com `npm start -- -c`. |
| "E-mail ou senha incorretos" | Confira o e-mail (não o nome) e a senha. O primeiro acesso usa `SUPER_ADMIN_EMAIL` e `SUPER_ADMIN_SENHA` do backend. |
| Cai na tela "Defina sua senha" | A senha é provisória. Defina uma nova (mínimo de 8 caracteres) para liberar o app. |
| Volta para o login sozinho | O token venceu (`JWT_EXPIRATION_TIME`). Entre de novo. |
| "Seu perfil não tem permissão…" | Você entrou com um `usuario` (ou `admin`, no caso de gerenciar contas). Entre com o perfil adequado. |
| Não aparece "Usuários" em Cadastros | Só o super admin vê essa opção. |
| Não consigo escolher a raça no cadastro do cavalo | A raça vem da lista cadastrada: cadastre em **Cadastros → Raças**. |
| Usuário comum ainda vê botões de editar | O app esconde as ações pelo perfil (token ou consulta à API). Se o backend não aplicar os perfis, o app não tem como saber; confira os perfis no backend. |
| Características novas não aparecem | Confira se as imagens estão em `assets/simbolos` e rode `npm run simbolos`. |
| Foto não aparece | O app troca `localhost` pelo endereço do `.env`; confira se a API serve `/uploads` nesse endereço. |
| Erro após atualizar o projeto | Rode `npm install` e `npm start -- -c`. |

# Tuna - Afine seu negócio

Aplicativo móvel desenvolvido para o Projeto Integrador VI-B (Turma MA - TAS8130 ), envolvendo os conhecimentos das disciplinas Ciência dos Dados e Programação para Dispositivos Móveis II

---

## Sumário

1. [Nome do projeto](#1-nome-do-projeto)
2. [Problema que resolve](#2-problema-que-resolve)
3. [Público-alvo](#3-público-alvo)
4. [Características do aplicativo](#4-características-do-aplicativo)
5. [Modelo ER do banco de dados local](#5-modelo-er-do-banco-de-dados-local)
6. [Wireframe das telas](#6-wireframe-das-telas)
7. [Geração do arquivo APK](#7-geração-do-arquivo-apk)
8. [Tecnologias, bibliotecas e linguagens](#8-tecnologias-bibliotecas-e-linguagens)
9. [Banco de dados local](#9-banco-de-dados-local)
10. [Arquivo APK e Vídeo](#10-arquivo-apk-e-vídeo)
11. [Histórico de versões](#11-histórico-de-versões)

---

## 1. Nome do projeto

**Tuna**

**Slogan:** *"Afine seu negócio."*

O nome vem de *tuning* (afinar). Assim como um músico afina o instrumento para soar no tom certo, o Tuna "afina" a presença digital e a gestão estratégica para que a empresa tome decisões mais precisas em seus negócios.

---

## 2. Problema que resolve

- Modelagem de estoque:

O estoque de instrumentos é caro, tem alto valor agregado e baixo giro. Errar na variedade dos produtos pode quebrar o caixa da loja. A coleta e análise de dados das grandes marcas do setor e redes sociais, identifica tendências de consumo, podendo resolver esse desafio e por consequência aumentar as vendas.

- Precificação de produtos:

Muitos clientes utilizam as lojas físicas apenas para testar os instrumentos e, posteriormente, finalizam a compra em grandes e-commerces que oferecem preços menores. O rastreamento dos preços de grandes e-commerces junto ao alerta ao lojista, auxiliarão quando o preço dele ficou fora da margem competitiva.

- Segmentação de clientes:

Existe uma dificuldade de saber em qual nível musical os clientes estão. Com base no histórico de compras de cada um, o Tuna traz um modelo que os classifica nos níveis “Iniciante”, “Intermediário” e “Profissional”, facilitando a correta recomendação dos produtos que poderão comprar no futuro.

---

## 3. Público-alvo

- **Lojistas e gestores de lojas de instrumentos musicais**


---

## 4. Características do aplicativo

### 4.1 Requisitos funcionais

| Código | Módulo | Descrição |
|---|---|---|
| RF01 | Meu estoque | O sistema deve obter automaticamente, quando houver internet, a lista de todos os produtos da loja e gravá-la no banco local, mantendo-a atualizada, também possibilitando a importação manual de dados |
| RF02 | Meu estoque | O sistema deve obter dados de tendências do mercado quando houver internet e gravá-los no banco local |
| RF03 | Meu estoque | O sistema deve exibir os resultados das análises dos cruzamentos de dados (loja x mercado), recomendando a inclusão de novos produtos, reposição e estratégia para conseguir vender produtos “encalhados” |
| RF04 | Meu preço | O sistema deve obter os preços praticados por grandes e-commerces quando houver internet e gravá-los no banco local |
| RF05 | Meu preço | O sistema deve comparar o preço de cada produto da loja com o preço dos e-commerces e alertar o lojista quando o produto estiver fora da margem competitiva |
| RF06 | Meu cliente | O sistema deve obter automaticamente, quando houver internet, a lista de clientes e o histórico de compras da loja e gravá-los no banco local, mantendo-os atualizados, também possibilitando a importação manual de dados |
| RF07 | Meu cliente | O sistema deve classificar os clientes em “Iniciante”, “Intermediário” e “Profissional” com base no histórico de compras e recomendar produtos adequados a cada nível |
| RF08 | Sobre | O sistema deve exibir uma tela com o nome completo de todos os integrantes do grupo |

### 4.2 Requisitos não funcionais

| Código | Categoria | Descrição |
|---|---|---|
| RNF01 | Disponibilidade offline | O aplicativo deve manter todas as funcionalidades de consulta, análise e recomendação disponíveis sem internet, usando os dados já gravados no banco SQLite local |
| RNF02 | Rastreabilidade | Os dados obtidos pela sincronização devem ser gravados com data e fonte, e a data da última atualização deve ser exibida na tela |
| RNF03 | Confiabilidade | Uma falha na sincronização não deve apagar nem corromper os dados já salvos no banco local |
| RNF04 | Usabilidade | A interface deve ser simples e objetiva, permitindo ao lojista consultar indicadores e recomendações com poucos toques |
| RNF05 | Portabilidade | O aplicativo deve ser desenvolvido em Ionic/Angular e empacotado para Android com Capacitor |

### 4.3 Situação da implementação (versão 1.1)

| Requisito | Como está implementado |
|---|---|
| RF01 | O botão **Importar / Sincronizar** (tela Meu estoque) lê o arquivo de exportação do sistema da loja (`src/assets/dados/importacao-estoque.json`) e grava os produtos no SQLite: produtos com código já cadastrado são atualizados e os novos são incluídos. Os produtos também podem ser cadastrados, editados e excluídos manualmente |
| RF02, RF04 | Tendências e preços de e-commerces ficam gravados nas tabelas `tendencia` e `preco_concorrente`. Os preços dos concorrentes podem ser cadastrados, editados e excluídos na tela de cadastro; a primeira execução grava dados de exemplo |
| RF03 | A tela Meu estoque classifica os produtos em **em alta**, **encalhados** e **para repor** e lista oportunidades de compra |
| RF05 | A tela Meu preço compara o preço da loja com o menor preço recente dos concorrentes e alerta quando a diferença passa da margem de 10% |
| RF06, RF07 | Clientes podem ser cadastrados, editados e excluídos; a tela Meu cliente mostra os níveis, os clientes ativos e a sugestão de produto |
| RF08 | A tela Sobre mostra os integrantes do grupo |
| RNF01 | Todos os dados ficam no SQLite do aparelho; o app funciona sem internet |
| RNF02 | Cada importação é registrada na tabela `sync_log`, e a data da última atualização aparece na Home |
| RNF03 | A importação e as exclusões em cascata são feitas em **transação**: se algo falhar, nada é gravado pela metade |

---

## 5. Modelo ER do banco de dados local

<img width="1116" height="1048" alt="Untitled" src="https://github.com/user-attachments/assets/7eacb1c3-04f2-42c7-904f-d12fa6f9eab2" />

O banco de dados local (SQLite) possui as seguintes entidades principais:
* **produto:** Armazena o catálogo de itens da loja para funcionamento offline.
* **tendencia:** Guarda dados de mercado (categorias e marcas) para análises e recomendações.
* **preco_concorrente:** Registra os preços de e-commerces para comparar com os produtos da loja.
* **cliente:** Cadastro dos clientes com sua respectiva classificação de nível.
* **venda / item_venda:** Histórico de compras para rastreabilidade.
* **sync_log:** Registro de auditoria das importações e da carga inicial de dados.

São **7 tabelas**, todas com pelo menos 4 colunas, e **4 relacionamentos** por chave estrangeira (listados no final do código DBML abaixo).

**Código fonte do diagrama (DBML):**

```sql
Table produto {
  id integer [pk, increment]
  codigo text [not null, unique]
  nome text [not null]
  categoria text [not null]
  marca text
  preco real [not null]
  quantidade integer [not null, default: 0]
  data_atualizacao text [not null]
}

Table tendencia {
  id integer [pk, increment]
  categoria text [not null]
  marca text
  indice_popularidade real [not null]
  fonte text [not null]
  data_coleta text [not null]
}

Table preco_concorrente {
  id integer [pk, increment]
  produto_id integer [not null]
  concorrente text [not null]
  preco real [not null]
  fonte text [not null]
  data_coleta text [not null]
}

Table cliente {
  id integer [pk, increment]
  nome text [not null]
  telefone text [unique]
  email text
  nivel text [note: 'Iniciante, Intermediário ou Profissional']
  data_atualizacao text [not null]
}

Table venda {
  id integer [pk, increment]
  cliente_id integer [not null]
  data_venda text [not null]
  total real [not null]
}

Table item_venda {
  id integer [pk, increment]
  venda_id integer [not null]
  produto_id integer [not null]
  quantidade integer [not null]
  preco_unitario real [not null]
}

Table sync_log {
  id integer [pk, increment]
  tipo text [not null]
  data_sync text [not null]
  status text [not null]
  registros integer [not null, default: 0]
}

Ref: preco_concorrente.produto_id > produto.id
Ref: venda.cliente_id > cliente.id
Ref: item_venda.venda_id > venda.id
Ref: item_venda.produto_id > produto.id
```

---

## 6. Wireframe das telas

  ### 6.1 Tela principal (splash)

**Objetivo:** apresentar a marca enquanto o banco de dados local é aberto.

**Elementos principais:**
- Selo "Offline-first", logo, nome e slogan do Tuna;
- Botão "Abrir", que leva à tela Home;
- Mensagem informando que os dados ficam disponíveis mesmo sem internet.

**Requisitos atendidos:** RNF01.

**Dados utilizados:** na primeira execução, o app cria as tabelas e grava os dados de exemplo (registro `CARGA_INICIAL` na `sync_log`).

<p align="center">
<img width="278" height="490" alt="PRINCIPAL" src="https://github.com/user-attachments/assets/be23db72-b245-470b-9ccd-087728a97cdc" />
</p>

---

### 6.2 Home

**Objetivo:** dar ao lojista uma visão geral dos três módulos do app.

**Elementos principais:**
- Saudação e data da última atualização dos dados;
- Sino de alertas com contador, que lista os produtos encalhados, para repor e com preço fora da margem;
- Um card-resumo por módulo (Meu estoque, Meu preço e Meu cliente), com acesso à tela correspondente;
- Barra de navegação inferior (Início, Meu estoque, Meu preço, Meu cliente e Sobre).

**Requisitos atendidos:** RF03, RF05, RF07 (resumos) e RNF02 (data da atualização).

**Dados utilizados:** consultas de resumo em `produto`, `preco_concorrente`, `cliente` e `sync_log`.

<p align="center">
<img width="288" height="476" alt="HOME" src="https://github.com/user-attachments/assets/01e8f1af-fe1a-41ec-a599-0642531f8ef4" />
</p>

---

### 6.3 Meu estoque

**Objetivo:** mostrar o cruzamento entre os produtos da loja e as tendências do mercado.

**Elementos principais:**
- Indicadores de produtos em alta, encalhados e para repor;
- Gráfico de rosca com os produtos por situação;
- Lista de recomendações (reposição e estratégia para produtos encalhados);
- Lista de oportunidades (produtos em alta que a loja ainda não possui);
- Botão **Importar / Sincronizar**, que importa o arquivo de estoque da loja;
- Botão **Gerenciar produtos**, que abre o cadastro de produtos (seção 6.8).

**Requisitos atendidos:** RF01, RF03, RNF01, RNF02 e RNF03.

**Dados utilizados:** `produto`, `item_venda`, `venda` e `tendencia`.

<p align="center">
<img width="266" height="478" alt="ESTOQUE" src="https://github.com/user-attachments/assets/432af597-d056-4719-a7df-75939aad079e" />
</p>

---

### 6.4 Meu preço

**Objetivo:** comparar os preços da loja com os praticados pelos grandes e-commerces.

**Elementos principais:**
- Indicadores de produtos fora e dentro da margem e diferença média;
- Gráfico de barras com a diferença percentual por produto e a linha da margem competitiva;
- Alertas de preço com o valor da loja, o valor do mercado, o e-commerce de origem e a evolução da diferença;
- Botão **Preços de concorrentes**, que abre o cadastro de preços dos concorrentes (seção 6.8).

**Requisitos atendidos:** RF04, RF05, RNF01 e RNF02.

**Dados utilizados:** `produto` e `preco_concorrente`.

<p align="center">
<img width="262" height="482" alt="PREÇO" src="https://github.com/user-attachments/assets/7d29a589-65b2-47e6-9a00-1b23aec11708" />
</p>

---

### 6.5 Meu cliente

**Objetivo:** apresentar a classificação dos clientes e recomendar produtos adequados a cada nível.

**Elementos principais:**
- Indicadores de clientes por nível (Iniciante, Intermediário e Profissional);
- Gráfico combinado com o total de clientes e os clientes ativos por nível;
- Lista de clientes com nível, data da última compra e sugestão de produto;
- Botão **Gerenciar clientes**, que abre o cadastro de clientes (seção 6.8).

**Requisitos atendidos:** RF06, RF07 e RNF01.

**Dados utilizados:** `cliente`, `venda`, `item_venda` e `produto`.


<p align="center">
<img width="272" height="479" alt="CLIENTE" src="https://github.com/user-attachments/assets/78dcf4c1-a1b4-4a59-bd43-ca892602a178" />
</p>

---

### 6.6 Sobre

**Objetivo:** identificar o aplicativo e os integrantes do grupo.

**Elementos principais:**
- Lista numerada com o nome completo de todos os integrantes;
- Quantidade de registros em cada tabela do banco local;
- Botão **Restaurar dados de exemplo**, que apaga as alterações e grava novamente a carga inicial;
- Logo, nome e slogan do Tuna.

**Requisitos atendidos:** RF08.

<p align="center">
<img width="269" height="492" alt="SOBRE" src="https://github.com/user-attachments/assets/83eb7e9b-f64f-4446-a51b-af4ffb255457" />
</p>

---

### 6.7 Diagrama de navegação (visão geral)

**Objetivo:** apresentar em uma única imagem todas as telas do Tuna e como o usuário navega entre elas.

**Como ler o diagrama:**
- Cada retângulo é uma tela do aplicativo, e as setas tracejadas indicam o caminho de navegação;
- A linha de cima reúne a **Tela principal**, a **Home** e a tela **Sobre**; a linha de baixo reúne as telas dos três módulos de análise: **Meu estoque**, **Meu preço** e **Meu cliente**.

**Fluxo de navegação:**
1. Ao abrir o aplicativo, o usuário vê a **Tela principal** (splash) e toca em "Abrir" para chegar à **Home**;
2. Da **Home**, ele acessa os módulos **Meu estoque**, **Meu preço** e **Meu cliente**, pelos cards-resumo ou pela barra de navegação inferior;
3. A tela **Sobre**, com a identificação do grupo, também é acessada pela barra de navegação inferior.

**Navegação entre telas:**
- Todas as telas, exceto a principal, compartilham a mesma **barra de navegação inferior** (Início, Meu estoque, Meu preço, Meu cliente e Sobre), que permite ir de qualquer tela para outra diretamente;
- O item da tela atual aparece destacado na barra; as telas de cadastro (seção 6.8) têm botão de voltar para a tela do módulo;
- Para simplificar o diagrama, as setas mostram apenas o fluxo principal a partir da Home, e a navegação direta pela barra não foi desenhada entre todas as telas.

**Requisitos atendidos:** RNF04 (interface simples e objetiva) e RF08 (acesso à tela Sobre).

<p align="center">
<img width="421" height="496" alt="WIREFRAMES - DIAGRAMA" src="https://github.com/user-attachments/assets/d56f60f2-5ffd-4946-9485-c3a0f9477bec" />
</p>

---

### 6.8 Telas de cadastro (CRUD)

**Objetivo:** permitir que o lojista mantenha os dados do banco local: incluir, consultar, editar e excluir registros.

São três telas, uma por módulo, todas com o mesmo funcionamento:

| Tela | Acesso | Tabela | Campos do formulário |
|---|---|---|---|
| **Produtos** | Meu estoque → Gerenciar produtos | `produto` | código, nome, categoria, marca, preço e quantidade |
| **Preços dos concorrentes** | Meu preço → Preços de concorrentes | `preco_concorrente` | produto, concorrente, preço, fonte e data da coleta |
| **Clientes** | Meu cliente → Gerenciar clientes | `cliente` | nome, telefone, e-mail e nível |

**Elementos principais:**
- Campo de busca para consultar os registros;
- Lista de registros, cada um com os botões **editar** e **excluir**;
- Botão **+** para incluir um novo registro;
- Formulário com validação dos campos obrigatórios, de valores numéricos e de códigos/telefones repetidos;
- Confirmação antes de excluir. Quando o registro tem dependências (por exemplo, um produto com vendas ou preços de concorrentes), o app avisa quantos registros relacionados também serão excluídos, e a exclusão é feita em uma única transação.

Qualquer alteração aparece na hora nas telas de análise (Home, Meu estoque, Meu preço e Meu cliente), porque elas são recalculadas a partir das tabelas.

**Requisitos atendidos:** RF01, RF04, RF06, RNF01 e RNF03.

**Dados utilizados:** `produto`, `preco_concorrente`, `cliente` e, nas exclusões, `venda` e `item_venda`.

---

## 7. Geração do arquivo APK

O Tuna foi desenvolvido com Ionic, Angular e TypeScript, e o Capacitor integra a aplicação ao Android nativo. O APK é gerado pelo Gradle, pela linha de comando ou pelo Android Studio.

---

### 7.1. Ferramentas necessárias

| Ferramenta | Versão usada | Observação |
|---|---|---|
| **Node.js e npm** | Node 22.22, 24.15 ou 26+ | Executa os comandos do projeto e instala as dependências |
| **Android Studio** | versão atual | Instala o Android SDK e o emulador |
| **Android SDK** | API 36 (mínimo API 24) | Instalado pelo SDK Manager do Android Studio |
| **JDK** | **21** | Obrigatório para o Gradle 8.14 do projeto. O JDK que vem com as versões mais novas do Android Studio (JBR 25) **não funciona** e gera o erro `Unsupported class file major version 69` |

> **Configurando o JDK 21 no Android Studio:** *Settings → Build, Execution, Deployment → Build Tools → Gradle → Gradle JDK*, e selecione o JDK 21 (por exemplo, o Eclipse Temurin 21).

---

### 7.2. Etapas para geração do APK

**1. Obter o código e instalar as dependências**

```bash
git clone https://github.com/MMParaiba-collab/Tuna.git
cd Tuna
npm install
```

**2. Compilar a aplicação web**

```bash
npm run build
```

Os arquivos compilados ficam na pasta `www/`.

**3. Copiar a aplicação para o projeto Android**

```bash
npx cap sync android
```

Esse comando copia o conteúdo de `www/` e configura os plugins nativos (entre eles o SQLite) no projeto Android.

**4. Gerar o APK**

Pela linha de comando (com a variável `JAVA_HOME` apontando para o JDK 21):

```bash
cd android
./gradlew assembleDebug        # no Windows: gradlew.bat assembleDebug
```

Ou pelo Android Studio: `npx cap open android` e, depois da sincronização do Gradle, *Build → Build Bundle(s) / APK(s) → Build APK(s)*.

**5. Localizar e instalar o APK**

O arquivo gerado fica em:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

Para instalar no emulador ou em um celular conectado por USB:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

> Se o celular tiver a versão 1.0.0 instalada (que aparecia como "temp-app"), desinstale-a antes: as duas versões foram assinadas em computadores diferentes e o Android não permite atualizar uma pela outra.

---

### 7.3. Referências

- [Ionic Framework – Desenvolvimento de aplicativos para Android](https://ionicframework.com/docs/developing/android)
- [Capacitor – Configuração do ambiente de desenvolvimento](https://capacitorjs.com/docs/getting-started/environment-setup)
- [Android Developers – Criar o app pela linha de comando](https://developer.android.com/build/building-cmdline)
- [Android Developers – Assinatura de aplicativos Android](https://developer.android.com/studio/publish/app-signing)

---

## 8. Tecnologias, bibliotecas e linguagens

---

### 8.1. Linguagens de programação

| Linguagem | Uso no Tuna | Link |
|---|---|---|
| **TypeScript** | Linguagem principal do aplicativo (telas, serviços, importação e regras de análise) | [typescriptlang.org](https://www.typescriptlang.org) |
| **HTML5** | Estrutura das telas | [developer.mozilla.org](https://developer.mozilla.org/pt-BR/docs/Web/HTML) |
| **SCSS / CSS3** | Estilização das telas e desenho dos gráficos | [sass-lang.com](https://sass-lang.com) |
| **SQL (SQLite)** | Criação das tabelas, consultas, inclusões, alterações e exclusões no banco local | [sqlite.org/lang](https://www.sqlite.org/lang.html) |

---

### 8.2. Frameworks

| Framework | Uso no Tuna | Link |
|---|---|---|
| **Ionic Framework 9** | Componentes de interface mobile (cards, listas, formulários, alertas e barra de navegação inferior) | [ionicframework.com](https://ionicframework.com) |
| **Angular 22** | Estrutura da aplicação (páginas, rotas e serviços). As telas usam *signals* para se atualizar sempre que os dados do banco mudam | [angular.dev](https://angular.dev) |
| **Capacitor 8** | Integração com o Android nativo e geração do projeto para o APK | [capacitorjs.com](https://capacitorjs.com) |

---

### 8.3. Banco de dados local

| Tecnologia | Uso no Tuna | Link |
|---|---|---|
| **SQLite** | Banco de dados no próprio celular, que mantém o app funcionando sem internet | [sqlite.org](https://www.sqlite.org) |
| **@capacitor-community/sqlite** | Plugin que conecta o aplicativo ao banco SQLite | [github.com/capacitor-community/sqlite](https://github.com/capacitor-community/sqlite) |

---

### 8.4. Bibliotecas e recursos

| Biblioteca / recurso | Uso no Tuna | Link |
|---|---|---|
| **Fetch API** | Leitura do arquivo de importação do estoque (botão Importar / Sincronizar) | [developer.mozilla.org](https://developer.mozilla.org/pt-BR/docs/Web/API/Fetch_API) |
| **Ionicons** | Ícones das telas | [ionic.io/ionicons](https://ionic.io/ionicons) |
| **SVG e CSS** | Gráficos das telas Meu estoque, Meu preço e Meu cliente (rosca, barras e linha), desenhados sem biblioteca externa | [developer.mozilla.org](https://developer.mozilla.org/pt-BR/docs/Web/SVG) |

---

### 8.5. Ferramentas de desenvolvimento

| Ferramenta | Uso no Tuna | Link |
|---|---|---|
| **Node.js e npm** | Execução do projeto e gerenciamento das dependências | [nodejs.org](https://nodejs.org) |
| **Angular CLI** | Execução e compilação do projeto | [angular.dev/tools/cli](https://angular.dev/tools/cli) |
| **Android Studio e Android SDK** | Emulador e geração do arquivo APK | [developer.android.com/studio](https://developer.android.com/studio) |
| **JDK 21** | Compilação do projeto Android pelo Gradle | [adoptium.net](https://adoptium.net) |
| **Visual Studio Code** | Editor de código | [code.visualstudio.com](https://code.visualstudio.com) |
| **dbdiagram.io (DBML)** | Modelagem do diagrama ER do banco de dados | [dbdiagram.io](https://dbdiagram.io) |
| **Git e GitHub** | Controle de versão e repositório do projeto | [github.com](https://github.com) |

---

### 8.6. Instalação das dependências

Todas as dependências estão no `package.json`. Basta executar, na pasta do projeto:

```bash
npm install
```

---

## 9. Banco de dados local

O Tuna guarda todos os dados no SQLite, diretamente no aparelho, e por isso funciona sem internet. A conexão é feita pelo plugin `@capacitor-community/sqlite`, e todo o acesso ao banco fica concentrado no serviço `src/app/services/database.service.ts`.

### 9.1. Organização das tabelas

| Tabela | Conteúdo | Colunas |
|---|---|---|
| **produto** | Produtos da loja: código, nome, categoria, marca, preço e quantidade em estoque | 8 |
| **tendencia** | Tendências de mercado: categoria, marca, índice de popularidade, fonte e data da coleta | 6 |
| **preco_concorrente** | Preços encontrados nos e-commerces, ligados ao produto correspondente | 6 |
| **cliente** | Clientes: nome, telefone, e-mail e nível | 6 |
| **venda** | Vendas realizadas, com o cliente, a data e o valor total | 4 |
| **item_venda** | Produtos, quantidades e preços de cada venda | 5 |
| **sync_log** | Histórico das importações: tipo, data, situação e quantidade de registros | 5 |

**Relacionamentos:** `preco_concorrente → produto`, `venda → cliente`, `item_venda → venda` e `item_venda → produto`.

### 9.2. Primeira execução

Na primeira vez em que o app é aberto, o serviço cria as tabelas e grava um conjunto de **dados de exemplo** (8 produtos, 6 clientes, 10 vendas, 11 preços de concorrentes e 8 tendências) em uma única transação, registrando `CARGA_INICIAL` na `sync_log`. Esses dados podem ser editados e excluídos normalmente e, se necessário, restaurados pela tela Sobre.

### 9.3. Importação (Importar / Sincronizar)

O botão **Importar / Sincronizar** lê o arquivo `src/assets/dados/importacao-estoque.json`, que representa a exportação do sistema de gestão da loja. Para cada produto do arquivo:

- se o **código já existe** no banco, o produto é **atualizado** (preço, quantidade etc.);
- se o código é **novo**, o produto é **incluído**.

Toda a importação acontece em uma **transação**: se ocorrer qualquer erro, nada é gravado e os dados anteriores são preservados (RNF03). Ao final, o app grava uma linha `IMPORTACAO_ESTOQUE` na `sync_log` e mostra quantos produtos foram incluídos e atualizados. A data da última atualização aparece na Home (RNF02).

### 9.4. Cadastro, edição e exclusão

As telas de cadastro (seção 6.8) executam `INSERT`, `UPDATE` e `DELETE` nas tabelas `produto`, `preco_concorrente` e `cliente`. Ao excluir um produto ou um cliente, os registros que dependem dele (preços, vendas e itens de venda) são excluídos juntos, na mesma transação, para não deixar registros órfãos.

### 9.5. Utilização dos dados no aplicativo

Depois de cada alteração, o serviço lê novamente as tabelas e recalcula as análises, que são exibidas imediatamente:

- **Meu estoque:** cruza `produto`, `venda`, `item_venda` e `tendencia`. Um produto está **encalhado** quando tem estoque e não vende há 60 dias ou mais, **em alta** quando a tendência da sua categoria/marca tem índice 70 ou mais e **para repor** quando tem 2 unidades ou menos.
- **Meu preço:** compara o preço de cada produto com o menor preço mais recente encontrado em `preco_concorrente` e alerta quando a diferença passa de 10%.
- **Meu cliente:** usa `cliente`, `venda` e `item_venda` para mostrar os níveis, os clientes ativos e a sugestão de produto para cada nível.

---

## 10. Arquivo APK e Vídeo

[![Baixar APK](https://img.shields.io/badge/Download-APK%20v1.1.0-blue?style=for-the-badge&logo=android)](https://github.com/MMParaiba-collab/Tuna/releases/tag/v1.1.0)

**Vídeo de demonstração (v1.1):** LINK_DO_VIDEO_NOVO

---

## 11. Histórico de versões

| Versão | Mudanças |
|---|---|
| **1.0.0** | Primeira entrega: telas, banco SQLite e análises |
| **1.1.0** | Ajustes após a avaliação: telas que não exibiam os dados no Android corrigidas; telas de cadastro (incluir, consultar, editar e excluir) para produtos, preços de concorrentes e clientes; botão Importar / Sincronizar funcionando com transação e registro na `sync_log`; sino de alertas; opção de restaurar os dados de exemplo; app renomeado para "Tuna"; projeto Android configurado para compilar em qualquer computador (JDK 21) |

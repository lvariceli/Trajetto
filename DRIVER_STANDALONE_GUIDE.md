# Trajetto Driver — arquitetura, backend e operação

O Trajetto Driver é o app do entregador autônomo: rotas do dia, otimização
pré-saída, baixa de entrega com comprovante digital, controle da diária e
apuração do custo do veículo. O repositório também guarda a visão Empresa, mas
ela é secundária — o app abre na visão do motorista por padrão e o bundle da
gestão só é baixado se alguém trocar de modo.

---

## 1. Subir o projeto

```bash
npm install
npm run dev          # API em :8787 + Vite em :3000, juntos
```

Abra `http://localhost:3000`. O Vite faz proxy de `/api` e `/uploads` para a
API, então o app e o backend compartilham origem — sem CORS e com o service
worker válido.

Scripts disponíveis:

| Script | O que faz |
|---|---|
| `npm run dev` | sobe API e front juntos (`scripts/dev.mjs`) |
| `npm run dev:api` | só a API, com recarga automática |
| `npm run dev:web` | só o Vite |
| `npm run build` | build de produção em `dist/` |
| `npm start` | serve API **e** o `dist/` no mesmo processo (produção) |
| `npm run lint` | `tsc --noEmit` sobre app e servidor |

Em produção basta `npm run build && npm start`: o Express serve o app estático,
faz fallback de SPA e responde a API na mesma porta (`PORT`, padrão 8787).

### Variáveis de ambiente

| Variável | Padrão | Uso |
|---|---|---|
| `PORT` | `8787` | porta da API/app |
| `TRAJETTO_DATA_DIR` | `server/data/storage` | onde ficam o banco e as mídias |
| `TRAJETTO_API_URL` | `http://localhost:8787` | alvo do proxy do Vite em dev |
| `VITE_API_URL` | `/api/v1` | base da API usada pelo app |

---

## 2. Backend

Express + TypeScript, executado por `tsx` (sem passo de compilação).

```
server/
├── index.ts              entrypoint: middlewares, rotas, estáticos, SPA fallback
├── config.ts             portas, diretórios, limites
├── lib/
│   ├── store.ts          store JSON com escrita atômica e fila de transações
│   ├── db.ts             esquema do workspace do motorista + semente inicial
│   ├── http.ts           envelope de erro, asyncHandler e validação de payload
│   ├── uploads.ts        grava data URL (foto/assinatura) como arquivo servível
│   ├── ids.ts            ids curtos, datas locais e hash de autenticidade
│   └── context.ts        resolve o dono do dado (pronto para multi-tenant)
└── routes/
    ├── profile.ts        perfil, veículo, PIX e transportadoras parceiras
    ├── routes.ts         rotas, paradas, otimização, execução e POD
    ├── finance.ts        despesas, recebimentos, resumo e espelho de fechamento
    ├── vehicle.ts        manutenções, alertas preventivos e custo por km
    └── analytics.ts      séries dos gráficos e arquivo de rotas
```

### Persistência

Um único arquivo JSON (`server/data/storage/trajetto-driver.json`), gravado de
forma atômica (escreve `.tmp` e renomeia) e com as transações serializadas em
fila, de modo que duas requisições simultâneas nunca se sobrescrevam. É a
escolha certa para um protótipo: zero dependências nativas, roda igual em
Windows, Linux e Cloud Run, e o dado é inspecionável a olho nu.

A interface de acesso é estreita de propósito — `read()` e `mutate()` em
`lib/store.ts`. Trocar por SQLite ou Postgres significa reescrever esse arquivo,
e nada nas rotas.

As mídias de comprovante (foto da entrega, assinatura, cupom fiscal) vão para
`server/data/storage/uploads/` e são servidas em `/uploads/<arquivo>` com cache
longo — um comprovante é imutável.

### Semente

Na primeira requisição o workspace é criado a partir de
`src/constants/assets.ts`: seis rotas (uma em andamento, cinco no histórico),
despesas, recebimentos, transportadoras parceiras e o plano de manutenção. Datas
relativas do seed (`"Hoje"`, `"Ontem, 16:30"`) são normalizadas para ISO, que é
o que os filtros por período usam. `POST /api/v1/reset` devolve tudo ao estado
inicial.

---

## 3. API

Base: `/api/v1` (há um alias em `/api`). Erros seguem sempre
`{ "error": { "code", "message", "details" } }`.

### Carga e utilitários

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/health` | verificação de vida |
| `GET` | `/bootstrap` | **carga inicial completa do app em uma chamada** |
| `POST` | `/uploads` | grava uma data URL e devolve a URL servível |
| `POST` | `/reset` | restaura os dados de demonstração |

### Perfil e transportadoras

| Método | Rota |
|---|---|
| `GET` / `PUT` | `/profile` |
| `GET` / `POST` | `/carriers` |
| `PATCH` / `DELETE` | `/carriers/:carrierId` |

### Rotas e paradas

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/routes` | filtros `status`, `from`, `to`, `carrierId`, `q` |
| `POST` | `/routes` | cria a rota já com as paradas; calcula km e duração |
| `GET` / `PATCH` / `DELETE` | `/routes/:routeId` | |
| `PUT` | `/active-route` | define a rota em foco no app |
| `POST` | `/routes/:routeId/stops` | parada única ou lote (`{ stops: [...] }`) |
| `PATCH` / `DELETE` | `/routes/:routeId/stops/:stopId` | |
| `PUT` | `/routes/:routeId/stops/sequence` | reordenação manual |

### Otimização

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/routes/:routeId/optimize` | pré-visualiza sem alterar nada |
| `POST` | `/routes/:routeId/optimize` | aplica a sequência e grava a economia |

O algoritmo está em `src/domain/optimizer.ts`: vizinho mais próximo para a
sequência inicial, refino 2-opt para desfazer cruzamentos, e uma passada final
que respeita janelas de atendimento — chegar cedo na loja certa não adianta se
ela abre às 09:00. A geometria vem de `src/domain/geo.ts`, que converte
endereços em coordenadas de forma determinística (âncoras reais de bairros da
Grande São Paulo). **Trocar por Google/Mapbox significa substituir apenas
`geocodeAddress`.**

### Execução em campo

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/routes/:routeId/start` | marca a saída e puxa a primeira parada |
| `POST` | `/routes/:routeId/stops/:stopId/deliver` | baixa + emissão do POD |
| `POST` | `/routes/:routeId/stops/:stopId/fail` | insucesso, contato e reagendamento |
| `POST` | `/routes/:routeId/stops/:stopId/reopen` | desfaz uma baixa equivocada |
| `POST` | `/routes/:routeId/finish` | fecha a rota e lança o recebimento |
| `GET` | `/pod/:routeId/:stopId` | comprovante digital de uma entrega |

`deliver` recebe `receiverName`, `receiverDoc`, `receiverRelation`, `lat`/`lng`
e as mídias como data URL. O servidor grava foto e assinatura em disco, carimba
data, hora e GPS, e sela tudo num hash SHA-256 truncado: qualquer alteração
posterior invalida o código exibido no comprovante.

`finish` encerra as paradas que sobraram abertas como insucesso, congela o
resultado financeiro e cria automaticamente o recebimento correspondente em
`/incomes` — é o passo que transforma o dia rodado em dinheiro a conferir.

### Financeiro

| Método | Rota | Descrição |
|---|---|---|
| `GET` / `POST` | `/expenses` | filtros `from`, `to`, `category`, `routeId` |
| `PATCH` / `DELETE` | `/expenses/:expenseId` | |
| `GET` / `POST` | `/incomes` | |
| `PATCH` / `DELETE` | `/incomes/:incomeId` | |
| `GET` | `/finance/summary` | `period=dia\|semana\|mes` ou `from`/`to` |
| `GET` | `/finance/closing/:routeId` | espelho de fechamento pronto para o WhatsApp |

O espelho de fechamento devolve o texto formatado com a chave PIX do perfil —
é o artefato que o motorista envia ao operador da transportadora no fim da
jornada.

Um abastecimento lançado com odômetro avança o hodômetro do perfil, que por sua
vez alimenta os alertas de manutenção preventiva.

### Veículo e analytics

| Método | Rota |
|---|---|
| `GET` | `/vehicle/specs` |
| `GET` | `/vehicle/cost-summary` |
| `GET` / `POST` | `/maintenances` |
| `PATCH` / `DELETE` | `/maintenances/:maintenanceId` |
| `GET` | `/analytics/efficiency` |
| `GET` | `/archive` |

`cost-summary` soma as quatro parcelas que o entregador só percebe quando a
conta chega: manutenção rateada pelos km, combustível lançado, desgaste de pneu
por categoria e depreciação linear do valor de mercado.

---

## 4. Estado no app e modo offline

`src/state/DriverDataProvider.tsx` é a ponte entre as telas e a API:

1. **Carga** — uma chamada a `/bootstrap` na abertura. Em rede móvel, cada
   round-trip extra é um segundo de tela branca.
2. **Cache local** — o snapshot inteiro é gravado em `localStorage`, então o app
   abre com dado real mesmo sem servidor.
3. **Mutação otimista** — a tela responde na hora; a operação vai para uma fila.
4. **Fila persistente** — as operações são *dados* (`{ method, path, body }`),
   não funções, então sobrevivem a um recarregamento. Um entregador que baixou
   pacotes no subsolo de um galpão não perde as baixas ao reabrir o app.
5. **Drenagem** — ao voltar o sinal (evento `online` ou tentativa a cada 30 s) a
   fila é enviada em ordem e o estado é ressincronizado com o servidor.

Erros de rede mantêm a operação na fila; erros de validação ou conflito (4xx)
descartam a operação, porque reenviar não resolveria, e a mensagem aparece no
indicador de sincronização do topo (`DriverSyncBadge`).

### Reconciliação

As telas foram escritas antes do backend e conversam com o app substituindo
listas inteiras (`onUpdateDriverRoutes(novasRotas)`). Em vez de reescrever todas
elas, `src/state/reconcile.ts` compara o estado anterior com o novo e traduz a
diferença em operações granulares. Mudança de status vira uma intenção de
negócio, não um `PATCH` cru: uma parada que passa a `entregue` gera um `POST
/deliver`, que é o que faz o servidor emitir o comprovante.

Onde a semântica importa — baixa com POD, insucesso, otimização, fechamento — as
telas chamam as ações explícitas do provider, não o setter genérico.

---

## 5. Domínio compartilhado

`src/domain/` é código puro, sem dependências, importado tanto pelo app quanto
pelo servidor. Isso garante que o número exibido no gráfico seja o mesmo apurado
na API.

| Módulo | Responsabilidade |
|---|---|
| `calc.ts` | rentabilidade, cubagem, eficiência, fechamento e custo do veículo |
| `optimizer.ts` | VRP de veículo único com janelas de atendimento |
| `geo.ts` | geocodificação determinística, haversine e distância rodada |
| `vehicle.ts` | capacidades, consumo, desgaste e depreciação por categoria |

---

## 6. Mobile e PWA

- Alvos de toque de no mínimo 44px; a barra inferior usa 56px.
- Nenhuma tela do motorista rola horizontalmente a 390px — faixas de abas têm
  rolagem própria.
- `public/manifest.webmanifest` + `public/sw.js`: o shell e os comprovantes já
  vistos ficam em cache; a API nunca é servida do cache, porque o app já tem o
  próprio snapshot e precisa saber quando está falando com o servidor de verdade.
- O service worker só é registrado em produção.
- Ícones gerados por `node scripts/generate-icons.mjs` (PNG escrito à mão com
  `zlib`, sem biblioteca gráfica).
- O bundle inicial é de ~116 KB comprimidos: Recharts, a visão Empresa e as
  telas secundárias são carregadas sob demanda.

Para instalar no celular: abrir `/?mode=motorista&standalone=true` no Chrome ou
Safari e usar "Adicionar à tela inicial". Nesse modo o alternador Empresa/
Motorista some — o app fica exclusivamente do entregador.

---

## 7. Abas do app

Cada frente do trabalho tem o seu próprio ícone na barra inferior — o motorista
não precisa caçar o financeiro dentro da tela de rotas. São oito itens, então a
barra rola na horizontal e traz a aba ativa para a área visível.

| Aba | Tela | Conteúdo |
|---|---|---|
| Início | `DriverDashboardScreen` | progresso da jornada, próxima parada, dinheiro do dia, rotas abertas e o arquivo de rotas com busca e comprovantes |
| Rotas | `DriverRoutesScreen` | cadastro enxuto (nome, ponto de partida, destinos), escolha da rota do dia, romaneio e transportadoras |
| Trajeto | `DriverTrajectoryScreen` | sequência otimizada no topo, mapa com a parada atual e as próximas, métricas da rota |
| Entregas | `DriverExecutionScreen` | próxima entrega em destaque, sequência, baixa com foto e assinatura; progresso e valores ao final |
| Financeiro | `DriverFinanceScreen` | resumo, despesas, recebimentos e fechamento com PIX |
| Eficiência | `DriverEfficiencyScreen` | cubagem e economia de km (Recharts) e calculadora de rentabilidade |
| Veículo | `DriverVehicleCostScreen` | custo real por km, plano preventivo e histórico de manutenções |
| Perfil | `DriverProfileScreen` | dados pessoais, veículo, consumo e chave PIX |

### Ordem dentro das telas

A ordem dos blocos não é estética, é operacional:

- **Entregas** abre com a próxima parada logo abaixo do título — é o que o
  motorista olha parado no semáforo. Progresso e quadro de valores ficam no fim,
  porque são conferência, não ação.
- **Trajeto** abre com a sequência otimizada numerada. As pendentes vêm
  primeiro, na ordem em que devem ser feitas; as já entregues ficam em um bloco
  no final, na ordem em que foram baixadas, servindo de histórico do dia.
- **Início** resume a jornada e leva para as demais abas com um toque.

# Trajetto Driver - Standalone Sub-App & Guia de Integração Antigravity

Este repositório possui uma arquitetura modular preparada para rodar tanto **unificada** quanto **completamente segregada** em projetos distintos no **Antigravity**.

---

## 1. Acesso Direto (Sem Separar Repositórios)

Você pode acessar diretamente a visão de motorista usando os parâmetros de URL no navegador:

- **Modo Motorista Standalone (PWA Limpo p/ Celular)**:  
  `https://seu-app.run.app/?mode=motorista&standalone=true`  
  *Ideal para abrir no Chrome/Safari mobile e clicar em "Adicionar à Tela Inicial".*

- **Modo Motorista Padrão (com alternador de visão)**:  
  `https://seu-app.run.app/?mode=motorista`

- **Modo Gestão da Central / Empresa**:  
  `https://seu-app.run.app/?mode=empresa`

---

## 2. Estrutura Modular dos Arquivos

A aplicação foi organizada em subpastas dedicadas para não misturar nem perder a lógica:

```
src/
├── modules/
│   ├── driver/
│   │   └── DriverModule.tsx          <-- Ponto de entrada do App do Motorista
│   ├── empresa/
│   │   └── EmpresaModule.tsx         <-- Ponto de entrada da Gestão da Central
│   └── shared/                       <-- Tipagens e utilitários comuns
├── screens/
│   ├── DriverRoutesScreen.tsx        <-- Minhas Rotas, Arquivo e Rentabilidade
│   ├── DriverExecutionScreen.tsx     <-- Tela de Rua, Baixa de Entrega e POD
│   ├── DriverFinanceScreen.tsx       <-- Finanças, Despesas e Fechamento PIX
│   ├── DriverProfileScreen.tsx       <-- Perfil, Veículo e Transportadoras
│   ├── DashboardScreen.tsx           <-- Torre de Controle Empresa
│   ├── ImportScreen.tsx              <-- Importação de Pedidos Empresa
│   ├── OptimizeScreen.tsx            <-- Otimizador VRP Frota
│   ├── RoutesCockpitScreen.tsx       <-- Cockpit de Despacho Empresa
│   └── DriverOperationalCostScreen.tsx <-- Custos de Motoristas pela Central
└── components/
    ├── DriverEfficiencyUtilizationWidget.tsx <-- Gráficos Recharts (Cubagem & KM)
    ├── DriverDeliveryProofModal.tsx          <-- Comprovante Digital POD
    ├── DriverRoutesArchiveView.tsx           <-- Arquivo de Rotas e Busca POD
    ├── DriverPreDepartureOptimizer.tsx       <-- Otimizador Pré-Saída
    ├── DriverBatchImportModal.tsx            <-- Importação em Lote
    ├── RouteProfitabilityCalculator.tsx      <-- Rentabilidade da Rota
    └── DirectUrlShareModal.tsx               <-- Modal de Compartilhamento Direto
```

---

## 3. Como Criar um Novo Applet 100% Exclusivo do Motorista no Antigravity

Se desejar criar um novo app no Antigravity contendo **apenas** o código do motorista:

1. Inicie um novo Applet React/Vite no Antigravity.
2. Copie:
   - Os arquivos com prefixo `Driver*` de `src/screens/` e `src/components/`.
   - As tipagens de motorista de `src/types.ts` (`DriverDeliveryStop`, `DriverCustomRoute`, etc.).
   - Os dados iniciais em `src/constants/assets.ts` (`INITIAL_DRIVER_ROUTES`, `INITIAL_DRIVER_EXPENSES`, `INITIAL_DRIVER_INCOMES`).
3. Use o `DriverModule.tsx` como raiz do seu `App.tsx`.
4. Todas as dependências necessárias já são padrão:
   - `react`, `react-dom`, `lucide-react`, `recharts`, `motion`, `tailwindcss`.

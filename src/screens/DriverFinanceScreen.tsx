import React, { useEffect, useState } from 'react';
import { fetchClosing, type ClosingStatement } from '../api/driverApi';
import { copyToClipboard } from '../utils/media';
import { DriverExpense, DriverIncome, DriverCustomRoute, ActiveTab } from '../types';
import { LazyEfficiencyWidget as DriverEfficiencyUtilizationWidget } from '../components/LazyEfficiencyWidget';

interface DriverFinanceScreenProps {
  onNavigate: (tab: ActiveTab) => void;
  driverExpenses: DriverExpense[];
  onUpdateDriverExpenses: (expenses: DriverExpense[]) => void;
  driverIncomes: DriverIncome[];
  onUpdateDriverIncomes: (incomes: DriverIncome[]) => void;
  driverRoutes: DriverCustomRoute[];
  activeRouteId: string;
}

export const DriverFinanceScreen: React.FC<DriverFinanceScreenProps> = ({
  onNavigate,
  driverExpenses,
  onUpdateDriverExpenses,
  driverIncomes,
  onUpdateDriverIncomes,
  driverRoutes,
  activeRouteId,
}) => {
  const currentRoute = driverRoutes.find((r) => r.id === activeRouteId) || driverRoutes[0];
  const [activeTab, setActiveTab] = useState<'resumo' | 'despesas' | 'recebimentos' | 'fechamento' | 'eficiencia'>('resumo');
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [showAddIncomeModal, setShowAddIncomeModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // O espelho de fechamento é gerado pelo servidor: é o mesmo número que a
  // transportadora vai conferir, com a chave PIX vinda do perfil salvo.
  const [closing, setClosing] = useState<ClosingStatement | null>(null);

  // New expense form state
  const [expenseCategory, setExpenseCategory] = useState<'combustivel' | 'pedagio' | 'alimentacao' | 'manutencao' | 'outros'>('combustivel');
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseAmount, setExpenseAmount] = useState<number>(0);
  const [expenseFuelType, setExpenseFuelType] = useState<'gasolina' | 'etanol' | 'diesel' | 'gnv'>('diesel');
  const [expenseLiters, setExpenseLiters] = useState<number>(0);
  const [expenseFuelPrice, setExpenseFuelPrice] = useState<number>(6.10);
  const [expenseOdometer, setExpenseOdometer] = useState<number>(148350);
  const [expenseNotes, setExpenseNotes] = useState('');

  // New income form state
  const [incomeDesc, setIncomeDesc] = useState('');
  const [incomeCategory, setIncomeCategory] = useState<'entrega' | 'diaria' | 'bonus' | 'frete_particular'>('frete_particular');
  const [incomeAmount, setIncomeAmount] = useState<number>(0);
  const [incomeStatus, setIncomeStatus] = useState<'recebido' | 'a_receber'>('recebido');
  const [incomePaymentMethod, setIncomePaymentMethod] = useState<'pix' | 'dinheiro' | 'transferencia' | 'empresa'>('pix');
  const [incomePayer, setIncomePayer] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Calculations
  const totalGrossIncome = driverIncomes.reduce((acc, inc) => acc + inc.amount, 0);
  const receivedIncome = driverIncomes.filter((inc) => inc.status === 'recebido').reduce((acc, inc) => acc + inc.amount, 0);
  const pendingIncome = driverIncomes.filter((inc) => inc.status === 'a_receber').reduce((acc, inc) => acc + inc.amount, 0);

  const totalExpenses = driverExpenses.reduce((acc, exp) => acc + exp.amount, 0);
  const fuelExpenses = driverExpenses.filter((exp) => exp.category === 'combustivel').reduce((acc, exp) => acc + exp.amount, 0);
  const otherExpenses = totalExpenses - fuelExpenses;

  const netProfit = totalGrossIncome - totalExpenses;
  const netMarginPercent = totalGrossIncome > 0 ? Math.round((netProfit / totalGrossIncome) * 100) : 0;

  // Route profitability projection
  const routeFixedFee = currentRoute?.fixedFeePerDelivery ?? 15.0;
  const routeGross =
    (currentRoute?.dailyBaseEarnings || 0) +
    (currentRoute?.stops?.reduce(
      (acc, s) => acc + (s.expectedEarnings !== undefined ? s.expectedEarnings : routeFixedFee),
      0
    ) || 0);
  const routeKm = currentRoute?.totalDistanceKm || 0;
  const routeKmPerL = currentRoute?.vehicleKmPerLiter || 9.5;
  const routeFuelP = currentRoute?.fuelPricePerLiter || 6.12;
  const routeFuelCost = routeKmPerL > 0 ? (routeKm / routeKmPerL) * routeFuelP : 0;
  const routeTolls = currentRoute?.estimatedTolls || 0;
  const routeOtherCosts = currentRoute?.estimatedOtherCosts || 0;
  const routeTotalCosts = routeFuelCost + routeTolls + routeOtherCosts;
  const routeNetProfit = routeGross - routeTotalCosts;

  // Efficiency metrics
  const totalKm = currentRoute?.totalDistanceKm || 68;
  const costPerKm = totalKm > 0 ? (totalExpenses / totalKm) : 0;
  const deliveredCount = currentRoute?.stops.filter((s) => s.status === 'entregue').length || 1;
  const netPerDelivery = deliveredCount > 0 ? (netProfit / deliveredCount) : 0;

  // Handle Add Expense
  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (expenseAmount <= 0) {
      showToast('Informe um valor válido para a despesa.');
      return;
    }

    const now = new Date();
    const dateStr = `Hoje, ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const newExpense: DriverExpense = {
      id: `exp-${Date.now()}`,
      date: dateStr,
      category: expenseCategory,
      description: expenseDesc || (expenseCategory === 'combustivel' ? `Abastecimento ${expenseFuelType.toUpperCase()}` : expenseCategory),
      amount: Number(expenseAmount),
      fuelType: expenseCategory === 'combustivel' ? expenseFuelType : undefined,
      liters: expenseCategory === 'combustivel' ? Number(expenseLiters) : undefined,
      pricePerLiter: expenseCategory === 'combustivel' ? Number(expenseFuelPrice) : undefined,
      odometerKm: expenseCategory === 'combustivel' ? Number(expenseOdometer) : undefined,
      receiptNote: expenseNotes,
    };

    onUpdateDriverExpenses([newExpense, ...driverExpenses]);
    setShowAddExpenseModal(false);
    // Reset
    setExpenseAmount(0);
    setExpenseDesc('');
    setExpenseLiters(0);
    setExpenseNotes('');
    showToast(`Despesa de R$ ${newExpense.amount.toFixed(2)} registrada!`);
  };

  // Handle Add Income
  const handleAddIncome = (e: React.FormEvent) => {
    e.preventDefault();
    if (incomeAmount <= 0) {
      showToast('Informe um valor válido para o recebimento.');
      return;
    }

    const newIncome: DriverIncome = {
      id: `inc-${Date.now()}`,
      date: 'Hoje',
      description: incomeDesc || 'Recebimento Adicional',
      category: incomeCategory,
      amount: Number(incomeAmount),
      status: incomeStatus,
      paymentMethod: incomePaymentMethod,
      payerName: incomePayer || 'Cliente',
    };

    onUpdateDriverIncomes([newIncome, ...driverIncomes]);
    setShowAddIncomeModal(false);
    // Reset
    setIncomeAmount(0);
    setIncomeDesc('');
    setIncomePayer('');
    showToast(`Recebimento de R$ ${newIncome.amount.toFixed(2)} adicionado!`);
  };

  // Toggle income received status
  const handleToggleIncomeStatus = (id: string) => {
    const updated = driverIncomes.map((inc) => {
      if (inc.id === id) {
        const nextStatus = inc.status === 'recebido' ? 'a_receber' : 'recebido';
        return { ...inc, status: nextStatus };
      }
      return inc;
    });
    onUpdateDriverIncomes(updated);
    showToast('Status do recebimento atualizado.');
  };

  // Delete expense
  const handleDeleteExpense = (id: string) => {
    onUpdateDriverExpenses(driverExpenses.filter((e) => e.id !== id));
    showToast('Despesa removida.');
  };

  useEffect(() => {
    if (activeTab !== 'fechamento' || !currentRoute) return;
    let cancelled = false;
    fetchClosing(currentRoute.id)
      .then(({ closing: result }) => {
        if (!cancelled) setClosing(result);
      })
      .catch(() => {
        // Offline: cai no resumo local montado abaixo.
        if (!cancelled) setClosing(null);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, currentRoute]);

  // Copy closing report
  const handleCopyReport = async () => {
    const reportText = `📋 *FECHAMENTO DE ROTA DO MOTORISTA - TRAJETTO*
📅 Data: ${new Date().toLocaleDateString('pt-BR')}
🚚 Rota: ${currentRoute?.name || 'Jornada do Dia'}
📍 KM Rodado: ${totalKm} km

💰 *FATURAMENTO BRUTO: R$ ${totalGrossIncome.toFixed(2)}*
• Diárias e Repasses: R$ ${receivedIncome.toFixed(2)} recebidos | R$ ${pendingIncome.toFixed(2)} a receber

⛽ *CUSTOS OPERACIONAIS: R$ ${totalExpenses.toFixed(2)}*
• Combustível: R$ ${fuelExpenses.toFixed(2)}
• Pedágios / Outros: R$ ${otherExpenses.toFixed(2)}

✅ *LUCRO LÍQUIDO NO BOLSO: R$ ${netProfit.toFixed(2)}* (Margem: ${netMarginPercent}%)
📊 Custo por KM: R$ ${costPerKm.toFixed(2)}/km

🔑 Minha Chave PIX: ${driverIncomes[0]?.payerName ? 'Favor transferir conforme dados contratuais' : 'Cadastrada no app'}`;

    const ok = await copyToClipboard(closing?.text ?? reportText);
    showToast(
      ok
        ? 'Espelho de fechamento copiado — cole no WhatsApp do operador.'
        : 'Não foi possível copiar. Selecione o texto manualmente.'
    );
  };

  return (
    <div className="flex-1 pb-24 pt-3 px-gutter-mobile max-w-5xl mx-auto w-full flex flex-col gap-space-md animate-in fade-in duration-200">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-2.5 rounded-full shadow-2xl font-label-md text-label-md flex items-center gap-2 border border-outline-variant/30 animate-in fade-in slide-in-from-top-4">
          <span className="material-symbols-outlined text-secondary text-[20px]">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-surface-container-high via-surface-container-high to-secondary/10 border border-secondary/30 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-secondary text-on-secondary flex items-center justify-center font-bold text-xl shadow-lg shrink-0">
            <span className="material-symbols-outlined text-[26px]">account_balance_wallet</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-headline-lg text-headline-lg font-bold text-on-surface">Gestão Financeira</h1>
              <span className="px-2 py-0.5 rounded-full bg-secondary/20 text-secondary font-label-sm text-[11px] font-bold">
                Custos x Recebimentos
              </span>
            </div>
            <p className="text-body-sm text-on-surface-variant mt-0.5">
              Controle seu faturamento bruto, gastos de combustível e lucro líquido no bolso.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddExpenseModal(true)}
            className="px-3.5 py-2 rounded-xl bg-error/15 hover:bg-error/25 text-error font-label-md font-bold text-body-sm flex items-center gap-1.5 transition-colors border border-error/30 active:scale-95"
          >
            <span className="material-symbols-outlined text-[18px]">remove_circle</span>
            <span>Lançar Custo</span>
          </button>

          <button
            onClick={() => setShowAddIncomeModal(true)}
            className="px-3.5 py-2 rounded-xl bg-secondary text-on-secondary font-label-md font-bold text-body-sm flex items-center gap-1.5 shadow-md hover:brightness-105 active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>Novo Ganho</span>
          </button>
        </div>
      </div>

      {/* DRE Cards (Lucro Líquido Real da Jornada) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Faturamento Bruto */}
        <div className="p-4 rounded-2xl bg-surface-container-high border border-outline-variant/20 shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-label-sm font-semibold text-on-surface-variant flex items-center gap-1.5">
              <span className="material-symbols-outlined text-secondary text-[18px]">trending_up</span>
              Faturamento Bruto
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-secondary/15 text-secondary">
              Entregas + Diárias
            </span>
          </div>
          <div className="mt-2">
            <div className="font-headline-lg text-headline-lg font-bold text-on-surface">
              R$ {totalGrossIncome.toFixed(2)}
            </div>
            <div className="flex items-center gap-2 text-[12px] text-on-surface-variant mt-1">
              <span className="text-secondary font-semibold">R$ {receivedIncome.toFixed(2)} recebido</span>
              <span>•</span>
              <span className="text-primary-fixed font-semibold">R$ {pendingIncome.toFixed(2)} a receber</span>
            </div>
          </div>
        </div>

        {/* Custos Operacionais */}
        <div className="p-4 rounded-2xl bg-surface-container-high border border-outline-variant/20 shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-label-sm font-semibold text-on-surface-variant flex items-center gap-1.5">
              <span className="material-symbols-outlined text-error text-[18px]">local_gas_station</span>
              Custos Operacionais
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-error/15 text-error">
              Combustível &amp; Outros
            </span>
          </div>
          <div className="mt-2">
            <div className="font-headline-lg text-headline-lg font-bold text-error">
              - R$ {totalExpenses.toFixed(2)}
            </div>
            <div className="flex items-center gap-2 text-[12px] text-on-surface-variant mt-1">
              <span>Diesel/Gasolina: R$ {fuelExpenses.toFixed(2)}</span>
              <span>•</span>
              <span>Outros: R$ {otherExpenses.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Lucro Líquido no Bolso */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-secondary-container/40 via-surface-container-high to-surface-container-high border-2 border-secondary/40 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-label-sm font-bold text-secondary flex items-center gap-1.5">
              <span className="material-symbols-outlined text-secondary text-[20px]">savings</span>
              Lucro Líquido Real
            </span>
            <span className="text-[12px] font-bold px-2 py-0.5 rounded-full bg-secondary text-on-secondary shadow-sm">
              {netMarginPercent}% Margem
            </span>
          </div>
          <div className="mt-2">
            <div className="font-headline-lg text-headline-lg font-bold text-secondary">
              R$ {netProfit.toFixed(2)}
            </div>
            <div className="flex items-center gap-2 text-[12px] text-on-surface-variant mt-1">
              <span>R$ {costPerKm.toFixed(2)} / km</span>
              <span>•</span>
              <span className="font-semibold text-on-surface">R$ {netPerDelivery.toFixed(2)} líq./entrega</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs — rolagem horizontal própria para não empurrar a
          página inteira para o lado em telas de 390px. */}
      <div className="flex items-center gap-2 border-b border-outline-variant/20 pb-2 overflow-x-auto no-scrollbar -mx-3 px-3">
        <button
          onClick={() => setActiveTab('resumo')}
          className={`px-3.5 py-2 rounded-xl font-label-md font-bold text-body-sm flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors ${
            activeTab === 'resumo'
              ? 'bg-secondary text-on-secondary shadow-sm'
              : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">dashboard</span>
          <span>Visão Geral</span>
        </button>

        <button
          onClick={() => setActiveTab('despesas')}
          className={`px-3.5 py-2 rounded-xl font-label-md font-bold text-body-sm flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors ${
            activeTab === 'despesas'
              ? 'bg-error text-on-error shadow-sm'
              : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">receipt_long</span>
          <span>Despesas ({driverExpenses.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('recebimentos')}
          className={`px-3.5 py-2 rounded-xl font-label-md font-bold text-body-sm flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors ${
            activeTab === 'recebimentos'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">payments</span>
          <span>Recebimentos ({driverIncomes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('fechamento')}
          className={`px-3.5 py-2 rounded-xl font-label-md font-bold text-body-sm flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors ${
            activeTab === 'fechamento'
              ? 'bg-surface-container-highest text-on-surface shadow-sm'
              : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">ios_share</span>
          <span>Fechamento &amp; PIX</span>
        </button>

        <button
          onClick={() => setActiveTab('eficiencia')}
          className={`px-3.5 py-2 rounded-xl font-label-md font-bold text-body-sm flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors ${
            activeTab === 'eficiencia'
              ? 'bg-secondary text-on-secondary shadow-sm'
              : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">monitoring</span>
          <span>Eficiência &amp; Veículo</span>
        </button>
      </div>

      {/* TAB CONTENT: Eficiência & Veículo (Recharts) */}
      {activeTab === 'eficiencia' && (
        <DriverEfficiencyUtilizationWidget
          currentRoute={currentRoute}
          routes={driverRoutes}
          onStartNavigation={() => onNavigate('driver-entregas')}
        />
      )}

      {/* TAB CONTENT: Resumo */}
      {activeTab === 'resumo' && (
        <div className="flex flex-col gap-4">
          {/* Quick Expense Breakdown */}
          <div className="p-4 rounded-2xl bg-surface-container-high border border-outline-variant/15 shadow-md flex flex-col gap-3">
            <h3 className="font-headline-md font-bold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">pie_chart</span>
              <span>Composição dos Custos da Viagem</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-surface-container">
                <span className="text-[12px] text-on-surface-variant block">Combustível</span>
                <span className="font-headline-md font-bold text-error">R$ {fuelExpenses.toFixed(2)}</span>
                <span className="text-[11px] text-outline block">
                  {totalExpenses > 0 ? Math.round((fuelExpenses / totalExpenses) * 100) : 0}% dos custos
                </span>
              </div>

              <div className="p-3 rounded-xl bg-surface-container">
                <span className="text-[12px] text-on-surface-variant block">Pedágios</span>
                <span className="font-headline-md font-bold text-on-surface">
                  R$ {driverExpenses.filter((e) => e.category === 'pedagio').reduce((a, b) => a + b.amount, 0).toFixed(2)}
                </span>
                <span className="text-[11px] text-outline block">Sem Parar / Cabine</span>
              </div>

              <div className="p-3 rounded-xl bg-surface-container">
                <span className="text-[12px] text-on-surface-variant block">Alimentação</span>
                <span className="font-headline-md font-bold text-on-surface">
                  R$ {driverExpenses.filter((e) => e.category === 'alimentacao').reduce((a, b) => a + b.amount, 0).toFixed(2)}
                </span>
                <span className="text-[11px] text-outline block">Almoço / Lanche</span>
              </div>

              <div className="p-3 rounded-xl bg-surface-container">
                <span className="text-[12px] text-on-surface-variant block">Manutenção</span>
                <span className="font-headline-md font-bold text-on-surface">
                  R$ {driverExpenses.filter((e) => e.category === 'manutencao').reduce((a, b) => a + b.amount, 0).toFixed(2)}
                </span>
                <span className="text-[11px] text-outline block">Pneu / Calibragem</span>
              </div>
            </div>
          </div>

          {/* Route Profitability Card (Demonstrativo da Rota) */}
          {currentRoute && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-secondary-container/30 via-surface-container-high to-surface-container-high border border-secondary/35 shadow-md flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-outline-variant/15">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-secondary flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">monitoring</span>
                    Demonstrativo da Rota Ativa
                  </span>
                  <h4 className="font-headline-md font-bold text-on-surface">
                    {currentRoute.name}
                  </h4>
                  <span className="text-body-sm text-on-surface-variant">
                    {currentRoute.stops.length} entregas cadastradas • {currentRoute.totalDistanceKm} km estimados • R$ {routeFixedFee.toFixed(2)}/entrega
                  </span>
                </div>

                <button
                  onClick={() => onNavigate('driver-rotas')}
                  className="px-3 py-1.5 rounded-xl bg-secondary/15 hover:bg-secondary/25 text-secondary font-label-md font-bold text-body-sm flex items-center gap-1 self-start sm:self-auto transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">tune</span>
                  <span>Calcular / Ajustar Custos</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-2.5 rounded-xl bg-surface-container">
                  <span className="text-[11px] text-on-surface-variant block">Faturamento Bruto</span>
                  <span className="font-headline-md font-bold text-on-surface">R$ {routeGross.toFixed(2)}</span>
                  <span className="text-[10px] text-on-surface-variant">
                    {currentRoute.stops.length} x R$ {routeFixedFee.toFixed(2)} {currentRoute.dailyBaseEarnings ? `+ diária` : ''}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-surface-container">
                  <span className="text-[11px] text-error font-semibold block">Combustível Est.</span>
                  <span className="font-headline-md font-bold text-error">- R$ {routeFuelCost.toFixed(2)}</span>
                  <span className="text-[10px] text-on-surface-variant">
                    {routeKmPerL > 0 ? (routeKm / routeKmPerL).toFixed(1) : 0} L @ R$ {routeFuelP.toFixed(2)}/L
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-surface-container">
                  <span className="text-[11px] text-error font-semibold block">Pedágios &amp; Outros</span>
                  <span className="font-headline-md font-bold text-error">
                    - R$ {(routeTolls + routeOtherCosts).toFixed(2)}
                  </span>
                  <span className="text-[10px] text-on-surface-variant">
                    R$ {routeTolls.toFixed(2)} pedágios
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-secondary/15 border border-secondary/30">
                  <span className="text-[11px] text-secondary font-bold block">Lucro Líquido Real</span>
                  <span className="font-headline-md font-black text-secondary">
                    R$ {routeNetProfit.toFixed(2)}
                  </span>
                  <span className="text-[10px] text-secondary font-bold">
                    {routeGross > 0 ? `${Math.round((routeNetProfit / routeGross) * 100)}% de margem` : '0%'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Recent Incomes & Expenses Split View */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Recent Expenses List */}
            <div className="p-4 rounded-2xl bg-surface-container-high border border-outline-variant/15 shadow-md flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-headline-md font-bold text-on-surface flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-error text-[20px]">receipt</span>
                  Últimas Despesas
                </span>
                <button
                  onClick={() => setShowAddExpenseModal(true)}
                  className="text-label-sm text-error hover:underline font-bold"
                >
                  + Lançar
                </button>
              </div>

              <div className="flex flex-col gap-2">
                {driverExpenses.slice(0, 4).map((exp) => (
                  <div key={exp.id} className="p-2.5 rounded-xl bg-surface-container flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-error/15 text-error flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[18px]">
                          {exp.category === 'combustivel' ? 'local_gas_station' : exp.category === 'pedagio' ? 'toll' : 'restaurant'}
                        </span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-label-md font-bold text-on-surface truncate">{exp.description}</span>
                        <span className="text-[11px] text-outline">{exp.date}</span>
                      </div>
                    </div>
                    <span className="font-bold text-error shrink-0">- R$ {exp.amount.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Incomes List */}
            <div className="p-4 rounded-2xl bg-surface-container-high border border-outline-variant/15 shadow-md flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-headline-md font-bold text-on-surface flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-secondary text-[20px]">payments</span>
                  Recebimentos do Dia
                </span>
                <button
                  onClick={() => setShowAddIncomeModal(true)}
                  className="text-label-sm text-secondary hover:underline font-bold"
                >
                  + Adicionar
                </button>
              </div>

              <div className="flex flex-col gap-2">
                {driverIncomes.slice(0, 4).map((inc) => (
                  <div key={inc.id} className="p-2.5 rounded-xl bg-surface-container flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        inc.status === 'recebido' ? 'bg-secondary/15 text-secondary' : 'bg-primary/15 text-primary-fixed'
                      }`}>
                        <span className="material-symbols-outlined text-[18px]">
                          {inc.status === 'recebido' ? 'check_circle' : 'hourglass_top'}
                        </span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-label-md font-bold text-on-surface truncate">{inc.description}</span>
                        <span className="text-[11px] text-outline">
                          {inc.payerName ? `De: ${inc.payerName}` : 'Empresa'} • {inc.status === 'recebido' ? 'Pago via PIX' : 'Pendente'}
                        </span>
                      </div>
                    </div>
                    <span className={`font-bold shrink-0 ${inc.status === 'recebido' ? 'text-secondary' : 'text-primary-fixed'}`}>
                      + R$ {inc.amount.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: Despesas */}
      {activeTab === 'despesas' && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-headline-md font-bold text-on-surface">Histórico Detalhado de Despesas</h3>
            <button
              onClick={() => setShowAddExpenseModal(true)}
              className="px-3.5 py-1.5 rounded-xl bg-error text-on-error font-bold text-body-sm flex items-center gap-1 shadow-md hover:brightness-105"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>Nova Despesa</span>
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            {driverExpenses.map((exp) => (
              <div
                key={exp.id}
                className="p-4 rounded-2xl bg-surface-container-high border border-outline-variant/15 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-error/15 text-error flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[22px]">
                      {exp.category === 'combustivel' ? 'local_gas_station' : exp.category === 'pedagio' ? 'toll' : 'restaurant'}
                    </span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-headline-md font-bold text-on-surface">{exp.description}</span>
                      <span className="px-2 py-0.5 rounded-full bg-surface-container text-[11px] font-semibold text-outline capitalize">
                        {exp.category}
                      </span>
                    </div>
                    <span className="text-body-sm text-on-surface-variant mt-0.5">
                      {exp.date} {exp.odometerKm ? `• Odômetro: ${exp.odometerKm.toLocaleString()} km` : ''}
                    </span>
                    {exp.liters && exp.pricePerLiter && (
                      <span className="text-[12px] text-outline mt-0.5">
                        {exp.liters} L a R$ {exp.pricePerLiter.toFixed(2)}/L ({exp.fuelType?.toUpperCase()})
                      </span>
                    )}
                    {exp.receiptNote && (
                      <span className="text-[12px] text-on-surface-variant italic mt-0.5">
                        Obs: "{exp.receiptNote}"
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <span className="font-headline-md font-bold text-error text-lg">
                    - R$ {exp.amount.toFixed(2)}
                  </span>
                  <button
                    onClick={() => handleDeleteExpense(exp.id)}
                    className="p-2 rounded-xl hover:bg-error/15 text-outline hover:text-error transition-colors"
                    title="Excluir despesa"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: Recebimentos */}
      {activeTab === 'recebimentos' && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-headline-md font-bold text-on-surface">Controle de Entradas &amp; Repasses</h3>
            <button
              onClick={() => setShowAddIncomeModal(true)}
              className="px-3.5 py-1.5 rounded-xl bg-secondary text-on-secondary font-bold text-body-sm flex items-center gap-1 shadow-md hover:brightness-105"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>Lançar Recebimento</span>
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            {driverIncomes.map((inc) => (
              <div
                key={inc.id}
                className="p-4 rounded-2xl bg-surface-container-high border border-outline-variant/15 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    inc.status === 'recebido' ? 'bg-secondary/15 text-secondary' : 'bg-primary/15 text-primary-fixed'
                  }`}>
                    <span className="material-symbols-outlined text-[22px]">
                      {inc.status === 'recebido' ? 'check_circle' : 'hourglass_top'}
                    </span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-headline-md font-bold text-on-surface">{inc.description}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        inc.status === 'recebido' ? 'bg-secondary/20 text-secondary' : 'bg-primary/20 text-primary-fixed'
                      }`}>
                        {inc.status === 'recebido' ? 'Recebido via PIX' : 'Aguardando Pagamento'}
                      </span>
                    </div>
                    <span className="text-body-sm text-on-surface-variant mt-0.5">
                      {inc.date} • {inc.payerName ? `Pagador: ${inc.payerName}` : 'Transportadora'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <span className={`font-headline-md font-bold text-lg ${
                    inc.status === 'recebido' ? 'text-secondary' : 'text-primary-fixed'
                  }`}>
                    + R$ {inc.amount.toFixed(2)}
                  </span>
                  <button
                    onClick={() => handleToggleIncomeStatus(inc.id)}
                    className="px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-highest text-on-surface text-label-sm font-semibold transition-colors"
                  >
                    {inc.status === 'recebido' ? 'Marcar Pendente' : 'Confirmar PIX'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: Fechamento & PIX */}
      {activeTab === 'fechamento' && (
        <div className="p-5 rounded-3xl bg-surface-container-high border border-outline-variant/20 shadow-md flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant/15 pb-4">
            <div>
              <h3 className="font-headline-lg font-bold text-on-surface">Relatório de Fechamento da Jornada</h3>
              <p className="text-body-sm text-on-surface-variant">
                Gere o extrato oficial para prestação de contas com a transportadora ou parceiro.
              </p>
            </div>

            <button
              onClick={handleCopyReport}
              className="px-4 py-2.5 rounded-xl bg-secondary text-on-secondary font-bold text-body-sm flex items-center gap-2 shadow-md hover:brightness-105 active:scale-95 transition-all self-start sm:self-auto"
            >
              <span className="material-symbols-outlined text-[20px]">content_copy</span>
              <span>Copiar para WhatsApp</span>
            </button>
          </div>

          {closing ? (
            <>
              <pre className="p-4 rounded-2xl bg-surface-container font-mono text-body-sm border border-outline-variant/20 leading-relaxed text-on-surface whitespace-pre-wrap break-words">
                {closing.text}
              </pre>
              <div className="p-4 rounded-2xl bg-secondary/10 border border-secondary/30 flex flex-col gap-1">
                <span className="font-label-md text-label-md text-secondary uppercase">
                  Chave PIX para recebimento
                </span>
                <span className="font-mono font-bold text-on-surface break-all">
                  {closing.pix.key}
                </span>
                <span className="text-body-sm text-on-surface-variant">
                  {closing.pix.holder} · tipo {closing.pix.type}
                </span>
              </div>
            </>
          ) : (
          <div className="p-4 rounded-2xl bg-surface-container font-mono text-body-sm flex flex-col gap-2 border border-outline-variant/20 leading-relaxed text-on-surface">
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant/20">
              <span className="font-bold text-secondary">TRAJETTO • EXTRATO DE FECHAMENTO</span>
              <span>{new Date().toLocaleDateString('pt-BR')}</span>
            </div>
            <div><strong>Rota:</strong> {currentRoute?.name || 'Rota do Dia'}</div>
            <div><strong>Origem:</strong> {currentRoute?.originAddress || 'CD Principal'}</div>
            <div><strong>KM Total:</strong> {totalKm} km</div>
            <div><strong>Entregas Realizadas:</strong> {deliveredCount} paradas concluídas com comprovante</div>
            <div className="my-1 border-t border-outline-variant/15"></div>
            <div><strong>(+) Faturamento Bruto:</strong> R$ {totalGrossIncome.toFixed(2)}</div>
            <div className="text-error"><strong>(-) Custos Operacionais:</strong> R$ {totalExpenses.toFixed(2)} (Combustível: R$ {fuelExpenses.toFixed(2)})</div>
            <div className="text-secondary font-bold text-base mt-1">
              (=) LUCRO LÍQUIDO NO BOLSO: R$ {netProfit.toFixed(2)}
            </div>
            <div className="my-1 border-t border-outline-variant/15"></div>
            <div><strong>Saldo Pendente da Transportadora:</strong> R$ {pendingIncome.toFixed(2)}</div>
            <div className="text-[12px] text-outline mt-1">
              Espelho local — a versão oficial com a chave PIX é gerada quando o app
              reconectar ao servidor.
            </div>
          </div>
          )}
        </div>
      )}

      {/* MODAL: Adicionar Despesa */}
      {showAddExpenseModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-high rounded-3xl border border-error/30 shadow-2xl max-w-md w-full p-5 flex flex-col gap-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/15">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-error text-[24px]">receipt</span>
                <h3 className="font-headline-md font-bold text-on-surface">Lançar Despesa da Viagem</h3>
              </div>
              <button
                onClick={() => setShowAddExpenseModal(false)}
                className="text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="flex flex-col gap-3.5">
              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Categoria da Despesa
                </label>
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-error"
                >
                  <option value="combustivel">Combustível (Abastecimento)</option>
                  <option value="pedagio">Pedágio</option>
                  <option value="alimentacao">Alimentação / Refeição</option>
                  <option value="manutencao">Manutenção / Borracharia</option>
                  <option value="outros">Outros imprevistos</option>
                </select>
              </div>

              <div>
                <label className="text-label-sm font-semibold text-error block mb-1">
                  Valor Total Pago (R$) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  min="0.01"
                  placeholder="0,00"
                  value={expenseAmount || ''}
                  onChange={(e) => setExpenseAmount(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-error/40 text-error font-bold text-lg focus:outline-none focus:border-error"
                />
              </div>

              {expenseCategory === 'combustivel' && (
                <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-surface-container border border-outline-variant/20">
                  <div>
                    <label className="text-[12px] font-semibold text-on-surface block mb-1">
                      Combustível
                    </label>
                    <select
                      value={expenseFuelType}
                      onChange={(e) => setExpenseFuelType(e.target.value as any)}
                      className="w-full px-2.5 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface text-body-sm"
                    >
                      <option value="diesel">Diesel S10</option>
                      <option value="gasolina">Gasolina</option>
                      <option value="etanol">Etanol</option>
                      <option value="gnv">GNV</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[12px] font-semibold text-on-surface block mb-1">
                      Litros Abastecidos
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="Ex: 25.0"
                      value={expenseLiters || ''}
                      onChange={(e) => {
                        const l = Number(e.target.value);
                        setExpenseLiters(l);
                        if (expenseFuelPrice > 0 && l > 0) {
                          setExpenseAmount(Math.round(l * expenseFuelPrice * 100) / 100);
                        }
                      }}
                      className="w-full px-2.5 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface text-body-sm"
                    />
                  </div>

                  <div>
                    <label className="text-[12px] font-semibold text-on-surface block mb-1">
                      Preço / Litro (R$)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={expenseFuelPrice}
                      onChange={(e) => {
                        const p = Number(e.target.value);
                        setExpenseFuelPrice(p);
                        if (expenseLiters > 0 && p > 0) {
                          setExpenseAmount(Math.round(expenseLiters * p * 100) / 100);
                        }
                      }}
                      className="w-full px-2.5 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface text-body-sm"
                    />
                  </div>

                  <div>
                    <label className="text-[12px] font-semibold text-on-surface block mb-1">
                      Odômetro (KM)
                    </label>
                    <input
                      type="number"
                      value={expenseOdometer}
                      onChange={(e) => setExpenseOdometer(Number(e.target.value))}
                      className="w-full px-2.5 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface text-body-sm"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Descrição / Local
                </label>
                <input
                  type="text"
                  placeholder="Ex: Posto Ipiranga Nações Unidas"
                  value={expenseDesc}
                  onChange={(e) => setExpenseDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-error"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant/15 mt-2">
                <button
                  type="button"
                  onClick={() => setShowAddExpenseModal(false)}
                  className="px-4 py-2 rounded-xl text-on-surface-variant hover:text-on-surface text-body-sm font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-error text-on-error font-bold text-body-sm shadow-md hover:brightness-105"
                >
                  Salvar Despesa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Adicionar Recebimento */}
      {showAddIncomeModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-high rounded-3xl border border-secondary/30 shadow-2xl max-w-md w-full p-5 flex flex-col gap-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/15">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[24px]">payments</span>
                <h3 className="font-headline-md font-bold text-on-surface">Lançar Novo Ganho / Recebimento</h3>
              </div>
              <button
                onClick={() => setShowAddIncomeModal(false)}
                className="text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleAddIncome} className="flex flex-col gap-3.5">
              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Descrição do Recebimento *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Frete particular Moema ou Bônus"
                  value={incomeDesc}
                  onChange={(e) => setIncomeDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-label-sm font-semibold text-secondary block mb-1">
                    Valor (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    min="1"
                    placeholder="0,00"
                    value={incomeAmount || ''}
                    onChange={(e) => setIncomeAmount(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-surface-container border border-secondary/40 text-secondary font-bold text-lg focus:outline-none focus:border-secondary"
                  />
                </div>

                <div>
                  <label className="text-label-sm font-semibold text-on-surface block mb-1">
                    Tipo de Ganho
                  </label>
                  <select
                    value={incomeCategory}
                    onChange={(e) => setIncomeCategory(e.target.value as any)}
                    className="w-full px-3 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface text-body-sm focus:outline-none focus:border-secondary"
                  >
                    <option value="entrega">Por Entrega</option>
                    <option value="diaria">Diária Fixa</option>
                    <option value="frete_particular">Frete Particular</option>
                    <option value="bonus">Bônus / Gorjeta</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-label-sm font-semibold text-on-surface block mb-1">
                    Status
                  </label>
                  <select
                    value={incomeStatus}
                    onChange={(e) => setIncomeStatus(e.target.value as any)}
                    className="w-full px-3 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface text-body-sm focus:outline-none focus:border-secondary"
                  >
                    <option value="recebido">Já Recebido (PIX/Dinheiro)</option>
                    <option value="a_receber">A Receber da Empresa</option>
                  </select>
                </div>

                <div>
                  <label className="text-label-sm font-semibold text-on-surface block mb-1">
                    Quem Paga
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: CD Central ou Loja"
                    value={incomePayer}
                    onChange={(e) => setIncomePayer(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface text-body-sm focus:outline-none focus:border-secondary"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant/15 mt-2">
                <button
                  type="button"
                  onClick={() => setShowAddIncomeModal(false)}
                  className="px-4 py-2 rounded-xl text-on-surface-variant hover:text-on-surface text-body-sm font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-secondary text-on-secondary font-bold text-body-sm shadow-md hover:brightness-105"
                >
                  Salvar Ganho
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

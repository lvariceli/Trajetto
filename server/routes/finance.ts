/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Controle financeiro: despesas da viagem, recebimentos das transportadoras,
 * consolidação por período e geração do espelho de fechamento com chave PIX.
 */

import { Router } from 'express';

import { computeFinanceSummary, computeProfitability, round2 } from '../../src/domain/calc.ts';
import type { DriverExpense, DriverIncome } from '../../src/types.ts';
import { driverIdOf } from '../lib/context.ts';
import { getWorkspace, mutateWorkspace } from '../lib/db.ts';
import { ApiError, applyPatch, asBody, asyncHandler, num, oneOf, str } from '../lib/http.ts';
import { newId, nowIso, todayIso } from '../lib/ids.ts';
import { resolveMedia } from '../lib/uploads.ts';

export const financeRouter = Router();

const EXPENSE_CATEGORIES = ['combustivel', 'pedagio', 'alimentacao', 'manutencao', 'outros'] as const;
const FUEL_TYPES = ['gasolina', 'etanol', 'diesel', 'gnv'] as const;
const INCOME_CATEGORIES = ['entrega', 'diaria', 'bonus', 'frete_particular'] as const;
const INCOME_STATUS = ['recebido', 'a_receber'] as const;
const PAYMENT_METHODS = ['pix', 'dinheiro', 'transferencia', 'empresa'] as const;

/* -------------------------------- despesas -------------------------------- */

financeRouter.get(
  '/expenses',
  asyncHandler(async (req, res) => {
    const workspace = await getWorkspace(driverIdOf(req));
    const { from, to, category, routeId } = req.query as Record<string, string | undefined>;

    let expenses = [...workspace.expenses];
    if (from) expenses = expenses.filter((e) => e.date >= from);
    if (to) expenses = expenses.filter((e) => e.date <= to);
    if (category) expenses = expenses.filter((e) => e.category === category);
    if (routeId) expenses = expenses.filter((e) => e.routeId === routeId);
    expenses.sort((a, b) => b.date.localeCompare(a.date));

    res.json({
      expenses,
      total: round2(expenses.reduce((acc, e) => acc + e.amount, 0)),
    });
  })
);

financeRouter.post(
  '/expenses',
  asyncHandler(async (req, res) => {
    const body = asBody(req.body);
    const receiptUrl = await resolveMedia(str(body, 'receiptUrl', { max: 12_000_000 }), 'rcp');

    const expense = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const created: DriverExpense = {
        id: str(body, 'id', { max: 64 }) ?? newId('exp'),
        date: str(body, 'date', { max: 10 }) ?? todayIso(),
        category: oneOf(body, 'category', EXPENSE_CATEGORIES, {
          required: true,
        }) as DriverExpense['category'],
        description: str(body, 'description', { required: true, max: 200 }) as string,
        amount: num(body, 'amount', { required: true, min: 0 }) as number,
        fuelType: oneOf(body, 'fuelType', FUEL_TYPES),
        liters: num(body, 'liters', { min: 0 }),
        pricePerLiter: num(body, 'pricePerLiter', { min: 0 }),
        odometerKm: num(body, 'odometerKm', { min: 0 }),
        receiptNote: str(body, 'receiptNote', { max: 300 }),
        receiptUrl,
        routeId: str(body, 'routeId', { max: 64 }),
        createdAt: nowIso(),
      };

      workspace.expenses.unshift(created);

      // Abastecimento com odômetro avança o hodômetro do perfil, que alimenta
      // os alertas de manutenção preventiva.
      if (created.odometerKm && created.odometerKm > (workspace.profile.odometerKm ?? 0)) {
        workspace.profile.odometerKm = created.odometerKm;
      }
      return created;
    });

    res.status(201).json({ expense });
  })
);

financeRouter.patch(
  '/expenses/:expenseId',
  asyncHandler(async (req, res) => {
    const body = asBody(req.body);
    const patch: Partial<DriverExpense> = {
      date: str(body, 'date', { max: 10 }),
      category: oneOf(body, 'category', EXPENSE_CATEGORIES),
      description: str(body, 'description', { max: 200 }),
      amount: num(body, 'amount', { min: 0 }),
      fuelType: oneOf(body, 'fuelType', FUEL_TYPES),
      liters: num(body, 'liters', { min: 0 }),
      pricePerLiter: num(body, 'pricePerLiter', { min: 0 }),
      odometerKm: num(body, 'odometerKm', { min: 0 }),
      receiptNote: str(body, 'receiptNote', { max: 300 }),
      routeId: str(body, 'routeId', { max: 64 }),
    };

    const expense = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const target = workspace.expenses.find((e) => e.id === req.params.expenseId);
      if (!target) throw ApiError.notFound('Despesa não encontrada.');
      return applyPatch(target, patch);
    });

    res.json({ expense });
  })
);

financeRouter.delete(
  '/expenses/:expenseId',
  asyncHandler(async (req, res) => {
    await mutateWorkspace(driverIdOf(req), (workspace) => {
      const index = workspace.expenses.findIndex((e) => e.id === req.params.expenseId);
      if (index < 0) throw ApiError.notFound('Despesa não encontrada.');
      workspace.expenses.splice(index, 1);
    });
    res.status(204).end();
  })
);

/* ------------------------------ recebimentos ------------------------------ */

financeRouter.get(
  '/incomes',
  asyncHandler(async (req, res) => {
    const workspace = await getWorkspace(driverIdOf(req));
    const { from, to, status } = req.query as Record<string, string | undefined>;

    let incomes = [...workspace.incomes];
    if (from) incomes = incomes.filter((i) => i.date >= from);
    if (to) incomes = incomes.filter((i) => i.date <= to);
    if (status) incomes = incomes.filter((i) => i.status === status);
    incomes.sort((a, b) => b.date.localeCompare(a.date));

    res.json({
      incomes,
      total: round2(incomes.reduce((acc, i) => acc + i.amount, 0)),
      pending: round2(
        incomes.filter((i) => i.status === 'a_receber').reduce((acc, i) => acc + i.amount, 0)
      ),
    });
  })
);

financeRouter.post(
  '/incomes',
  asyncHandler(async (req, res) => {
    const body = asBody(req.body);

    const income = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const created: DriverIncome = {
        id: str(body, 'id', { max: 64 }) ?? newId('inc'),
        date: str(body, 'date', { max: 10 }) ?? todayIso(),
        description: str(body, 'description', { required: true, max: 200 }) as string,
        category: oneOf(body, 'category', INCOME_CATEGORIES, {
          fallback: 'entrega',
        }) as DriverIncome['category'],
        amount: num(body, 'amount', { required: true, min: 0 }) as number,
        status: oneOf(body, 'status', INCOME_STATUS, {
          fallback: 'a_receber',
        }) as DriverIncome['status'],
        paymentMethod: oneOf(body, 'paymentMethod', PAYMENT_METHODS, {
          fallback: 'pix',
        }) as DriverIncome['paymentMethod'],
        referenceRouteId: str(body, 'referenceRouteId', { max: 64 }),
        payerName: str(body, 'payerName', { max: 160 }),
        carrierId: str(body, 'carrierId', { max: 64 }),
        expectedDate: str(body, 'expectedDate', { max: 10 }),
        createdAt: nowIso(),
      };
      workspace.incomes.unshift(created);
      return created;
    });

    res.status(201).json({ income });
  })
);

financeRouter.patch(
  '/incomes/:incomeId',
  asyncHandler(async (req, res) => {
    const body = asBody(req.body);
    const patch: Partial<DriverIncome> = {
      date: str(body, 'date', { max: 10 }),
      description: str(body, 'description', { max: 200 }),
      category: oneOf(body, 'category', INCOME_CATEGORIES),
      amount: num(body, 'amount', { min: 0 }),
      status: oneOf(body, 'status', INCOME_STATUS),
      paymentMethod: oneOf(body, 'paymentMethod', PAYMENT_METHODS),
      payerName: str(body, 'payerName', { max: 160 }),
      expectedDate: str(body, 'expectedDate', { max: 10 }),
    };

    const income = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const target = workspace.incomes.find((i) => i.id === req.params.incomeId);
      if (!target) throw ApiError.notFound('Recebimento não encontrado.');
      applyPatch(target, patch);
      // Marcar como recebido carimba a data de crédito.
      if (patch.status === 'recebido' && !target.paidAt) target.paidAt = nowIso();
      if (patch.status === 'a_receber') target.paidAt = undefined;
      return target;
    });

    res.json({ income });
  })
);

financeRouter.delete(
  '/incomes/:incomeId',
  asyncHandler(async (req, res) => {
    await mutateWorkspace(driverIdOf(req), (workspace) => {
      const index = workspace.incomes.findIndex((i) => i.id === req.params.incomeId);
      if (index < 0) throw ApiError.notFound('Recebimento não encontrado.');
      workspace.incomes.splice(index, 1);
    });
    res.status(204).end();
  })
);

/* ----------------------------- consolidação ------------------------------- */

/** Traduz `period=dia|semana|mes` (ou from/to explícitos) em um intervalo. */
const resolvePeriod = (query: Record<string, string | undefined>) => {
  if (query.from && query.to) {
    return { from: query.from, to: query.to, label: `${query.from} a ${query.to}` };
  }

  const today = new Date();
  const period = query.period ?? 'mes';

  if (period === 'dia') {
    const iso = todayIso(today);
    return { from: iso, to: iso, label: 'Hoje' };
  }
  if (period === 'semana') {
    const start = new Date(today);
    start.setDate(start.getDate() - 6);
    return { from: todayIso(start), to: todayIso(today), label: 'Últimos 7 dias' };
  }
  const start = new Date(today.getFullYear(), today.getMonth(), 1);
  return { from: todayIso(start), to: todayIso(today), label: 'Mês atual' };
};

financeRouter.get(
  '/finance/summary',
  asyncHandler(async (req, res) => {
    const workspace = await getWorkspace(driverIdOf(req));
    const { from, to, label } = resolvePeriod(req.query as Record<string, string | undefined>);

    res.json({
      summary: computeFinanceSummary({
        from,
        to,
        label,
        routes: workspace.routes,
        expenses: workspace.expenses,
        incomes: workspace.incomes,
      }),
    });
  })
);

/**
 * Espelho de fechamento da diária.
 *
 * Devolve o texto pronto para colar no WhatsApp do operador da transportadora,
 * já com a chave PIX — é o artefato que o motorista envia todo fim de jornada
 * para conferência e pagamento.
 */
financeRouter.get(
  '/finance/closing/:routeId',
  asyncHandler(async (req, res) => {
    const workspace = await getWorkspace(driverIdOf(req));
    const route = workspace.routes.find((r) => r.id === req.params.routeId);
    if (!route) throw ApiError.notFound('Rota não encontrada.');

    const profitability = computeProfitability(route, workspace.profile);
    const delivered = route.stops.filter((s) => s.status === 'entregue');
    const failed = route.stops.filter((s) => s.status === 'insucesso');
    const expenses = workspace.expenses.filter(
      (e) => e.routeId === route.id || e.date === route.dateIso
    );
    const brl = (value: number) =>
      value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

    const lines = [
      `*FECHAMENTO DE DIÁRIA — TRAJETTO*`,
      `Motorista: ${workspace.profile.name}`,
      `Veículo: ${workspace.profile.vehicleModel} — ${workspace.profile.plate}`,
      `Rota: ${route.name}`,
      `Data: ${route.dateIso ?? route.date}`,
      route.companyName ? `Contratante: ${route.companyName}` : null,
      ``,
      `*ENTREGAS*`,
      `Realizadas: ${delivered.length}`,
      `Insucessos: ${failed.length}`,
      `Total de paradas: ${route.stops.length}`,
      `KM rodados: ${route.totalDistanceKm.toFixed(1)} km`,
      ``,
      `*VALORES*`,
      `Diária base: ${brl(profitability.dailyBase)}`,
      `Entregas (${delivered.length} x taxa): ${brl(profitability.deliveriesEarnings)}`,
      `*TOTAL BRUTO: ${brl(profitability.grossEarnings)}*`,
      ``,
      `*CUSTOS DA VIAGEM*`,
      `Combustível (${profitability.litersNeeded.toFixed(1)} L): ${brl(profitability.fuelCost)}`,
      `Pedágios: ${brl(profitability.tolls)}`,
      `Outros: ${brl(profitability.otherCosts)}`,
      `*LUCRO LÍQUIDO: ${brl(profitability.netProfit)}* (${brl(profitability.netPerKm)}/km)`,
      ``,
      `*PAGAMENTO VIA PIX*`,
      `Chave (${workspace.profile.pixType}): ${workspace.profile.pixKey}`,
      `Favorecido: ${workspace.profile.name}`,
    ].filter((line) => line !== null);

    res.json({
      closing: {
        routeId: route.id,
        routeName: route.name,
        date: route.dateIso ?? route.date,
        profitability,
        deliveredCount: delivered.length,
        failedCount: failed.length,
        expenses,
        pix: {
          key: workspace.profile.pixKey,
          type: workspace.profile.pixType,
          holder: workspace.profile.name,
        },
        text: lines.join('\n'),
      },
    });
  })
);

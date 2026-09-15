export type AppMode = 'empresa' | 'motorista';

export type ActiveTab = 
  | 'dashboard' 
  | 'importar-pedidos' 
  | 'otimizar-vrp' 
  | 'cockpit-rotas' 
  | 'navegacao-ativa' 
  | 'configuracoes'
  | 'motoristas-custos'
  // Abas da Visão Motorista
  | 'driver-inicio'
  | 'driver-rotas'
  | 'driver-trajeto'
  | 'driver-entregas'
  | 'driver-financeiro'
  | 'driver-eficiencia'
  | 'driver-custos'
  | 'driver-perfil';

export interface DriverPartnerCarrier {
  id: string;
  name: string;
  ratePerDelivery: number; // R$ por entrega negociado
  dailyBaseFee: number; // R$ diária fixa base
  hubAddress?: string; // Galpão / CD de coleta
  notes?: string;
  color?: string;
}

export interface DriverDeliveryStop {
  id: string;
  seq: number;
  clientName: string;
  address: string;
  phone: string;
  orderNumber: string; // Número da encomenda / rastreio / NF
  packagesCount: number;
  weightKg?: number;
  volumeM3?: number;
  window: string;
  expectedEarnings: number; // R$ que o motorista vai receber nesta entrega
  carrierId?: string;
  carrierName?: string; // Transportadora desta encomenda
  status: 'pendente' | 'em_transito' | 'entregue' | 'insucesso';
  notes?: string;
  completedAt?: string;
  completedDate?: string;
  receiverName?: string;
  receiverDoc?: string;
  receiverRelation?: string; // ex: 'Próprio Destinatário', 'Portaria', 'Familiar'
  proofPhoto?: string;
  signatureData?: string;
  failureReason?: string;
  failureNotes?: string;
  rescheduledFor?: string;
  attemptsCount?: number;
  deliveryCoords?: { lat: number; lng: number };
  /** Id do comprovante digital emitido pelo servidor na baixa. */
  podId?: string;
  proofHash?: string;
  updatedAt?: string;
}

export interface DriverCustomRoute {
  id: string;
  name: string;
  date: string;
  dateIso?: string;
  originAddress: string;
  returnAddress?: string; // Ponto de retorno ou finalizar na última
  vehicleType: 'moto' | 'carro' | 'van' | 'vuc' | 'caminhao';
  status: 'planejando' | 'em_andamento' | 'finalizada';
  stops: DriverDeliveryStop[];
  totalDistanceKm: number;
  estimatedTimeMin: number;
  dailyBaseEarnings: number;
  source: 'propria' | 'empresa';
  companyName?: string;
  carrierId?: string; // Transportadora principal
  // Parâmetros de Remuneração e Custos Estimados
  fixedFeePerDelivery?: number; // R$ fixo ganho por entrega
  estimatedTolls?: number; // R$ pedágios previstos
  fuelPricePerLiter?: number; // R$ preço do litro para estimativa
  vehicleKmPerLiter?: number; // km/L ou km/m³ de consumo
  estimatedOtherCosts?: number; // R$ outros custos previstos (alimentação, etc.)
  // Métricas de Otimização Pré-Saída
  isOptimized?: boolean;
  savedDistanceKm?: number;
  savedFuelCostBrl?: number;
  savedTimeMin?: number;
  completedAtTime?: string;
  totalDeliveredStops?: number;
  startedAt?: string;
  finishedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  /** Distância original antes da otimização, base do KM economizado. */
  manualDistanceKm?: number;
}

export interface DriverProfileConfig {
  name: string;
  cpf: string;
  phone: string;
  cnh: string;
  cnhCategory: string;
  vehicleType: 'moto' | 'carro' | 'van' | 'vuc' | 'caminhao';
  vehicleModel: string;
  plate: string;
  vehicleYear?: number;
  /** Valor de mercado atual, base do cálculo de depreciação por km. */
  vehicleValueBrl?: number;
  /** Odômetro atual, alimentado pelos lançamentos de abastecimento. */
  odometerKm?: number;
  /** Capacidades declaradas; quando ausentes usamos a tabela por categoria. */
  capacityKg?: number;
  capacityM3?: number;
  fuelType: 'diesel' | 'gasolina' | 'etanol' | 'gnv';
  avgConsumption: number;
  pixType: 'cpf' | 'telefone' | 'email' | 'aleatoria';
  pixKey: string;
  defaultFeePerDelivery: number;
  defaultDailyBase: number;
  defaultFuelPrice: number;
  defaultEstimatedTolls: number;
}

export interface DriverExpense {
  id: string;
  date: string;
  category: 'combustivel' | 'pedagio' | 'alimentacao' | 'manutencao' | 'outros';
  description: string;
  amount: number;
  fuelType?: 'gasolina' | 'etanol' | 'diesel' | 'gnv';
  liters?: number;
  pricePerLiter?: number;
  odometerKm?: number;
  receiptNote?: string;
  receiptUrl?: string;
  routeId?: string;
  createdAt?: string;
}

export interface DriverIncome {
  id: string;
  date: string;
  description: string;
  category: 'entrega' | 'diaria' | 'bonus' | 'frete_particular';
  amount: number;
  status: 'recebido' | 'a_receber';
  paymentMethod: 'pix' | 'dinheiro' | 'transferencia' | 'empresa';
  referenceRouteId?: string;
  payerName?: string;
  carrierId?: string;
  /** Data prevista de crédito informada pela transportadora. */
  expectedDate?: string;
  paidAt?: string;
  createdAt?: string;
}

export interface Driver {
  id: string;
  name: string;
  cpf: string;
  phone: string;
  cnh: string;
  cnhCategory: 'A' | 'B' | 'C' | 'D' | 'E' | 'AB';
  vehicleType: 'moto' | 'carro' | 'van' | 'vuc' | 'caminhao';
  vehicleModel: string;
  plate: string;
  status: 'ativo' | 'em_rota' | 'indisponivel' | 'inativo';
  pixKey: string;
  pixType: 'cpf' | 'telefone' | 'email' | 'aleatoria';
  deliveryFee: number; // R$ por entrega realizada
  dailyBaseFee: number; // R$ diária fixa base
  extraKmFee: number; // R$ por km excedente
  fuelType: 'gasolina' | 'etanol' | 'diesel' | 'gnv';
  avgConsumptionKmPerLiter: number; // Km/L ou Km/m3
  maxDailyDeliveries: number;
  totalDeliveriesCompleted: number;
  rating: number;
  notes?: string;
}

export interface OperationalCostConfig {
  fuelPrices: {
    gasolina: number;
    etanol: number;
    diesel: number;
    gnv: number;
  };
  defaultDeliveryFee: number; // R$ padrão por entrega
  defaultDailyBase: number; // R$ diária fixa
  defaultExtraKmRate: number; // R$ por km excedente
  bonusOnTimeRate: number; // Bônus por 100% de pontualidade
  failureReturnFee: number; // Taxa de insucesso/retorno
  fuelSubsidyPercent: number; // % de subsídio ou repasse combustível
  lastFuelUpdated: string;
}

export interface Vehicle {
  id: string;
  name: string;
  model: string;
  plate: string;
  maxWeightKg: number;
  maxVolumeM3: number;
  active: boolean;
}

export interface RouteStop {
  id: string;
  seq: number;
  name: string;
  address: string;
  orderNumber: string;
  weightKg: number;
  volumeM3?: number;
  eta: string;
  window: string;
  status: 'concluida' | 'em_andamento' | 'prioritario' | 'no_horario' | 'pendente' | 'insucesso';
  isHub?: boolean;
}

export interface RouteSummary {
  id: string;
  routeNumber: string;
  vehicleName: string;
  vehicleModel: string;
  driverName: string;
  driverPhone: string;
  plate: string;
  totalStops: number;
  completedStops: number;
  totalDistanceKm: number;
  estimatedDuration: string;
  estimatedCostBrl: number;
  loadedWeightKg: number;
  capacityWeightKg: number;
  occupancyPercent: number;
  status: 'em_transito' | 'em_rota' | 'conferido' | 'finalizado';
  nextStopAddress?: string;
  nextStopEta?: string;
  stops: RouteStop[];
}

export interface UnassignedDelivery {
  orderNumber: string;
  client: string;
  address: string;
  weightKg: number;
  reason: string;
}

export interface ColumnMapping {
  csvColumn: string;
  systemField: string;
  matchScore: string;
  type: 'match' | 'auto' | 'time';
}

export interface QuickFixItem {
  id: string;
  orderNumber: string;
  client: string;
  address: string;
  issueType: 'missing_number' | 'invalid_cep';
  issueLabel: string;
  fixed: boolean;
  value?: string;
}

/* ========================================================================== *
 *  TRAJETTO DRIVER — MODELO ESTENDIDO (BACKEND)                              *
 *  Tipos compartilhados entre o app React e a API Express (server/).         *
 * ========================================================================== */

export type DriverVehicleType = 'moto' | 'carro' | 'van' | 'vuc' | 'caminhao';
export type DriverFuelType = 'gasolina' | 'etanol' | 'diesel' | 'gnv';

/** Capacidade nominal e consumo de referência por categoria de veículo. */
export interface DriverVehicleSpec {
  type: DriverVehicleType;
  label: string;
  capacityKg: number;
  capacityM3: number;
  avgKmPerLiter: number;
  fuelType: DriverFuelType;
  /** m³ médios ocupados por volume transportado, para estimar cubagem. */
  m3PerPackage: number;
  kgPerPackage: number;
}

/** Comprovante digital de entrega (POD) gerado pelo servidor na baixa. */
export interface DriverProofOfDelivery {
  id: string;
  routeId: string;
  stopId: string;
  orderNumber: string;
  clientName: string;
  address: string;
  carrierName?: string;
  deliveredAt: string; // ISO completo
  deliveredDate: string; // YYYY-MM-DD
  deliveredTime: string; // HH:MM
  receiverName: string;
  receiverDoc?: string;
  receiverRelation?: string;
  photoUrl?: string;
  signatureUrl?: string;
  coords?: { lat: number; lng: number };
  /** Hash SHA-256 truncado que sela foto + assinatura + GPS + horário. */
  authenticityHash: string;
}

/** Manutenção preventiva/corretiva lançada na aba Custo Operacional. */
export interface DriverVehicleMaintenance {
  id: string;
  date: string; // YYYY-MM-DD
  type:
    | 'troca_oleo'
    | 'pneus'
    | 'freios'
    | 'revisao'
    | 'filtros'
    | 'correia'
    | 'seguro'
    | 'ipva_licenciamento'
    | 'outros';
  description: string;
  amount: number;
  odometerKm: number;
  /** Km de intervalo até a próxima execução (ex.: 10.000 para troca de óleo). */
  intervalKm?: number;
  nextDueKm?: number;
  nextDueDate?: string;
  workshop?: string;
  notes?: string;
}

/** Situação de um item do plano de manutenção preventiva. */
export interface DriverMaintenanceAlert {
  type: DriverVehicleMaintenance['type'];
  label: string;
  lastOdometerKm: number | null;
  nextDueKm: number | null;
  remainingKm: number | null;
  status: 'em_dia' | 'proximo' | 'vencido' | 'sem_registro';
  lastDate: string | null;
  lastAmount: number | null;
}

/** Apuração de custo por km e depreciação do veículo. */
export interface DriverVehicleCostSummary {
  odometerKm: number;
  monitoredKm: number;
  maintenanceTotalBrl: number;
  maintenanceCostPerKm: number;
  fuelTotalBrl: number;
  fuelCostPerKm: number;
  tollsTotalBrl: number;
  tireWearCostPerKm: number;
  depreciationPerKm: number;
  depreciationAccumulatedBrl: number;
  estimatedVehicleValueBrl: number;
  totalCostPerKm: number;
  alerts: DriverMaintenanceAlert[];
}

/** Resultado do cálculo de rentabilidade de uma rota. */
export interface DriverRouteProfitability {
  routeId: string;
  stopsCount: number;
  deliveredCount: number;
  grossEarnings: number;
  dailyBase: number;
  deliveriesEarnings: number;
  litersNeeded: number;
  fuelCost: number;
  tolls: number;
  otherCosts: number;
  totalCosts: number;
  netProfit: number;
  netPerKm: number;
  netPerStop: number;
  marginPercent: number;
  distanceKm: number;
}

/** Séries prontas para os gráficos Recharts da aba Eficiência. */
export interface DriverUtilizationPoint {
  routeId: string;
  name: string;
  fullName: string;
  date: string;
  totalStops: number;
  totalPackages: number;
  totalWeightKg: number;
  capacityKg: number;
  weightUtilPercent: number;
  totalVolumeM3: number;
  capacityM3: number;
  volumeUtilPercent: number;
  status: string;
  netEarnings: number;
  earningsPerKm: number;
}

export interface DriverKmEfficiencyPoint {
  routeId: string;
  name: string;
  manualKm: number;
  optimizedKm: number;
  savedKm: number;
  savedPercent: number;
  savedLiters: number;
  savedBrl: number;
  netPerKm: number;
}

export interface DriverPacingPoint {
  hour: string;
  executadas: number;
  meta: number;
}

export interface DriverEfficiencyAnalytics {
  utilization: DriverUtilizationPoint[];
  kmEfficiency: DriverKmEfficiencyPoint[];
  pacing: DriverPacingPoint[];
  totals: {
    savedKm: number;
    savedPercent: number;
    savedLiters: number;
    savedBrl: number;
    avgVolumeUtilPercent: number;
    avgWeightUtilPercent: number;
  };
}

/** Consolidado financeiro por período. */
export interface DriverFinanceSummary {
  period: { from: string; to: string; label: string };
  grossRevenue: number;
  receivedRevenue: number;
  pendingRevenue: number;
  expensesByCategory: Record<DriverExpense['category'], number>;
  totalExpenses: number;
  netProfit: number;
  marginPercent: number;
  routesCount: number;
  deliveredStops: number;
  failedStops: number;
  successRatePercent: number;
  distanceKm: number;
  netPerKm: number;
  daily: Array<{ date: string; revenue: number; expenses: number; net: number }>;
}

/** Resumo consolidado do Arquivo de Rotas. */
export interface DriverArchiveSummary {
  routesCount: number;
  totalStops: number;
  deliveredStops: number;
  failedStops: number;
  successRatePercent: number;
  distanceKm: number;
  grossRevenue: number;
  totalCosts: number;
  netProfit: number;
}

/** Sugestão devolvida pelo otimizador pré-saída. */
export interface DriverOptimizationResult {
  routeId: string;
  order: string[]; // ids das paradas na sequência sugerida
  originalDistanceKm: number;
  optimizedDistanceKm: number;
  savedDistanceKm: number;
  savedPercent: number;
  savedFuelCostBrl: number;
  savedTimeMin: number;
  savedLiters: number;
  notes: string[];
}

/** Estado da conexão com a API, exibido na barra superior do app. */
export type DriverSyncState = 'online' | 'offline' | 'sincronizando' | 'erro';

/** Envelope padrão de erro da API. */
export interface ApiErrorPayload {
  error: { code: string; message: string; details?: unknown };
}

/** Carga inicial completa do app (uma única chamada no boot). */
export interface DriverBootstrapPayload {
  profile: DriverProfileConfig;
  carriers: DriverPartnerCarrier[];
  routes: DriverCustomRoute[];
  expenses: DriverExpense[];
  incomes: DriverIncome[];
  maintenances: DriverVehicleMaintenance[];
  activeRouteId: string | null;
  serverTime: string;
}

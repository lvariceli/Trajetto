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
  | 'driver-rotas'
  | 'driver-trajeto'
  | 'driver-entregas'
  | 'driver-financeiro'
  | 'driver-eficiencia'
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
  deliveryCoords?: { lat: number; lng: number };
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
}

export interface DriverProfileConfig {
  name: string;
  cpf: string;
  phone: string;
  cnh: string;
  cnhCategory: string;
  vehicleModel: string;
  plate: string;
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

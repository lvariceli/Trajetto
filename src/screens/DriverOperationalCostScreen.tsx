import React, { useState, useId } from 'react';
import { ActiveTab, Driver, OperationalCostConfig } from '../types';

interface DriverOperationalCostScreenProps {
  onNavigate: (tab: ActiveTab) => void;
  drivers: Driver[];
  onUpdateDrivers: (drivers: Driver[]) => void;
  operationalConfig: OperationalCostConfig;
  onUpdateOperationalConfig: (config: OperationalCostConfig) => void;
}

export const DriverOperationalCostScreen: React.FC<DriverOperationalCostScreenProps> = ({
  onNavigate,
  drivers,
  onUpdateDrivers,
  operationalConfig,
  onUpdateOperationalConfig,
}) => {
  // Navigation sub-tabs inside this screen
  const [activeSubTab, setActiveSubTab] = useState<'motoristas' | 'combustivel' | 'remuneracao' | 'simulador'>('motoristas');
  
  // Search & filter
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'ativo' | 'em_rota' | 'indisponivel'>('todos');
  
  // Driver modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);

  // Form IDs for accessibility
  const idName = useId();
  const idCpf = useId();
  const idPhone = useId();
  const idCnh = useId();
  const idCategory = useId();
  const idVehicleType = useId();
  const idVehicleModel = useId();
  const idPlate = useId();
  const idPixKey = useId();
  const idPixType = useId();
  const idDeliveryFee = useId();
  const idDailyBase = useId();
  const idExtraKm = useId();
  const idFuelType = useId();
  const idConsumption = useId();
  const idMaxDeliveries = useId();
  const idNotes = useId();
  const idSimDriver = useId();

  // Driver form draft state
  const [formData, setFormData] = useState<Partial<Driver>>({
    name: '',
    cpf: '',
    phone: '',
    cnh: '',
    cnhCategory: 'B',
    vehicleType: 'van',
    vehicleModel: '',
    plate: '',
    status: 'ativo',
    pixKey: '',
    pixType: 'cpf',
    deliveryFee: operationalConfig.defaultDeliveryFee,
    dailyBaseFee: operationalConfig.defaultDailyBase,
    extraKmFee: operationalConfig.defaultExtraKmRate,
    fuelType: 'diesel',
    avgConsumptionKmPerLiter: 9.0,
    maxDailyDeliveries: 35,
    totalDeliveriesCompleted: 0,
    rating: 5.0,
    notes: '',
  });

  // Local state for Fuel & Cost configuration
  const [fuelConfigDraft, setFuelConfigDraft] = useState<OperationalCostConfig>(operationalConfig);

  // Simulator state
  const [simStops, setSimStops] = useState<number>(28);
  const [simDistanceKm, setSimDistanceKm] = useState<number>(95);
  const [simSelectedDriverId, setSimSelectedDriverId] = useState<string>(drivers[0]?.id || '');
  const [simIncludeBonus, setSimIncludeBonus] = useState<boolean>(true);

  // Toast notification
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Open modal to add new driver
  const handleOpenNewModal = () => {
    setEditingDriver(null);
    setFormData({
      name: '',
      cpf: '',
      phone: '',
      cnh: '',
      cnhCategory: 'B',
      vehicleType: 'van',
      vehicleModel: '',
      plate: '',
      status: 'ativo',
      pixKey: '',
      pixType: 'cpf',
      deliveryFee: fuelConfigDraft.defaultDeliveryFee,
      dailyBaseFee: fuelConfigDraft.defaultDailyBase,
      extraKmFee: fuelConfigDraft.defaultExtraKmRate,
      fuelType: 'diesel',
      avgConsumptionKmPerLiter: 9.0,
      maxDailyDeliveries: 35,
      totalDeliveriesCompleted: 0,
      rating: 5.0,
      notes: '',
    });
    setIsModalOpen(true);
  };

  // Open modal to edit existing driver
  const handleOpenEditModal = (driver: Driver) => {
    setEditingDriver(driver);
    setFormData({ ...driver });
    setIsModalOpen(true);
  };

  // Save driver (create or update)
  const handleSaveDriver = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.plate) {
      showToast('Por favor, preencha ao menos Nome, Telefone e Placa.');
      return;
    }

    if (editingDriver) {
      // Update
      const updated = drivers.map((d) =>
        d.id === editingDriver.id ? ({ ...d, ...formData } as Driver) : d
      );
      onUpdateDrivers(updated);
      showToast(`Motorista "${formData.name}" atualizado com sucesso!`);
    } else {
      // Create
      const newDriver: Driver = {
        id: `drv-${Date.now()}`,
        name: formData.name || 'Motorista Novo',
        cpf: formData.cpf || '000.000.000-00',
        phone: formData.phone || '',
        cnh: formData.cnh || '00000000000',
        cnhCategory: (formData.cnhCategory as any) || 'B',
        vehicleType: (formData.vehicleType as any) || 'van',
        vehicleModel: formData.vehicleModel || 'Furgão Padrão',
        plate: formData.plate?.toUpperCase() || 'BRA-0000',
        status: (formData.status as any) || 'ativo',
        pixKey: formData.pixKey || '',
        pixType: (formData.pixType as any) || 'cpf',
        deliveryFee: Number(formData.deliveryFee) || fuelConfigDraft.defaultDeliveryFee,
        dailyBaseFee: Number(formData.dailyBaseFee) || fuelConfigDraft.defaultDailyBase,
        extraKmFee: Number(formData.extraKmFee) || fuelConfigDraft.defaultExtraKmRate,
        fuelType: (formData.fuelType as any) || 'diesel',
        avgConsumptionKmPerLiter: Number(formData.avgConsumptionKmPerLiter) || 9.0,
        maxDailyDeliveries: Number(formData.maxDailyDeliveries) || 35,
        totalDeliveriesCompleted: 0,
        rating: 5.0,
        notes: formData.notes || '',
      };
      onUpdateDrivers([newDriver, ...drivers]);
      showToast(`Motorista "${newDriver.name}" cadastrado com sucesso!`);
    }
    setIsModalOpen(false);
  };

  // Delete driver
  const handleDeleteDriver = (id: string, name: string) => {
    if (window.confirm(`Tem certeza que deseja remover o motorista "${name}"?`)) {
      onUpdateDrivers(drivers.filter((d) => d.id !== id));
      showToast(`Motorista "${name}" removido.`);
    }
  };

  // Quick toggle status
  const handleToggleStatus = (id: string) => {
    const updated = drivers.map((d) => {
      if (d.id === id) {
        const nextStatus = d.status === 'ativo' ? 'indisponivel' : 'ativo';
        return { ...d, status: nextStatus } as Driver;
      }
      return d;
    });
    onUpdateDrivers(updated);
  };

  // Save fuel and operational settings
  const handleSaveOperationalConfig = () => {
    onUpdateOperationalConfig({
      ...fuelConfigDraft,
      lastFuelUpdated: `Atualizado agora (${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })})`,
    });
    showToast('Tabelas de combustível e valores por entrega salvas!');
  };

  // Filtered drivers
  const filteredDrivers = drivers.filter((d) => {
    const matchesSearch =
      d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.plate.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.vehicleModel.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.cpf.includes(searchTerm);
    const matchesStatus =
      statusFilter === 'todos' || d.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Simulator calculation
  const simDriver = drivers.find((d) => d.id === simSelectedDriverId) || drivers[0];
  const simFuelPrice = simDriver
    ? fuelConfigDraft.fuelPrices[simDriver.fuelType]
    : fuelConfigDraft.fuelPrices.diesel;
  const simFuelUsedLiters =
    simDriver && simDriver.avgConsumptionKmPerLiter > 0
      ? simDistanceKm / simDriver.avgConsumptionKmPerLiter
      : 0;
  const simEstimatedFuelCost = simFuelUsedLiters * simFuelPrice;
  const simDeliveryEarnings = simStops * (simDriver?.deliveryFee || fuelConfigDraft.defaultDeliveryFee);
  const simDailyBaseEarnings = simDriver?.dailyBaseFee || 0;
  const simExtraKmEarnings =
    simDistanceKm > 60
      ? (simDistanceKm - 60) * (simDriver?.extraKmFee || fuelConfigDraft.defaultExtraKmRate)
      : 0;
  const simBonusEarnings = simIncludeBonus ? fuelConfigDraft.bonusOnTimeRate : 0;
  const simTotalDriverPayout =
    simDeliveryEarnings + simDailyBaseEarnings + simExtraKmEarnings + simBonusEarnings;
  const simCompanyTotalCost = simTotalDriverPayout + simEstimatedFuelCost;
  const simCostPerDelivery = simStops > 0 ? simCompanyTotalCost / simStops : 0;

  return (
    <div className="flex flex-col w-full px-gutter-mobile gap-space-md max-w-5xl mx-auto pb-32 pt-2" id="driver-cost-management-screen">
      {/* Top Breadcrumb & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-space-xs">
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 text-on-surface-variant font-label-sm text-label-sm">
            <button 
              onClick={() => onNavigate('dashboard')} 
              className="hover:text-primary transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[15px]">home</span>
              Início
            </button>
            <span>/</span>
            <span className="text-secondary font-semibold">Operação &amp; Frota</span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface font-bold mt-0.5 flex items-center gap-2">
            <span>Motoristas &amp; Custos Operacionais</span>
          </h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Gerencie o cadastro de motoristas, valores de combustível e tarifas de repasse por entrega.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleOpenNewModal}
            className="h-11 px-4 rounded-xl bg-primary text-on-primary font-headline-md text-headline-md font-bold flex items-center gap-2 shadow-md hover:brightness-110 active:scale-95 transition-all"
            id="btn-add-new-driver"
          >
            <span className="material-symbols-outlined text-[20px]">person_add</span>
            <span>Cadastrar Motorista</span>
          </button>
        </div>
      </div>

      {/* KPI Highlights Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3.5 rounded-xl bg-surface-container border border-outline-variant/15 flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="font-label-sm text-label-sm">Motoristas Ativos</span>
            <span className="material-symbols-outlined text-[18px] text-primary">badge</span>
          </div>
          <div className="mt-2">
            <div className="font-telemetry-num text-telemetry-num font-extrabold text-on-surface">
              {drivers.filter((d) => d.status === 'ativo' || d.status === 'em_rota').length}
              <span className="text-sm font-normal text-outline ml-1">/ {drivers.length}</span>
            </div>
            <div className="text-label-sm text-secondary flex items-center gap-1 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
              {drivers.filter((d) => d.status === 'em_rota').length} em rota agora
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-surface-container border border-outline-variant/15 flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="font-label-sm text-label-sm">Preço Ref. Diesel</span>
            <span className="material-symbols-outlined text-[18px] text-tertiary">local_gas_station</span>
          </div>
          <div className="mt-2">
            <div className="font-telemetry-num text-telemetry-num font-extrabold text-on-surface">
              R$ {fuelConfigDraft.fuelPrices.diesel.toFixed(2)}
              <span className="text-xs font-normal text-outline ml-1">/ litro</span>
            </div>
            <div className="text-label-sm text-outline truncate mt-0.5">Gasolina R$ {fuelConfigDraft.fuelPrices.gasolina.toFixed(2)}</div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-surface-container border border-outline-variant/15 flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="font-label-sm text-label-sm">Taxa Média / Parada</span>
            <span className="material-symbols-outlined text-[18px] text-secondary">payments</span>
          </div>
          <div className="mt-2">
            <div className="font-telemetry-num text-telemetry-num font-extrabold text-secondary">
              R$ {fuelConfigDraft.defaultDeliveryFee.toFixed(2)}
            </div>
            <div className="text-label-sm text-outline mt-0.5">+ Diária R$ {fuelConfigDraft.defaultDailyBase.toFixed(0)}</div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-surface-container border border-outline-variant/15 flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="font-label-sm text-label-sm">Custo Médio / Km</span>
            <span className="material-symbols-outlined text-[18px] text-primary-fixed">speed</span>
          </div>
          <div className="mt-2">
            <div className="font-telemetry-num text-telemetry-num font-extrabold text-on-surface">
              R${' '}
              {(
                fuelConfigDraft.fuelPrices.diesel / 9.0
              ).toFixed(2)}
              <span className="text-xs font-normal text-outline ml-1">/ km</span>
            </div>
            <div className="text-label-sm text-outline mt-0.5">Base frotas Van (9.0 km/l)</div>
          </div>
        </div>
      </div>

      {/* Segmented Control Tabs */}
      <div className="flex p-1 bg-surface-container-high rounded-xl border border-outline-variant/20 overflow-x-auto">
        <button
          onClick={() => setActiveSubTab('motoristas')}
          className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-lg font-label-md text-label-md font-semibold transition-all flex items-center justify-center gap-1.5 ${
            activeSubTab === 'motoristas'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
          id="tab-sub-motoristas"
        >
          <span className="material-symbols-outlined text-[18px]">group</span>
          <span>Motoristas ({drivers.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('combustivel')}
          className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-lg font-label-md text-label-md font-semibold transition-all flex items-center justify-center gap-1.5 ${
            activeSubTab === 'combustivel'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
          id="tab-sub-combustivel"
        >
          <span className="material-symbols-outlined text-[18px]">local_gas_station</span>
          <span>Preço Combustível</span>
        </button>

        <button
          onClick={() => setActiveSubTab('remuneracao')}
          className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-lg font-label-md text-label-md font-semibold transition-all flex items-center justify-center gap-1.5 ${
            activeSubTab === 'remuneracao'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
          id="tab-sub-remuneracao"
        >
          <span className="material-symbols-outlined text-[18px]">attach_money</span>
          <span>Valor por Entrega</span>
        </button>

        <button
          onClick={() => setActiveSubTab('simulador')}
          className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-lg font-label-md text-label-md font-semibold transition-all flex items-center justify-center gap-1.5 ${
            activeSubTab === 'simulador'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
          id="tab-sub-simulador"
        >
          <span className="material-symbols-outlined text-[18px]">calculate</span>
          <span>Simulador de Rota</span>
        </button>
      </div>

      {/* SUBTAB 1: MOTORISTAS LIST & MANAGEMENT */}
      {activeSubTab === 'motoristas' && (
        <div className="flex flex-col gap-space-sm">
          {/* Search and Filters Bar */}
          <div className="flex flex-col sm:flex-row gap-2 justify-between items-center bg-surface-container p-3 rounded-xl border border-outline-variant/15">
            <div className="relative w-full sm:w-80">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[20px]">
                search
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nome, placa ou CNH..."
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-2.5 text-outline hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 w-full sm:w-auto overflow-x-auto">
              {(['todos', 'ativo', 'em_rota', 'indisponivel'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg font-label-sm text-label-sm capitalize transition-colors shrink-0 ${
                    statusFilter === st
                      ? 'bg-primary-container text-on-primary-container font-bold'
                      : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {st === 'todos' ? 'Todos' : st.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Drivers Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredDrivers.map((driver) => {
              const fuelCostPerKm =
                driver.avgConsumptionKmPerLiter > 0
                  ? fuelConfigDraft.fuelPrices[driver.fuelType] / driver.avgConsumptionKmPerLiter
                  : 0;

              return (
                <div
                  key={driver.id}
                  className="p-4 rounded-2xl bg-surface-container hover:bg-surface-container-high/60 transition-all border border-outline-variant/15 shadow-sm flex flex-col justify-between gap-3 relative group"
                  id={`driver-card-${driver.id}`}
                >
                  {/* Top: Name, Status and Actions */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-full bg-primary/15 text-primary-fixed font-bold font-headline-md flex items-center justify-center shrink-0 border border-primary/20">
                        {driver.name
                          .split(' ')
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join('')}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-headline-md text-headline-md text-on-surface font-bold truncate">
                            {driver.name}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-full text-label-sm font-semibold shrink-0 ${
                              driver.status === 'ativo'
                                ? 'bg-secondary/15 text-secondary'
                                : driver.status === 'em_rota'
                                ? 'bg-primary-container text-on-primary-container animate-pulse'
                                : 'bg-outline-variant/20 text-outline'
                            }`}
                          >
                            {driver.status === 'ativo'
                              ? 'Ativo'
                              : driver.status === 'em_rota'
                              ? 'Em Rota'
                              : 'Indisponível'}
                          </span>
                        </div>
                        <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
                          CNH {driver.cnh} • Categoria {driver.cnhCategory}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleOpenEditModal(driver)}
                        className="w-8 h-8 rounded-lg bg-surface-container-highest hover:bg-primary-container hover:text-on-primary-container flex items-center justify-center text-on-surface-variant transition-colors"
                        title="Editar Motorista"
                      >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                      <button
                        onClick={() => handleDeleteDriver(driver.id, driver.name)}
                        className="w-8 h-8 rounded-lg bg-surface-container-highest hover:bg-error/20 hover:text-error flex items-center justify-center text-on-surface-variant transition-colors"
                        title="Excluir Motorista"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </div>

                  {/* Vehicle & Operational Info */}
                  <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-surface-container-lowest/80 border border-outline-variant/10 text-body-sm">
                    <div>
                      <span className="text-outline block text-label-sm">Veículo &amp; Placa</span>
                      <span className="font-semibold text-on-surface truncate block">
                        {driver.vehicleModel}
                      </span>
                      <span className="font-mono text-label-sm font-bold text-primary-fixed">
                        {driver.plate}
                      </span>
                    </div>

                    <div>
                      <span className="text-outline block text-label-sm">Combustível &amp; Consumo</span>
                      <span className="font-semibold text-on-surface capitalize block">
                        {driver.fuelType} • {driver.avgConsumptionKmPerLiter} km/l
                      </span>
                      <span className="text-label-sm text-outline">
                        Custo: R$ {fuelCostPerKm.toFixed(2)} / km
                      </span>
                    </div>
                  </div>

                  {/* Financial Values (Rates) */}
                  <div className="flex items-center justify-between border-t border-outline-variant/15 pt-2.5 text-label-sm">
                    <div className="flex flex-col">
                      <span className="text-outline">Por Entrega</span>
                      <span className="font-headline-md text-headline-md font-extrabold text-secondary">
                        R$ {driver.deliveryFee.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex flex-col text-center">
                      <span className="text-outline">Diária Fixa</span>
                      <span className="font-label-lg text-label-lg font-bold text-on-surface">
                        R$ {driver.dailyBaseFee.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex flex-col text-right">
                      <span className="text-outline">Km Excedente</span>
                      <span className="font-label-lg text-label-lg font-bold text-on-surface">
                        R$ {driver.extraKmFee.toFixed(2)}/km
                      </span>
                    </div>
                  </div>

                  {/* Bottom Quick Contact & Actions */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <a
                      href={`https://wa.me/55${driver.phone.replace(/\D/g, '')}?text=Ol%C3%A1%20${encodeURIComponent(
                        driver.name
                      )},%20aqui%20%C3%A9%20do%20despacho%20RotaSmart.`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-secondary/15 text-secondary hover:bg-secondary/25 font-label-sm text-label-sm font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">chat</span>
                      <span>WhatsApp ({driver.phone})</span>
                    </a>

                    <button
                      onClick={() => handleToggleStatus(driver.id)}
                      className={`px-3 py-1.5 rounded-lg font-label-sm text-label-sm font-semibold transition-colors ${
                        driver.status === 'ativo'
                          ? 'bg-surface-container-high text-on-surface-variant hover:text-error'
                          : 'bg-primary-container text-on-primary-container'
                      }`}
                    >
                      {driver.status === 'ativo' ? 'Pausar Motorista' : 'Ativar Motorista'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredDrivers.length === 0 && (
            <div className="p-8 text-center rounded-2xl bg-surface-container border border-outline-variant/15 flex flex-col items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[40px] text-outline">search_off</span>
              <p className="font-headline-md text-headline-md text-on-surface font-semibold">
                Nenhum motorista encontrado
              </p>
              <p className="font-body-sm text-body-sm text-on-surface-variant max-w-md">
                Tente alterar os filtros ou clique no botão acima para cadastrar um novo motorista.
              </p>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: FUEL COST CONFIGURATION */}
      {activeSubTab === 'combustivel' && (
        <div className="flex flex-col gap-space-md">
          <div className="p-space-md rounded-2xl bg-surface-container border border-outline-variant/15 flex flex-col gap-space-sm shadow-sm">
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant/15">
              <div className="flex items-center gap-2 text-primary">
                <span className="material-symbols-outlined text-[24px]">local_gas_station</span>
                <div>
                  <h2 className="font-headline-md text-headline-md text-on-surface font-bold">
                    Tabela de Preços de Combustível (R$/Litro)
                  </h2>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Estes valores alimentam o cálculo automático de custo de viagem e reembolso do motorista.
                  </p>
                </div>
              </div>
              <span className="font-label-sm text-label-sm text-outline hidden sm:block">
                {fuelConfigDraft.lastFuelUpdated}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2">
              {/* Diesel S10 */}
              <div className="p-3.5 rounded-xl bg-surface-container-high border border-outline-variant/20 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-label-lg text-label-lg font-bold text-on-surface">Diesel S10</span>
                  <span className="px-2 py-0.5 rounded bg-primary/20 text-primary-fixed text-label-sm font-semibold">Vans / VUC</span>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="font-headline-md text-headline-md text-outline font-bold">R$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={fuelConfigDraft.fuelPrices.diesel}
                    onChange={(e) =>
                      setFuelConfigDraft({
                        ...fuelConfigDraft,
                        fuelPrices: { ...fuelConfigDraft.fuelPrices, diesel: parseFloat(e.target.value) || 0 },
                      })
                    }
                    className="w-full h-11 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-telemetry-num text-telemetry-num font-bold border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <span className="text-label-sm text-outline">Consumo padrão: ~8.8 km/l</span>
              </div>

              {/* Gasolina Comum */}
              <div className="p-3.5 rounded-xl bg-surface-container-high border border-outline-variant/20 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-label-lg text-label-lg font-bold text-on-surface">Gasolina</span>
                  <span className="px-2 py-0.5 rounded bg-secondary/20 text-secondary text-label-sm font-semibold">Motos / Carros</span>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="font-headline-md text-headline-md text-outline font-bold">R$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={fuelConfigDraft.fuelPrices.gasolina}
                    onChange={(e) =>
                      setFuelConfigDraft({
                        ...fuelConfigDraft,
                        fuelPrices: { ...fuelConfigDraft.fuelPrices, gasolina: parseFloat(e.target.value) || 0 },
                      })
                    }
                    className="w-full h-11 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-telemetry-num text-telemetry-num font-bold border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <span className="text-label-sm text-outline">Consumo padrão: ~11.5 km/l</span>
              </div>

              {/* Etanol */}
              <div className="p-3.5 rounded-xl bg-surface-container-high border border-outline-variant/20 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-label-lg text-label-lg font-bold text-on-surface">Etanol</span>
                  <span className="px-2 py-0.5 rounded bg-secondary/20 text-secondary text-label-sm font-semibold">Flex / Fiorino</span>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="font-headline-md text-headline-md text-outline font-bold">R$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={fuelConfigDraft.fuelPrices.etanol}
                    onChange={(e) =>
                      setFuelConfigDraft({
                        ...fuelConfigDraft,
                        fuelPrices: { ...fuelConfigDraft.fuelPrices, etanol: parseFloat(e.target.value) || 0 },
                      })
                    }
                    className="w-full h-11 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-telemetry-num text-telemetry-num font-bold border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <span className="text-label-sm text-outline">Consumo padrão: ~8.0 km/l</span>
              </div>

              {/* GNV */}
              <div className="p-3.5 rounded-xl bg-surface-container-high border border-outline-variant/20 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-label-lg text-label-lg font-bold text-on-surface">GNV (m³)</span>
                  <span className="px-2 py-0.5 rounded bg-outline-variant/30 text-on-surface text-label-sm font-semibold">Gás Natural</span>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="font-headline-md text-headline-md text-outline font-bold">R$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={fuelConfigDraft.fuelPrices.gnv}
                    onChange={(e) =>
                      setFuelConfigDraft({
                        ...fuelConfigDraft,
                        fuelPrices: { ...fuelConfigDraft.fuelPrices, gnv: parseFloat(e.target.value) || 0 },
                      })
                    }
                    className="w-full h-11 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-telemetry-num text-telemetry-num font-bold border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <span className="text-label-sm text-outline">Consumo padrão: ~13.0 km/m³</span>
              </div>
            </div>

            <div className="mt-4 p-4 rounded-xl bg-surface-container-high/60 border border-outline-variant/10 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-secondary/15 text-secondary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">local_shipping</span>
                </div>
                <div>
                  <div className="font-label-lg text-label-lg text-on-surface font-bold">
                    Repasse / Reembolso de Combustível pela Empresa
                  </div>
                  <div className="font-body-sm text-body-sm text-on-surface-variant">
                    Porcentagem de reembolso de combustível nos relatórios de fechamento diário do motorista.
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={fuelConfigDraft.fuelSubsidyPercent}
                  onChange={(e) =>
                    setFuelConfigDraft({
                      ...fuelConfigDraft,
                      fuelSubsidyPercent: parseInt(e.target.value) || 100,
                    })
                  }
                  className="w-20 h-10 px-3 rounded-lg bg-surface-container-lowest text-center font-bold text-on-surface border border-outline-variant/20"
                />
                <span className="font-headline-md text-headline-md text-on-surface">%</span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={handleSaveOperationalConfig}
                className="h-11 px-5 rounded-xl bg-primary text-on-primary font-headline-md text-headline-md font-bold shadow-md hover:brightness-110 active:scale-95 transition-all flex items-center gap-2"
                id="btn-save-fuel-config"
              >
                <span className="material-symbols-outlined text-[20px]">save</span>
                <span>Salvar Valores de Combustível</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: DELIVERY RATES & REPASS RULES */}
      {activeSubTab === 'remuneracao' && (
        <div className="flex flex-col gap-space-md">
          <div className="p-space-md rounded-2xl bg-surface-container border border-outline-variant/15 flex flex-col gap-space-sm shadow-sm">
            <div className="flex items-center gap-2 text-secondary pb-2 border-b border-outline-variant/15">
              <span className="material-symbols-outlined text-[24px]">payments</span>
              <div>
                <h2 className="font-headline-md text-headline-md text-on-surface font-bold">
                  Parâmetros de Valor por Entrega &amp; Diárias
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Defina os valores padrão aplicados quando um motorista não possui taxa contratual customizada.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 pt-2">
              {/* Valor por Entrega Padrão */}
              <div className="p-4 rounded-xl bg-surface-container-high border border-outline-variant/20 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-label-lg text-label-lg font-bold text-on-surface">Valor por Entrega (Parada)</span>
                    <span className="material-symbols-outlined text-[18px] text-secondary">task_alt</span>
                  </div>
                  <p className="text-body-sm text-outline mt-1">
                    Valor líquido repassado por pacote entregue com comprovante válido.
                  </p>
                </div>
                <div className="flex items-center gap-2 mt-4">
                  <span className="font-headline-md text-headline-md text-outline font-bold">R$</span>
                  <input
                    type="number"
                    step="0.10"
                    min="0"
                    value={fuelConfigDraft.defaultDeliveryFee}
                    onChange={(e) =>
                      setFuelConfigDraft({
                        ...fuelConfigDraft,
                        defaultDeliveryFee: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full h-11 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-telemetry-num text-telemetry-num font-bold border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-secondary"
                  />
                </div>
              </div>

              {/* Diária Base Fixa */}
              <div className="p-4 rounded-xl bg-surface-container-high border border-outline-variant/20 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-label-lg text-label-lg font-bold text-on-surface">Diária Base Garantida</span>
                    <span className="material-symbols-outlined text-[18px] text-primary">calendar_today</span>
                  </div>
                  <p className="text-body-sm text-outline mt-1">
                    Valor fixo de saída do motorista do Centro de Distribuição.
                  </p>
                </div>
                <div className="flex items-center gap-2 mt-4">
                  <span className="font-headline-md text-headline-md text-outline font-bold">R$</span>
                  <input
                    type="number"
                    step="5.00"
                    min="0"
                    value={fuelConfigDraft.defaultDailyBase}
                    onChange={(e) =>
                      setFuelConfigDraft({
                        ...fuelConfigDraft,
                        defaultDailyBase: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full h-11 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-telemetry-num text-telemetry-num font-bold border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              {/* Adicional KM Excedente */}
              <div className="p-4 rounded-xl bg-surface-container-high border border-outline-variant/20 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-label-lg text-label-lg font-bold text-on-surface">Km Excedente (&gt;60 km)</span>
                    <span className="material-symbols-outlined text-[18px] text-tertiary">add_road</span>
                  </div>
                  <p className="text-body-sm text-outline mt-1">
                    Pago por quilômetro rodado além do raio base estipulado na rota.
                  </p>
                </div>
                <div className="flex items-center gap-2 mt-4">
                  <span className="font-headline-md text-headline-md text-outline font-bold">R$</span>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={fuelConfigDraft.defaultExtraKmRate}
                    onChange={(e) =>
                      setFuelConfigDraft({
                        ...fuelConfigDraft,
                        defaultExtraKmRate: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full h-11 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-telemetry-num text-telemetry-num font-bold border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              {/* Bônus 100% Pontualidade */}
              <div className="p-4 rounded-xl bg-surface-container-high border border-outline-variant/20 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-label-lg text-label-lg font-bold text-on-surface">Bônus SLA 100% no Prazo</span>
                    <span className="material-symbols-outlined text-[18px] text-secondary">military_tech</span>
                  </div>
                  <p className="text-body-sm text-outline mt-1">
                    Gratificação caso todas as janelas horárias da rota sejam cumpridas.
                  </p>
                </div>
                <div className="flex items-center gap-2 mt-4">
                  <span className="font-headline-md text-headline-md text-outline font-bold">R$</span>
                  <input
                    type="number"
                    step="5.00"
                    min="0"
                    value={fuelConfigDraft.bonusOnTimeRate}
                    onChange={(e) =>
                      setFuelConfigDraft({
                        ...fuelConfigDraft,
                        bonusOnTimeRate: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full h-11 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-telemetry-num text-telemetry-num font-bold border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              {/* Taxa Insucesso / Devolução */}
              <div className="p-4 rounded-xl bg-surface-container-high border border-outline-variant/20 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-label-lg text-label-lg font-bold text-on-surface">Taxa Tentativa Infrutífera</span>
                    <span className="material-symbols-outlined text-[18px] text-error">assignment_return</span>
                  </div>
                  <p className="text-body-sm text-outline mt-1">
                    Compensação por deslocamento até cliente ausente com registro fotográfico.
                  </p>
                </div>
                <div className="flex items-center gap-2 mt-4">
                  <span className="font-headline-md text-headline-md text-outline font-bold">R$</span>
                  <input
                    type="number"
                    step="0.50"
                    min="0"
                    value={fuelConfigDraft.failureReturnFee}
                    onChange={(e) =>
                      setFuelConfigDraft({
                        ...fuelConfigDraft,
                        failureReturnFee: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full h-11 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-telemetry-num text-telemetry-num font-bold border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3">
              <button
                onClick={handleSaveOperationalConfig}
                className="h-11 px-5 rounded-xl bg-primary text-on-primary font-headline-md text-headline-md font-bold shadow-md hover:brightness-110 active:scale-95 transition-all flex items-center gap-2"
                id="btn-save-delivery-rates"
              >
                <span className="material-symbols-outlined text-[20px]">check_circle</span>
                <span>Salvar Tabela de Repasse</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: INTERACTIVE ROUTE & PAYOUT SIMULATOR */}
      {activeSubTab === 'simulador' && (
        <div className="flex flex-col gap-space-md">
          <div className="p-space-md rounded-2xl bg-surface-container border border-outline-variant/15 flex flex-col gap-space-sm shadow-sm">
            <div className="flex items-center gap-2 text-primary pb-2 border-b border-outline-variant/15">
              <span className="material-symbols-outlined text-[24px]">calculate</span>
              <div>
                <h2 className="font-headline-md text-headline-md text-on-surface font-bold">
                  Simulador de Custos e Ganhos da Rota
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Teste cenários operacionais em tempo real: veja quanto o motorista recebe e o custo de combustível da viagem.
                </p>
              </div>
            </div>

            {/* Simulator Controls */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {/* Motorista Selecionado */}
              <div className="p-3.5 rounded-xl bg-surface-container-high border border-outline-variant/15">
                <label htmlFor={idSimDriver} className="font-label-sm text-label-sm text-outline block mb-1">
                  Selecionar Motorista &amp; Veículo
                </label>
                <select
                  id={idSimDriver}
                  value={simSelectedDriverId}
                  onChange={(e) => setSimSelectedDriverId(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-body-md border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.vehicleModel} - {d.avgConsumptionKmPerLiter} km/l {d.fuelType})
                    </option>
                  ))}
                </select>
                {simDriver && (
                  <div className="mt-2 text-label-sm text-on-surface-variant">
                    Taxa contratual: <span className="font-bold text-secondary">R$ {simDriver.deliveryFee.toFixed(2)}</span> / entrega + diária <span className="font-bold">R$ {simDriver.dailyBaseFee.toFixed(2)}</span>
                  </div>
                )}
              </div>

              {/* Slider Entregas */}
              <div className="p-3.5 rounded-xl bg-surface-container-high border border-outline-variant/15 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <label htmlFor="range-sim-stops" className="font-label-sm text-label-sm text-outline">
                    Entregas na Rota (Paradas)
                  </label>
                  <span className="font-headline-md text-headline-md font-extrabold text-primary">
                    {simStops} paradas
                  </span>
                </div>
                <input
                  id="range-sim-stops"
                  type="range"
                  min="5"
                  max="60"
                  value={simStops}
                  onChange={(e) => setSimStops(parseInt(e.target.value))}
                  className="w-full accent-primary mt-3 cursor-pointer"
                />
                <div className="flex justify-between text-label-sm text-outline mt-1">
                  <span>5 mín</span>
                  <span>30 média</span>
                  <span>60 máx</span>
                </div>
              </div>

              {/* Slider Quilometragem */}
              <div className="p-3.5 rounded-xl bg-surface-container-high border border-outline-variant/15 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <label htmlFor="range-sim-distance" className="font-label-sm text-label-sm text-outline">
                    Distância Total Percorrida
                  </label>
                  <span className="font-headline-md text-headline-md font-extrabold text-secondary">
                    {simDistanceKm} km
                  </span>
                </div>
                <input
                  id="range-sim-distance"
                  type="range"
                  min="10"
                  max="250"
                  value={simDistanceKm}
                  onChange={(e) => setSimDistanceKm(parseInt(e.target.value))}
                  className="w-full accent-secondary mt-3 cursor-pointer"
                />
                <div className="flex justify-between text-label-sm text-outline mt-1">
                  <span>10 km</span>
                  <span>100 km</span>
                  <span>250 km</span>
                </div>
              </div>
            </div>

            {/* Simulator Bonus Toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container-high border border-outline-variant/10">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[20px]">military_tech</span>
                <div>
                  <span className="font-label-md text-label-md text-on-surface font-semibold">
                    Incluir Bônus de Pontualidade 100% no Prazo (+R$ {fuelConfigDraft.bonusOnTimeRate.toFixed(2)})
                  </span>
                  <span className="text-body-sm text-outline block">
                    Simular cumprimento rigoroso de todas as janelas horárias da rota.
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={simIncludeBonus}
                onChange={(e) => setSimIncludeBonus(e.target.checked)}
                className="w-5 h-5 accent-secondary rounded cursor-pointer"
              />
            </div>

            {/* Results Grid Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {/* Box 1: Payout ao Motorista */}
              <div className="p-4 rounded-2xl bg-secondary/10 border border-secondary/25 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-secondary">
                    <span className="font-label-lg text-label-lg font-bold uppercase tracking-wider">
                      Repasse Total ao Motorista
                    </span>
                    <span className="material-symbols-outlined text-[24px]">account_balance_wallet</span>
                  </div>
                  <div className="font-telemetry-num text-[32px] font-black text-on-surface mt-2">
                    R$ {simTotalDriverPayout.toFixed(2)}
                  </div>
                </div>

                <div className="space-y-1.5 pt-3 border-t border-secondary/20 text-body-sm">
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">
                      {simStops} entregas × R$ {(simDriver?.deliveryFee || fuelConfigDraft.defaultDeliveryFee).toFixed(2)}:
                    </span>
                    <span className="font-semibold text-on-surface">R$ {simDeliveryEarnings.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Diária base garantida:</span>
                    <span className="font-semibold text-on-surface">R$ {simDailyBaseEarnings.toFixed(2)}</span>
                  </div>
                  {simExtraKmEarnings > 0 && (
                    <div className="flex justify-between text-tertiary">
                      <span>Adicional Km ({simDistanceKm - 60}km excedentes):</span>
                      <span className="font-semibold">+ R$ {simExtraKmEarnings.toFixed(2)}</span>
                    </div>
                  )}
                  {simIncludeBonus && (
                    <div className="flex justify-between text-secondary font-semibold">
                      <span>Bônus de Pontualidade 100%:</span>
                      <span>+ R$ {simBonusEarnings.toFixed(2)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Box 2: Custo do Combustível & Empresa */}
              <div className="p-4 rounded-2xl bg-surface-container-high border border-outline-variant/20 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-on-surface-variant">
                    <span className="font-label-lg text-label-lg font-bold uppercase tracking-wider">
                      Combustível Estimado
                    </span>
                    <span className="material-symbols-outlined text-[24px] text-tertiary">local_gas_station</span>
                  </div>
                  <div className="font-telemetry-num text-[32px] font-black text-tertiary mt-2">
                    R$ {simEstimatedFuelCost.toFixed(2)}
                  </div>
                </div>

                <div className="space-y-1.5 pt-3 border-t border-outline-variant/20 text-body-sm">
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Litros consumidos:</span>
                    <span className="font-semibold text-on-surface">{simFuelUsedLiters.toFixed(1)} L</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Preço do litro ({simDriver?.fuelType}):</span>
                    <span className="font-semibold text-on-surface">R$ {simFuelPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-outline">
                    <span>Consumo veículo:</span>
                    <span>{simDriver?.avgConsumptionKmPerLiter} km/l</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-outline-variant/15 font-bold text-on-surface">
                    <span>Custo Total Operacional da Rota:</span>
                    <span className="text-primary-fixed">R$ {simCompanyTotalCost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-label-sm text-outline">
                    <span>Custo Médio Real por Entrega:</span>
                    <span className="font-semibold text-secondary">R$ {simCostPerDelivery.toFixed(2)} / parada</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CADASTRO / EDIÇÃO DE MOTORISTA */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in">
          <div className="bg-surface-container rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-outline-variant/30 max-h-[90vh] overflow-y-auto flex flex-col gap-4">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/20">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">
                    {editingDriver ? 'edit' : 'person_add'}
                  </span>
                </div>
                <div>
                  <h3 className="font-headline-md text-headline-md text-on-surface font-bold">
                    {editingDriver ? 'Editar Motorista' : 'Cadastrar Novo Motorista'}
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Preencha os dados cadastrais, veículo e tarifas operacionais.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-surface-container-highest flex items-center justify-center text-outline hover:text-on-surface transition-colors"
              >
                <span className="material-symbols-outlined text-[22px]">close</span>
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveDriver} className="flex flex-col gap-4">
              {/* Seção 1: Dados Pessoais & Contato */}
              <div>
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary font-bold block mb-2">
                  1. Dados Pessoais &amp; Documentos
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor={idName} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                      Nome Completo *
                    </label>
                    <input
                      id={idName}
                      type="text"
                      required
                      placeholder="Ex: Carlos Eduardo Silva"
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label htmlFor={idCpf} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                      CPF
                    </label>
                    <input
                      id={idCpf}
                      type="text"
                      placeholder="000.000.000-00"
                      value={formData.cpf || ''}
                      onChange={(e) => setFormData({ ...formData, cpf: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label htmlFor={idPhone} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                      Telefone / WhatsApp *
                    </label>
                    <input
                      id={idPhone}
                      type="text"
                      required
                      placeholder="(11) 98765-4321"
                      value={formData.phone || ''}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor={idCnh} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                        Nº CNH
                      </label>
                      <input
                        id={idCnh}
                        type="text"
                        placeholder="19847291023"
                        value={formData.cnh || ''}
                        onChange={(e) => setFormData({ ...formData, cnh: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <div>
                      <label htmlFor={idCategory} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                        Cat. CNH
                      </label>
                      <select
                        id={idCategory}
                        value={formData.cnhCategory || 'B'}
                        onChange={(e) => setFormData({ ...formData, cnhCategory: e.target.value as any })}
                        className="w-full h-10 px-2 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="A">A (Moto)</option>
                        <option value="B">B (Carro/Van leve)</option>
                        <option value="C">C (Caminhão leve)</option>
                        <option value="D">D (Van passageiro/Carga)</option>
                        <option value="E">E (Articulado)</option>
                        <option value="AB">AB (Moto + Carro)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Seção 2: Veículo & Placa */}
              <div>
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary font-bold block mb-2">
                  2. Veículo Vinculado
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor={idVehicleType} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                      Tipo de Veículo
                    </label>
                    <select
                      id={idVehicleType}
                      value={formData.vehicleType || 'van'}
                      onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value as any })}
                      className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="moto">Moto Express</option>
                      <option value="carro">Carro / Fiorino</option>
                      <option value="van">Van Furgão</option>
                      <option value="vuc">VUC (Carga Urbana)</option>
                      <option value="caminhao">Caminhão Médio</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor={idVehicleModel} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                      Modelo do Veículo
                    </label>
                    <input
                      id={idVehicleModel}
                      type="text"
                      placeholder="Ex: Sprinter 416 CDI"
                      value={formData.vehicleModel || ''}
                      onChange={(e) => setFormData({ ...formData, vehicleModel: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label htmlFor={idPlate} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                      Placa do Veículo *
                    </label>
                    <input
                      id={idPlate}
                      type="text"
                      required
                      placeholder="BRA-9X22"
                      value={formData.plate || ''}
                      onChange={(e) => setFormData({ ...formData, plate: e.target.value.toUpperCase() })}
                      className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-mono font-bold border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary uppercase"
                    />
                  </div>
                </div>
              </div>

              {/* Seção 3: Combustível e Consumo */}
              <div>
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary font-bold block mb-2">
                  3. Combustível &amp; Eficiência
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor={idFuelType} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                      Combustível Principal
                    </label>
                    <select
                      id={idFuelType}
                      value={formData.fuelType || 'diesel'}
                      onChange={(e) => setFormData({ ...formData, fuelType: e.target.value as any })}
                      className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="diesel">Diesel S10 (R$ {fuelConfigDraft.fuelPrices.diesel.toFixed(2)})</option>
                      <option value="gasolina">Gasolina Comum (R$ {fuelConfigDraft.fuelPrices.gasolina.toFixed(2)})</option>
                      <option value="etanol">Etanol (R$ {fuelConfigDraft.fuelPrices.etanol.toFixed(2)})</option>
                      <option value="gnv">GNV (R$ {fuelConfigDraft.fuelPrices.gnv.toFixed(2)})</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor={idConsumption} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                      Consumo Médio (Km/L)
                    </label>
                    <input
                      id={idConsumption}
                      type="number"
                      step="0.1"
                      min="1"
                      value={formData.avgConsumptionKmPerLiter || 9.0}
                      onChange={(e) => setFormData({ ...formData, avgConsumptionKmPerLiter: parseFloat(e.target.value) || 0 })}
                      className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
              </div>

              {/* Seção 4: Valores Contratuais e Pagamento */}
              <div>
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-bold block mb-2">
                  4. Tarifas de Repasse &amp; Pagamento PIX
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor={idDeliveryFee} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                      Valor por Entrega (R$)
                    </label>
                    <input
                      id={idDeliveryFee}
                      type="number"
                      step="0.1"
                      min="0"
                      value={formData.deliveryFee || 8.5}
                      onChange={(e) => setFormData({ ...formData, deliveryFee: parseFloat(e.target.value) || 0 })}
                      className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-bold text-secondary border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-secondary"
                    />
                  </div>

                  <div>
                    <label htmlFor={idDailyBase} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                      Diária Fixa Base (R$)
                    </label>
                    <input
                      id={idDailyBase}
                      type="number"
                      step="1"
                      min="0"
                      value={formData.dailyBaseFee || 120}
                      onChange={(e) => setFormData({ ...formData, dailyBaseFee: parseFloat(e.target.value) || 0 })}
                      className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-bold border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label htmlFor={idExtraKm} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                      Km Excedente (R$/km)
                    </label>
                    <input
                      id={idExtraKm}
                      type="number"
                      step="0.05"
                      min="0"
                      value={formData.extraKmFee || 0.85}
                      onChange={(e) => setFormData({ ...formData, extraKmFee: parseFloat(e.target.value) || 0 })}
                      className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor={idPixKey} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                      Chave PIX para Repasse
                    </label>
                    <input
                      id={idPixKey}
                      type="text"
                      placeholder="CPF, Telefone ou Chave aleatória"
                      value={formData.pixKey || ''}
                      onChange={(e) => setFormData({ ...formData, pixKey: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label htmlFor={idPixType} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                      Tipo Chave PIX
                    </label>
                    <select
                      id={idPixType}
                      value={formData.pixType || 'cpf'}
                      onChange={(e) => setFormData({ ...formData, pixType: e.target.value as any })}
                      className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="cpf">CPF</option>
                      <option value="telefone">Telefone</option>
                      <option value="email">E-mail</option>
                      <option value="aleatoria">Chave Aleatória</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Seção 5: Parâmetros Operacionais */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor={idMaxDeliveries} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                    Capacidade Diária Máx. (Paradas)
                  </label>
                  <input
                    id={idMaxDeliveries}
                    type="number"
                    min="1"
                    value={formData.maxDailyDeliveries || 35}
                    onChange={(e) => setFormData({ ...formData, maxDailyDeliveries: parseInt(e.target.value) || 35 })}
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label htmlFor={idNotes} className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                    Observações Operacionais
                  </label>
                  <input
                    id={idNotes}
                    type="text"
                    placeholder="Região preferencial, restrições..."
                    value={formData.notes || ''}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant/20">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-on-surface-variant hover:bg-surface-container-highest font-label-md text-label-md transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-primary text-on-primary font-headline-md text-headline-md font-bold shadow-md hover:brightness-110 active:scale-95 transition-all"
                  id="btn-confirm-save-driver"
                >
                  {editingDriver ? 'Salvar Alterações' : 'Cadastrar Motorista'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toast && (
        <div className="fixed bottom-24 inset-x-4 mx-auto max-w-sm p-3.5 rounded-xl bg-secondary-container text-on-secondary-container shadow-2xl flex items-center gap-2.5 z-50 animate-in fade-in slide-in-from-bottom-2">
          <span className="material-symbols-outlined text-[20px] text-on-secondary-container">check_circle</span>
          <span className="font-label-md text-label-md font-bold">{toast}</span>
        </div>
      )}
    </div>
  );
};

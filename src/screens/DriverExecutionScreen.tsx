import React, { useState, useRef } from 'react';
import { DriverCustomRoute, DriverDeliveryStop, ActiveTab } from '../types';
import { DriverDeliveryProofModal } from '../components/DriverDeliveryProofModal';
import { SignaturePad, type SignaturePadHandle } from '../components/SignaturePad';
import { useDriverData } from '../state/DriverDataProvider';
import { fileToCompressedDataUrl, getCurrentCoords } from '../utils/media';

interface DriverExecutionScreenProps {
  onNavigate: (tab: ActiveTab) => void;
  driverRoutes: DriverCustomRoute[];
  onUpdateDriverRoutes: (routes: DriverCustomRoute[]) => void;
  activeRouteId: string;
}

export const DriverExecutionScreen: React.FC<DriverExecutionScreenProps> = ({
  onNavigate,
  driverRoutes,
  onUpdateDriverRoutes,
  activeRouteId,
}) => {
  const currentRoute = driverRoutes.find((r) => r.id === activeRouteId) || driverRoutes[0];
  const [filter, setFilter] = useState<'todos' | 'pendentes' | 'concluidos' | 'insucessos'>('pendentes');
  const [selectedStopForAction, setSelectedStopForAction] = useState<DriverDeliveryStop | null>(null);
  const [viewProofStop, setViewProofStop] = useState<DriverDeliveryStop | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // A baixa de entrega é uma ação de negócio: vai direto à API, que emite o
  // comprovante assinado. Offline, o provider guarda na fila com foto e rubrica.
  const { deliverStop, failStop, finishRoute, startRoute } = useDriverData();

  // Delivery confirmation fields
  const [receiverName, setReceiverName] = useState('');
  const [receiverDoc, setReceiverDoc] = useState('');
  const [receiverRelation, setReceiverRelation] = useState('Próprio Destinatário');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [hasSignature, setHasSignature] = useState(false);
  const [saving, setSaving] = useState(false);

  // Issue modal fields
  const [issueReason, setIssueReason] = useState('Destinatário Ausente');
  const [issueNotes, setIssueNotes] = useState('');
  const [issueContacted, setIssueContacted] = useState(false);
  const [issueReschedule, setIssueReschedule] = useState('');

  const signatureRef = useRef<SignaturePadHandle>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const resetDeliveryForm = () => {
    setReceiverName('');
    setReceiverDoc('');
    setReceiverRelation('Próprio Destinatário');
    setPhotoDataUrl(null);
    setHasSignature(false);
    signatureRef.current?.clear();
  };

  const handlePickPhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setPhotoDataUrl(await fileToCompressedDataUrl(file));
    } catch {
      showToast('Não foi possível ler a foto. Tente novamente.');
    } finally {
      // Permite escolher o mesmo arquivo duas vezes seguidas.
      event.target.value = '';
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const stops = currentRoute?.stops || [];

  // Filter stops
  const filteredStops = stops.filter((s) => {
    if (filter === 'pendentes') return s.status === 'pendente' || s.status === 'em_transito';
    if (filter === 'concluidos') return s.status === 'entregue';
    if (filter === 'insucessos') return s.status === 'insucesso';
    return true;
  });

  // Next active stop
  const currentStop = stops.find((s) => s.status === 'em_transito') ||
    stops.find((s) => s.status === 'pendente');

  const deliveredCount = stops.filter((s) => s.status === 'entregue').length;
  const issueCount = stops.filter((s) => s.status === 'insucesso').length;
  const progressPercent = stops.length > 0 ? Math.round((deliveredCount / stops.length) * 100) : 0;

  // Real-time financial calculations for the route
  const fixedFee = currentRoute?.fixedFeePerDelivery ?? (stops[0]?.expectedEarnings || 15.0);
  const realizedDeliveriesGross = stops
    .filter((s) => s.status === 'entregue')
    .reduce((acc, s) => acc + (s.expectedEarnings !== undefined ? s.expectedEarnings : fixedFee), 0);
  const totalStopsGross = stops.reduce(
    (acc, s) => acc + (s.expectedEarnings !== undefined ? s.expectedEarnings : fixedFee),
    0
  );
  const totalGrossEstimated = totalStopsGross + (currentRoute?.dailyBaseEarnings || 0);

  const kmPerL = currentRoute?.vehicleKmPerLiter || 9.5;
  const fuelP = currentRoute?.fuelPricePerLiter || 6.12;
  const fuelCost = kmPerL > 0 ? ((currentRoute?.totalDistanceKm || 0) / kmPerL) * fuelP : 0;
  const tolls = currentRoute?.estimatedTolls || 0;
  const otherCosts = currentRoute?.estimatedOtherCosts || 0;
  const totalCostsEstimated = fuelCost + tolls + otherCosts;
  const netEstimatedEarnings = totalGrossEstimated - totalCostsEstimated;

  // Open delivery confirmation modal
  const openConfirmDelivery = (stop: DriverDeliveryStop) => {
    setSelectedStopForAction(stop);
    resetDeliveryForm();
    setReceiverName(stop.clientName);
    setShowConfirmModal(true);
  };

  // Open issue modal
  const openIssueModal = (stop: DriverDeliveryStop) => {
    setSelectedStopForAction(stop);
    setIssueReason('Destinatário Ausente');
    setIssueContacted(false);
    setIssueReschedule('');
    setIssueNotes('');
    setShowIssueModal(true);
  };

  // Complete delivery
  const handleFinishDelivery = async () => {
    if (!selectedStopForAction || !currentRoute || saving) return;
    if (!receiverName.trim()) {
      showToast('Informe quem recebeu a encomenda.');
      return;
    }

    setSaving(true);
    const stop = selectedStopForAction;
    try {
      // O carimbo de GPS entra no hash de autenticidade do comprovante.
      const coords = await getCurrentCoords();
      await deliverStop(currentRoute.id, stop.id, {
        receiverName: receiverName.trim(),
        receiverDoc: receiverDoc.trim() || undefined,
        receiverRelation,
        proofPhoto: photoDataUrl ?? undefined,
        signatureData: signatureRef.current?.toDataUrl() ?? undefined,
        lat: coords?.lat,
        lng: coords?.lng,
      });

      setShowConfirmModal(false);
      resetDeliveryForm();
      showToast(
        `Entrega para ${stop.clientName} concluída! (+R$ ${stop.expectedEarnings.toFixed(2)})`
      );
    } finally {
      setSaving(false);
    }
  };

  // Finalize and archive route in historical store
  const handleFinalizeAndArchiveRoute = async () => {
    if (!currentRoute || saving) return;
    setSaving(true);
    try {
      // O servidor fecha a rota, congela o resultado e lança o recebimento.
      await finishRoute(currentRoute.id);
      showToast('Rota finalizada e arquivada. Recebimento lançado no financeiro.');
      onNavigate('driver-rotas');
    } finally {
      setSaving(false);
    }
  };

  // Register delivery failure
  const handleFinishIssue = async () => {
    if (!selectedStopForAction || !currentRoute || saving) return;
    setSaving(true);
    const stop = selectedStopForAction;
    try {
      await failStop(currentRoute.id, stop.id, {
        failureReason: issueReason,
        failureNotes: issueNotes.trim() || undefined,
        rescheduledFor: issueReschedule || undefined,
        contacted: issueContacted,
      });
      setShowIssueModal(false);
      showToast(`Ocorrência registrada para a parada #${stop.seq}.`);
    } finally {
      setSaving(false);
    }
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

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-surface-container-high border border-outline-variant/20 shadow-md">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-secondary animate-pulse"></span>
            <h1 className="font-headline-lg text-headline-lg font-bold text-on-surface">
              Execução de Entregas &amp; Comprovantes
            </h1>
          </div>
          <p className="text-body-sm text-on-surface-variant mt-0.5">
            {currentRoute?.name || 'Rota Ativa'} • {deliveredCount} de {stops.length} concluídas ({progressPercent}%)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('driver-rotas')}
            className="px-3.5 py-2 rounded-xl bg-surface-container hover:bg-surface-container-highest text-on-surface font-label-md font-bold text-body-sm flex items-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">alt_route</span>
            <span>Ver Rota Completa</span>
          </button>

          <button
            onClick={() => onNavigate('driver-financeiro')}
            className="px-3.5 py-2 rounded-xl bg-secondary/15 hover:bg-secondary/25 text-secondary font-label-md font-bold text-body-sm flex items-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">payments</span>
            <span>Meu Financeiro</span>
          </button>
        </div>
      </div>

      {/* Rota ainda não iniciada: o servidor só conta o tempo de jornada depois
          da partida, então a saída é um passo explícito. */}
      {currentRoute?.status === 'planejando' && (
        <div className="p-4 rounded-2xl bg-primary-container/20 border border-primary/30 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1">
            <p className="font-headline-md text-headline-md text-on-surface">Rota pronta para sair</p>
            <p className="text-body-sm text-on-surface-variant">
              Confirme a saída do galpão para começar a contar a jornada e liberar as baixas.
            </p>
          </div>
          <button
            onClick={() => void startRoute(currentRoute.id)}
            disabled={saving}
            className="min-h-[48px] px-5 rounded-xl bg-primary-container text-on-primary-container font-bold text-body-sm flex items-center justify-center gap-1.5 active:scale-95 transition disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[20px]">play_arrow</span>
            Iniciar rota
          </button>
        </div>
      )}

      {/* 1. CURRENT ACTIVE STOP CARD (DRIVER FOCUS CARD - NEXT DELIVERY FIRST) */}
      {currentStop ? (
        <div className="p-5 rounded-3xl bg-gradient-to-br from-primary-container/30 via-surface-container-high to-surface-container-high border-2 border-primary/40 shadow-xl flex flex-col gap-4 relative overflow-hidden">
          {/* Selo em fluxo (não sobreposto): em 390px ele cobria o nome do cliente */}
          <div className="self-end -mt-5 -mr-5 px-4 py-1.5 bg-primary text-on-primary font-bold text-[12px] rounded-bl-2xl uppercase tracking-wider flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px] animate-spin">autorenew</span>
            Próxima Parada (#{currentStop.seq})
          </div>

          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center font-bold text-xl shadow-lg shrink-0">
              #{currentStop.seq}
            </div>

            <div className="flex flex-col min-w-0 flex-1">
              <span className="font-headline-lg text-headline-lg font-bold text-on-surface leading-tight">
                {currentStop.clientName}
              </span>
              <p className="text-body-md text-on-surface font-medium mt-1 flex items-start gap-1">
                <span className="material-symbols-outlined text-primary text-[20px] shrink-0 mt-0.5">location_on</span>
                <span>{currentStop.address}</span>
              </p>
              <div className="flex items-center gap-3 mt-2 text-label-sm text-on-surface-variant flex-wrap">
                <span className="px-2 py-0.5 rounded-lg bg-surface-container font-mono font-bold">
                  {currentStop.orderNumber}
                </span>
                <span>Janela: <strong>{currentStop.window}</strong></span>
                <span>{currentStop.packagesCount} volumes</span>
                <span className="text-secondary font-bold">Ganho da Entrega: R$ {currentStop.expectedEarnings.toFixed(2)}</span>
              </div>
              {currentStop.notes && (
                <div className="mt-2 p-2 rounded-xl bg-surface-container/80 text-[13px] text-on-surface-variant border border-outline-variant/20 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-outline text-[16px]">info</span>
                  <span>{currentStop.notes}</span>
                </div>
              )}
            </div>
          </div>

          {/* Direct Navigation & Communication Shortcuts */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-outline-variant/20">
            {/* Google Maps GPS */}
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(currentStop.address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 rounded-xl bg-surface-container-highest hover:bg-surface-container text-on-surface font-label-md font-bold text-body-sm flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm"
            >
              <span className="material-symbols-outlined text-primary text-[20px]">explore</span>
              <span>Google Maps</span>
            </a>

            {/* Waze GPS */}
            <a
              href={`https://waze.com/ul?q=${encodeURIComponent(currentStop.address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 rounded-xl bg-surface-container-highest hover:bg-surface-container text-on-surface font-label-md font-bold text-body-sm flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm"
            >
              <span className="material-symbols-outlined text-secondary text-[20px]">near_me</span>
              <span>Waze</span>
            </a>

            {/* WhatsApp */}
            <a
              href={`https://wa.me/55${currentStop.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá ${currentStop.clientName}, sou o entregador do pedido ${currentStop.orderNumber}. Estou na sua rua para entregar!`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 rounded-xl bg-secondary/15 hover:bg-secondary/25 text-secondary font-label-md font-bold text-body-sm flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <span className="material-symbols-outlined text-[20px]">chat</span>
              <span>WhatsApp</span>
            </a>

            {/* Phone Call */}
            <a
              href={`tel:${currentStop.phone.replace(/\D/g, '')}`}
              className="py-2.5 px-3 rounded-xl bg-surface-container-highest hover:bg-surface-container text-on-surface font-label-md font-bold text-body-sm flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <span className="material-symbols-outlined text-[20px]">call</span>
              <span>Ligar</span>
            </a>
          </div>

          {/* Primary Action Buttons: Finish Delivery or Report Issue */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              onClick={() => openConfirmDelivery(currentStop)}
              className="py-3.5 px-5 rounded-2xl bg-secondary text-on-secondary font-headline-md text-headline-md font-bold flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(34,197,94,0.35)] hover:brightness-105 active:scale-[0.98] transition-all"
            >
              <span className="material-symbols-outlined text-[24px]">task_alt</span>
              <span>Baixar Entrega Realizada</span>
            </button>

            <button
              onClick={() => openIssueModal(currentStop)}
              className="py-3 px-4 rounded-2xl bg-surface-container hover:bg-error/15 text-outline hover:text-error font-label-lg text-label-lg font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.98] border border-outline-variant/25"
            >
              <span className="material-symbols-outlined text-[20px]">report_problem</span>
              <span>Registrar Insucesso / Devolução</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="p-8 rounded-3xl bg-surface-container-high border border-secondary/30 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-16 h-16 rounded-full bg-secondary/20 text-secondary flex items-center justify-center">
            <span className="material-symbols-outlined text-[36px]">celebration</span>
          </div>
          <h2 className="font-headline-lg font-bold text-on-surface">Todas as entregas foram processadas!</h2>
          <p className="text-body-md text-on-surface-variant max-w-md">
            Parabéns! Você finalizou todas as paradas programadas desta rota. Veja seu faturamento e custos do dia no painel financeiro.
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-3 mt-2 w-full max-w-md justify-center">
            <button
              onClick={handleFinalizeAndArchiveRoute}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-secondary text-on-secondary font-headline-md font-bold shadow-lg hover:brightness-105 transition-all flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[20px]">task_alt</span>
              <span>Finalizar &amp; Arquivar no Histórico</span>
            </button>

            <button
              onClick={() => onNavigate('driver-financeiro')}
              className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-surface-container hover:bg-surface-container-highest text-on-surface font-headline-md font-bold transition-all border border-outline-variant/30 flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[20px]">payments</span>
              <span>Extrato Financeiro</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. SEQUÊNCIA DE ENTREGAS (LISTA COM FILTROS) */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 border-b border-outline-variant/20 pb-2">
          <div className="flex items-center gap-2">
            <h2 className="font-headline-md font-bold text-on-surface">Sequência de Entregas</h2>
            <span className="px-2 py-0.5 rounded-full bg-surface-container-highest text-on-surface text-[11px] font-bold">
              {stops.length} no total
            </span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setFilter('pendentes')}
              className={`px-3 py-1.5 rounded-xl font-label-md text-label-md font-bold transition-colors ${
                filter === 'pendentes'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Pendentes ({stops.length - deliveredCount - issueCount})
            </button>
            <button
              onClick={() => setFilter('concluidos')}
              className={`px-3 py-1.5 rounded-xl font-label-md text-label-md font-bold transition-colors ${
                filter === 'concluidos'
                  ? 'bg-secondary text-on-secondary'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Entregues ({deliveredCount})
            </button>
            <button
              onClick={() => setFilter('insucessos')}
              className={`px-3 py-1.5 rounded-xl font-label-md text-label-md font-bold transition-colors ${
                filter === 'insucessos'
                  ? 'bg-error text-on-error'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Insucessos ({issueCount})
            </button>
            <button
              onClick={() => setFilter('todos')}
              className={`px-3 py-1.5 rounded-xl font-label-md text-label-md font-bold transition-colors ${
                filter === 'todos'
                  ? 'bg-surface-container-highest text-on-surface'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Todas ({stops.length})
            </button>
          </div>
        </div>

        {/* List of stops in filter */}
        <div className="flex flex-col gap-2.5">
          {filteredStops.map((stop) => (
            <div
              key={stop.id}
              className={`p-3.5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                stop.status === 'entregue'
                  ? 'bg-surface-container-low/60 border-outline-variant/10 opacity-80'
                  : stop.status === 'insucesso'
                  ? 'bg-error/5 border-error/25'
                  : stop.status === 'em_transito'
                  ? 'bg-primary-container/20 border-primary/30'
                  : 'bg-surface-container-high border-outline-variant/15'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-label-md shrink-0 ${
                  stop.status === 'entregue'
                    ? 'bg-secondary text-on-secondary'
                    : stop.status === 'insucesso'
                    ? 'bg-error text-on-error'
                    : 'bg-surface-container-highest text-on-surface'
                }`}>
                  {stop.status === 'entregue' ? (
                    <span className="material-symbols-outlined text-[18px]">check</span>
                  ) : stop.status === 'insucesso' ? (
                    <span className="material-symbols-outlined text-[18px]">close</span>
                  ) : (
                    stop.seq
                  )}
                </div>

                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-label-lg font-bold text-on-surface truncate">{stop.clientName}</span>
                    <span className="text-[11px] font-mono text-outline">{stop.orderNumber}</span>
                    {stop.status === 'entregue' && (
                      <span className="text-[11px] font-bold text-secondary">
                        Entregue às {stop.completedAt} ({stop.receiverName})
                      </span>
                    )}
                    {stop.status === 'insucesso' && (
                      <span className="text-[11px] font-bold text-error">
                        {stop.failureReason}
                      </span>
                    )}
                  </div>
                  <p className="text-body-sm text-on-surface-variant truncate mt-0.5">{stop.address}</p>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                {stop.status === 'entregue' && (
                  <button
                    onClick={() => setViewProofStop(stop)}
                    className="px-2.5 py-1.5 rounded-xl bg-secondary/15 hover:bg-secondary/25 text-secondary font-label-md font-bold text-[12px] flex items-center gap-1 transition-colors"
                    title="Ver Comprovante Digital de Entrega"
                  >
                    <span className="material-symbols-outlined text-[16px]">verified</span>
                    <span>Comprovante</span>
                  </button>
                )}

                {stop.status !== 'entregue' && (
                  <button
                    onClick={() => openConfirmDelivery(stop)}
                    className="px-3 py-1.5 rounded-xl bg-secondary text-on-secondary font-label-md font-bold text-[13px] flex items-center gap-1 shadow-sm hover:brightness-105"
                  >
                    <span className="material-symbols-outlined text-[16px]">check</span>
                    <span>Baixar</span>
                  </button>
                )}

                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(stop.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded-xl bg-surface-container text-primary-fixed hover:bg-surface-container-highest transition-colors"
                  title="Google Maps"
                >
                  <span className="material-symbols-outlined text-[18px]">directions</span>
                </a>

                <a
                  href={`https://wa.me/55${stop.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá ${stop.clientName}, sou o entregador do seu pedido.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded-xl bg-secondary/15 text-secondary hover:bg-secondary/25 transition-colors"
                  title="WhatsApp"
                >
                  <span className="material-symbols-outlined text-[18px]">chat</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. PROCESSO E PROGRESSO NO FINAL */}
      <div className="p-3.5 rounded-2xl bg-surface-container border border-outline-variant/15 flex flex-col gap-2 mt-2">
        <div className="flex items-center justify-between text-label-sm font-semibold">
          <span className="text-on-surface">Progresso da Rota do Dia</span>
          <span className="text-secondary font-bold">{deliveredCount} entregues • {issueCount} insucessos • {stops.length - deliveredCount - issueCount} pendentes</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-surface-container-highest overflow-hidden flex">
          <div
            className="bg-secondary h-full transition-all duration-500 rounded-full"
            style={{ width: `${progressPercent}%` }}
          ></div>
        </div>
      </div>

      {/* 4. QUADRO DE VALORES E GANHOS NO FINAL */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 rounded-2xl bg-surface-container-high border border-secondary/30 shadow-sm">
        <div className="flex flex-col">
          <span className="text-[11px] text-on-surface-variant font-semibold flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px] text-secondary">check_circle</span>
            Realizado ({deliveredCount} entregas)
          </span>
          <span className="text-body-md font-extrabold text-secondary mt-0.5">
            R$ {realizedDeliveriesGross.toFixed(2)}
          </span>
          <span className="text-[10px] text-on-surface-variant">
            R$ {fixedFee.toFixed(2)}/entrega
          </span>
        </div>

        <div className="flex flex-col">
          <span className="text-[11px] text-on-surface-variant font-semibold flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px] text-primary">local_shipping</span>
            Bruto Total Previsto
          </span>
          <span className="text-body-md font-bold text-on-surface mt-0.5">
            R$ {totalGrossEstimated.toFixed(2)}
          </span>
          <span className="text-[10px] text-on-surface-variant">
            {stops.length} paradas {currentRoute?.dailyBaseEarnings ? `+ diária` : ''}
          </span>
        </div>

        <div className="flex flex-col">
          <span className="text-[11px] text-error font-semibold flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">local_gas_station</span>
            Custos Est. (Comb.+Ped.)
          </span>
          <span className="text-body-md font-bold text-error mt-0.5">
            - R$ {totalCostsEstimated.toFixed(2)}
          </span>
          <span className="text-[10px] text-on-surface-variant">
            {currentRoute?.totalDistanceKm || 0} km estimados
          </span>
        </div>

        <div className="flex flex-col bg-secondary/10 p-2 rounded-xl border border-secondary/20">
          <span className="text-[11px] text-secondary font-bold flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">wallet</span>
            Líquido Real no Bolso
          </span>
          <span className="text-body-md font-black text-secondary mt-0.5">
            R$ {netEstimatedEarnings.toFixed(2)}
          </span>
          <span className="text-[10px] text-secondary/80 font-bold">
            {totalGrossEstimated > 0 ? `${Math.round((netEstimatedEarnings / totalGrossEstimated) * 100)}% de margem` : ''}
          </span>
        </div>
      </div>

      {/* CONFIRMATION MODAL (POD - Proof of Delivery) */}
      {showConfirmModal && selectedStopForAction && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-high rounded-3xl border border-secondary/30 shadow-2xl max-w-md w-full p-5 flex flex-col gap-4 animate-in fade-in zoom-in-95 max-h-[95vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/15">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[24px]">verified</span>
                <div>
                  <h3 className="font-headline-md font-bold text-on-surface">Comprovante de Entrega</h3>
                  <span className="text-body-sm text-on-surface-variant">Parada #{selectedStopForAction.seq} • {selectedStopForAction.orderNumber}</span>
                </div>
              </div>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-surface-container text-body-sm flex flex-col gap-1 border border-outline-variant/15">
              <span className="font-bold text-on-surface">{selectedStopForAction.clientName}</span>
              <span className="text-on-surface-variant text-[12px]">{selectedStopForAction.address}</span>
              <span className="text-secondary font-bold text-[12px] mt-1">Repasse: R$ {selectedStopForAction.expectedEarnings.toFixed(2)}</span>
            </div>

            {/* Receiver Form */}
            <div className="flex flex-col gap-3">
              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Nome de Quem Recebeu *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Carlos Silva ou Portaria"
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
                />
              </div>

              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Documento (RG ou CPF)
                </label>
                <input
                  type="text"
                  placeholder="Ex: 48.910.293-8"
                  value={receiverDoc}
                  onChange={(e) => setReceiverDoc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
                />
              </div>

              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Relação com o Destinatário
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['Próprio Destinatário', 'Portaria', 'Vizinho', 'Familiar'].map((relation) => (
                    <button
                      key={relation}
                      type="button"
                      onClick={() => setReceiverRelation(relation)}
                      className={`min-h-[44px] px-3 rounded-xl border text-body-sm font-semibold transition ${
                        receiverRelation === relation
                          ? 'bg-secondary/15 border-secondary text-secondary'
                          : 'bg-surface-container border-outline-variant/30 text-on-surface-variant'
                      }`}
                    >
                      {relation}
                    </button>
                  ))}
                </div>
              </div>

              {/* Foto do comprovante: abre a câmera traseira direto no celular */}
              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Foto do Pacote / Comprovante
                </label>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePickPhoto}
                  className="hidden"
                />
                {photoDataUrl ? (
                  <div className="relative rounded-2xl overflow-hidden border border-secondary/40">
                    <img
                      src={photoDataUrl}
                      alt="Comprovante fotográfico da entrega"
                      className="w-full max-h-48 object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-black/60 px-3 py-1.5 flex items-center justify-between">
                      <span className="text-[11px] text-white font-semibold">
                        Carimbo de GPS e horário aplicados no envio
                      </span>
                      <button
                        type="button"
                        onClick={() => setPhotoDataUrl(null)}
                        className="min-h-[36px] px-2 text-error font-label-sm text-label-sm"
                      >
                        Refazer
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="w-full min-h-[56px] p-3.5 rounded-2xl border-2 border-dashed border-outline-variant/30 bg-surface-container text-on-surface-variant flex items-center justify-center gap-2 active:scale-95 transition"
                  >
                    <span className="material-symbols-outlined text-[22px]">photo_camera</span>
                    <span>Tirar foto do pacote na porta</span>
                  </button>
                )}
              </div>

              {/* Assinatura digital capturada no toque */}
              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Assinatura do Recebedor na Tela
                </label>
                <SignaturePad ref={signatureRef} height={120} onChange={setHasSignature} />
                {!hasSignature && (
                  <p className="text-[11px] text-on-surface-variant mt-1">
                    Opcional — a entrega pode ser baixada só com foto e documento.
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant/15 mt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 rounded-xl text-on-surface-variant hover:text-on-surface text-body-sm font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleFinishDelivery}
                disabled={saving}
                className="min-h-[48px] px-5 rounded-xl bg-secondary text-on-secondary font-bold text-body-sm shadow-md hover:brightness-105 disabled:opacity-60 flex items-center gap-1.5"
              >
                <span
                  className={`material-symbols-outlined text-[18px] ${saving ? 'animate-spin' : ''}`}
                >
                  {saving ? 'progress_activity' : 'verified'}
                </span>
                <span>{saving ? 'Registrando…' : 'Confirmar Entrega'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ISSUE MODAL */}
      {showIssueModal && selectedStopForAction && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-high rounded-3xl border border-error/30 shadow-2xl max-w-md w-full p-5 flex flex-col gap-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/15">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-error text-[24px]">report_problem</span>
                <div>
                  <h3 className="font-headline-md font-bold text-on-surface">Registrar Insucesso</h3>
                  <span className="text-body-sm text-on-surface-variant">Parada #{selectedStopForAction.seq}</span>
                </div>
              </div>
              <button
                onClick={() => setShowIssueModal(false)}
                className="text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Motivo da Não Entrega
                </label>
                <select
                  value={issueReason}
                  onChange={(e) => setIssueReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-error"
                >
                  <option value="Destinatário Ausente">Destinatário ausente / ninguém atende</option>
                  <option value="Endereço Incorreto">Endereço incorreto / não localizado</option>
                  <option value="Recusa de Mercadoria">Recusa de mercadoria / pedido errado</option>
                  <option value="Local de Risco">Área de risco / sem acesso seguro</option>
                  <option value="Estabelecimento Fechado">Estabelecimento fechado</option>
                  <option value="Avaria no Produto">Avaria no produto</option>
                  <option value="Outro">Outro motivo</option>
                </select>
              </div>

              <label className="flex items-center gap-3 p-3 rounded-xl bg-surface-container border border-outline-variant/30 min-h-[52px]">
                <input
                  type="checkbox"
                  checked={issueContacted}
                  onChange={(e) => setIssueContacted(e.target.checked)}
                  className="w-5 h-5 accent-[#ffb95f]"
                />
                <span className="text-body-sm text-on-surface">
                  Registrei tentativa de contato com o destinatário
                </span>
              </label>

              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Reagendar tentativa para
                </label>
                <input
                  type="date"
                  value={issueReschedule}
                  onChange={(e) => setIssueReschedule(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-error"
                />
              </div>

              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Detalhes adicionais
                </label>
                <textarea
                  rows={3}
                  placeholder="Ex: Tentei contato telefônico 2x e interfone no bloco B, sem resposta."
                  value={issueNotes}
                  onChange={(e) => setIssueNotes(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-error text-body-sm"
                ></textarea>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant/15 mt-2">
              <button
                type="button"
                onClick={() => setShowIssueModal(false)}
                className="px-4 py-2 rounded-xl text-on-surface-variant hover:text-on-surface text-body-sm font-semibold"
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={handleFinishIssue}
                disabled={saving}
                className="min-h-[48px] px-5 rounded-xl bg-error text-on-error font-bold text-body-sm shadow-md hover:brightness-105 disabled:opacity-60"
              >
                {saving ? 'Registrando…' : 'Registrar Insucesso'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELIVERY PROOF MODAL (POD) */}
      <DriverDeliveryProofModal
        isOpen={Boolean(viewProofStop)}
        onClose={() => setViewProofStop(null)}
        stop={viewProofStop}
        route={currentRoute}
      />
    </div>
  );
};

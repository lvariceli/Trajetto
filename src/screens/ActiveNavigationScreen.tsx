import React, { useState, useRef } from 'react';
import { ASSETS } from '../constants/assets';

interface ActiveNavigationScreenProps {
  onBack: () => void;
}

export const ActiveNavigationScreen: React.FC<ActiveNavigationScreenProps> = ({ onBack }) => {
  const [currentStopIndex, setCurrentStopIndex] = useState(15);
  const [deliveredCount, setDeliveredCount] = useState(14);
  const totalStops = 28;

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [receiverName, setReceiverName] = useState('Marcos Silva (Docas)');
  const [hasPhoto, setHasPhoto] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleFinishDelivery = () => {
    setShowConfirmModal(false);
    setDeliveredCount((prev) => prev + 1);
    setCurrentStopIndex((prev) => prev + 1);
    setHasPhoto(false);
    setHasSignature(false);
    showToast('Entrega #15 baixada com sucesso! Avançando para a Parada #16.');
  };

  const handleRegisterIssue = (reason: string) => {
    setShowIssueModal(false);
    showToast(`Ocorrência registrada: ${reason}. Central de despacho notificada.`);
  };

  // Simple signature canvas interaction
  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasSignature(false);
  };

  const drawMockSignature = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = '#4edea3';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(20, 40);
        ctx.bezierCurveTo(50, 10, 80, 60, 120, 25);
        ctx.bezierCurveTo(150, 60, 180, 20, 220, 45);
        ctx.stroke();
      }
    }
    setHasSignature(true);
  };

  const currentClient =
    currentStopIndex === 15
      ? {
          name: 'Distribuidora Silva & Filhos Ltda',
          address: 'Rua Vergueiro, 2450 • Vila Mariana, São Paulo - SP',
          order: '#10294',
          boxes: '3 vol',
          weight: '48 kg',
          window: 'até 11:30',
          eta: '10:45',
          instruction: 'Entregar na doca lateral com Sr. Marcos',
          phone: '(11) 98765-4321',
        }
      : {
          name: 'Padaria Bela Vista',
          address: 'R. Domingos de Morais, 810 • Vila Mariana - SP',
          order: '#10301',
          boxes: '2 vol',
          weight: '24 kg',
          window: 'até 12:00',
          eta: '11:15',
          instruction: 'Entrada de fornecedores nos fundos',
          phone: '(11) 97123-4567',
        };

  return (
    <div className="flex flex-col w-full min-h-screen bg-surface text-on-surface">
      {/* Top Driver Navigation Header */}
      <div className="sticky top-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-xl pt-safe border-b border-outline-variant/20 shadow-md">
        <div className="h-16 px-gutter-mobile flex items-center justify-between gap-space-xs max-w-lg mx-auto">
          <div className="flex items-center gap-space-xs min-w-0 flex-1">
            <button
              onClick={onBack}
              aria-label="Voltar"
              className="w-11 h-11 -ml-1 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors shrink-0 active:scale-90"
            >
              <span className="material-symbols-outlined text-[24px]">arrow_back</span>
            </button>
            <img
              alt="RotaSmart Logo"
              className="h-7 w-auto object-contain shrink-0"
              src={ASSETS.logo}
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <div className="flex flex-col min-w-0">
              <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider truncate">RotaSmart</span>
              <h1 className="font-headline-md text-headline-md text-on-surface truncate">Navegação Ativa</h1>
            </div>
          </div>

          <div className="flex items-center gap-space-xs shrink-0">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-on-primary text-[18px]">person</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Driver Content Viewport */}
      <main className="flex flex-col w-full px-gutter-mobile pb-space-2xl space-y-space-md max-w-lg mx-auto pt-4">
        {/* Upper Telemetry HUD (Driver & Trip Progress) */}
        <section className="bg-surface-container-high rounded-2xl p-space-md shadow-lg relative overflow-hidden border border-outline-variant/20">
          <div className="flex items-center justify-between gap-space-xs mb-space-xs">
            <div className="flex items-center gap-space-2xs min-w-0">
              <span className="inline-flex items-center justify-center w-2.5 h-2.5 rounded-full bg-secondary animate-ping mr-1"></span>
              <span className="font-label-sm text-label-sm text-secondary uppercase tracking-widest font-bold truncate">
                ROTA 03 • Em Trânsito
              </span>
            </div>
            <div className="bg-surface-container-lowest/80 px-space-xs py-0.5 rounded-full flex items-center gap-1 shrink-0 border border-outline-variant/15">
              <span className="material-symbols-outlined text-primary text-[14px]">local_shipping</span>
              <span className="font-label-sm text-label-sm text-on-surface font-semibold">BRA-2E19 (Van 04)</span>
            </div>
          </div>

          {/* Tactile Progress Bar */}
          <div className="space-y-space-2xs">
            <div className="flex justify-between items-baseline font-body-sm text-body-sm">
              <span className="text-on-surface-variant font-medium">Progresso da Viagem</span>
              <span className="font-headline-md text-headline-md text-primary font-bold">
                {deliveredCount} / {totalStops}{' '}
                <span className="font-label-md text-label-md text-on-surface-variant">
                  ({Math.round((deliveredCount / totalStops) * 100)}%)
                </span>
              </span>
            </div>
            <div className="w-full bg-surface-container-lowest h-3 rounded-full overflow-hidden p-0.5 shadow-inner">
              <div
                className="bg-gradient-to-r from-primary-container to-secondary h-full rounded-full transition-all duration-500"
                style={{ width: `${(deliveredCount / totalStops) * 100}%` }}
              ></div>
            </div>
          </div>
        </section>

        {/* Hero Card: Current Stop */}
        <article className="bg-surface-container rounded-3xl p-space-md shadow-xl relative overflow-hidden space-y-space-md border border-outline-variant/20">
          <div className="absolute -top-12 -right-12 w-36 h-36 bg-primary/10 rounded-full blur-2xl pointer-events-none"></div>

          {/* Card Top: Sequence Badge & ETA */}
          <div className="flex items-center justify-between gap-space-xs border-b border-outline-variant/20 pb-space-xs">
            <div className="flex items-center gap-space-xs">
              <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-telemetry-num text-telemetry-num font-bold shadow-md">
                {currentStopIndex}
              </div>
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-primary uppercase font-bold tracking-wider">
                  Próxima Parada
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  Janela: {currentClient.window}
                </span>
              </div>
            </div>

            <div className="text-right bg-surface-container-low px-space-xs py-1 rounded-xl border border-outline-variant/15">
              <div className="font-telemetry-num text-telemetry-num text-secondary font-extrabold flex items-center gap-0.5 justify-end">
                <span className="material-symbols-outlined text-[20px] text-secondary">schedule</span>
                {currentClient.eta}
              </div>
              <span className="font-label-sm text-label-sm text-secondary font-semibold">No horário</span>
            </div>
          </div>

          {/* Client Info & Location */}
          <div className="space-y-space-2xs">
            <h2 className="font-headline-lg text-headline-lg text-on-surface font-extrabold leading-tight">
              {currentClient.name}
            </h2>
            <div className="flex items-start gap-space-xs text-on-surface-variant pt-1">
              <span className="material-symbols-outlined text-primary text-[22px] mt-0.5 shrink-0">pin_drop</span>
              <p className="font-body-lg text-body-lg text-on-surface leading-snug font-medium">
                {currentClient.address}
              </p>
            </div>
          </div>

          {/* Mini Map Approach Preview */}
          <div className="relative w-full h-32 rounded-2xl overflow-hidden bg-surface-container-lowest shadow-md border border-outline-variant/20">
            <div
              className="w-full h-full bg-cover bg-center"
              style={{ backgroundImage: `url('${ASSETS.mapDriverApproach}')` }}
            ></div>
            <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest via-transparent to-transparent"></div>
            <div className="absolute bottom-2 left-2 bg-surface-container-high/90 backdrop-blur-md px-space-xs py-1 rounded-full flex items-center gap-1.5 shadow-sm border border-outline-variant/20">
              <span className="material-symbols-outlined text-secondary text-[16px]">distance</span>
              <span className="font-label-sm text-label-sm text-on-surface font-bold">1.8 km restante</span>
            </div>
          </div>

          {/* Order Specs Grid */}
          <div className="grid grid-cols-3 gap-space-2xs bg-surface-container-lowest/80 p-space-xs rounded-2xl border border-outline-variant/15">
            <div className="flex flex-col items-center justify-center text-center p-1">
              <span className="font-label-sm text-label-sm text-outline">Pedido</span>
              <span className="font-headline-md text-headline-md text-on-surface font-bold">
                {currentClient.order}
              </span>
            </div>
            <div className="flex flex-col items-center justify-center text-center p-1 border-x border-outline-variant/20">
              <span className="font-label-sm text-label-sm text-outline">Carga</span>
              <span className="font-headline-md text-headline-md text-on-surface font-bold">
                {currentClient.boxes}
              </span>
            </div>
            <div className="flex flex-col items-center justify-center text-center p-1">
              <span className="font-label-sm text-label-sm text-outline">Peso Total</span>
              <span className="font-headline-md text-headline-md text-primary font-bold">
                {currentClient.weight}
              </span>
            </div>
          </div>

          {/* Important Operational Notice */}
          <div className="flex items-start gap-space-xs bg-tertiary-container/30 text-on-tertiary-container p-space-xs rounded-2xl border border-tertiary/25">
            <span className="material-symbols-outlined text-tertiary text-[20px] shrink-0 mt-0.5">announcement</span>
            <div className="min-w-0 flex-1">
              <span className="font-label-sm text-label-sm text-tertiary uppercase font-bold tracking-wide block">
                Instrução Importante:
              </span>
              <p className="font-body-md text-body-md text-on-tertiary-container font-semibold">
                {currentClient.instruction}
              </p>
            </div>
          </div>

          {/* External GPS Launchers & Phone Trigger */}
          <div className="space-y-space-xs pt-space-xs">
            <div className="grid grid-cols-2 gap-space-xs">
              {/* Waze CTA */}
              <a
                href={`https://waze.com/ul?q=${encodeURIComponent(currentClient.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-14 bg-surface-container-highest active:scale-[0.98] transition-transform rounded-2xl flex items-center justify-center gap-space-xs px-space-xs text-on-surface shadow-md border border-outline-variant/20 hover:border-secondary/40"
              >
                <span className="material-symbols-outlined text-secondary text-[26px]">explore</span>
                <div className="flex flex-col text-left">
                  <span className="font-label-sm text-label-sm text-on-surface-variant font-normal leading-none">Abrir no</span>
                  <span className="font-headline-md text-headline-md font-extrabold leading-tight">Waze</span>
                </div>
              </a>

              {/* Google Maps CTA */}
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(currentClient.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-14 bg-surface-container-highest active:scale-[0.98] transition-transform rounded-2xl flex items-center justify-center gap-space-xs px-space-xs text-on-surface shadow-md border border-outline-variant/20 hover:border-primary/40"
              >
                <span className="material-symbols-outlined text-primary text-[26px]">map</span>
                <div className="flex flex-col text-left">
                  <span className="font-label-sm text-label-sm text-on-surface-variant font-normal leading-none">Abrir no</span>
                  <span className="font-headline-md text-headline-md font-extrabold leading-tight">Google Maps</span>
                </div>
              </a>
            </div>

            {/* Quick Call Button */}
            <a
              href={`tel:${currentClient.phone.replace(/\D/g, '')}`}
              className="h-14 w-full bg-surface-container-low active:bg-surface-container-highest rounded-2xl flex items-center justify-center gap-space-sm text-on-surface shadow-sm transition-colors border border-outline-variant/20"
            >
              <span className="material-symbols-outlined text-secondary text-[24px]">call</span>
              <span className="font-headline-md text-headline-md font-bold text-on-surface">
                Ligar: {currentClient.phone}
              </span>
            </a>
          </div>
        </article>

        {/* Action Buttons for Delivery Completion */}
        <section className="space-y-space-xs">
          {/* Confirm Delivery CTA */}
          <button
            onClick={() => setShowConfirmModal(true)}
            className="w-full h-16 bg-gradient-to-r from-secondary-container to-secondary active:scale-[0.98] rounded-2xl flex items-center justify-center gap-space-xs px-space-md text-on-secondary-container shadow-xl transition-all"
          >
            <span className="material-symbols-outlined text-on-secondary-container text-[30px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              check_circle
            </span>
            <div className="flex flex-col text-left">
              <span className="font-headline-md text-headline-md font-extrabold tracking-wide uppercase leading-tight">
                Confirmar Entrega Concluída
              </span>
              <span className="font-label-sm text-label-sm text-on-secondary-container/80 font-medium">
                Foto de comprovante + Assinatura
              </span>
            </div>
          </button>

          {/* Register Issue CTA */}
          <button
            onClick={() => setShowIssueModal(true)}
            className="w-full h-13 py-3 bg-surface-container-high active:bg-error-container active:text-on-error-container rounded-2xl flex items-center justify-center gap-space-xs text-error transition-all shadow-md border border-error/20"
          >
            <span className="material-symbols-outlined text-[22px]">report_problem</span>
            <span className="font-headline-md text-headline-md font-bold">Registrar Ocorrência / Insucesso</span>
          </button>
        </section>

        {/* Upcoming Stops List */}
        <section className="space-y-space-xs pt-space-xs">
          <div className="flex items-center justify-between px-space-2xs">
            <div className="flex items-center gap-space-2xs">
              <span className="material-symbols-outlined text-outline text-[20px]">format_list_bulleted</span>
              <h3 className="font-headline-md text-headline-md text-on-surface font-bold">Próximas Paradas</h3>
            </div>
            <span className="font-label-sm text-label-sm text-outline font-semibold uppercase">Seq. Dinâmica</span>
          </div>

          <div className="space-y-space-2xs">
            {/* Parada #16 */}
            <div className="flex items-center justify-between p-space-sm bg-surface-container-high rounded-2xl border border-outline-variant/15">
              <div className="flex items-center gap-space-xs min-w-0">
                <div className="w-8 h-8 rounded-full bg-surface-container-highest text-on-surface flex items-center justify-center font-telemetry-num text-label-md font-bold shrink-0">
                  16
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-headline-md text-label-lg text-on-surface font-bold truncate">
                    Padaria Bela Vista
                  </span>
                  <span className="font-body-sm text-body-sm text-outline truncate">
                    2 volumes • R. Domingos de Morais, 810
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-end shrink-0 pl-space-xs">
                <span className="font-headline-md text-headline-md text-secondary font-bold">11:15</span>
                <span className="font-label-sm text-label-sm text-outline-variant uppercase">Previsto</span>
              </div>
            </div>

            {/* Parada #17 */}
            <div className="flex items-center justify-between p-space-sm bg-surface-container-high rounded-2xl border border-outline-variant/15">
              <div className="flex items-center gap-space-xs min-w-0">
                <div className="w-8 h-8 rounded-full bg-surface-container-highest text-on-surface flex items-center justify-center font-telemetry-num text-label-md font-bold shrink-0">
                  17
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-headline-md text-label-lg text-on-surface font-bold truncate">
                    Supermercado Alvorada
                  </span>
                  <span className="font-body-sm text-body-sm text-outline truncate">
                    8 volumes • Av. Jabaquara, 1340
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-end shrink-0 pl-space-xs">
                <span className="font-headline-md text-headline-md text-on-surface-variant font-bold">11:50</span>
                <span className="font-label-sm text-label-sm text-outline-variant uppercase">Previsto</span>
              </div>
            </div>

            {/* Parada #18 */}
            <div className="flex items-center justify-between p-space-sm bg-surface-container-high rounded-2xl opacity-85 border border-outline-variant/15">
              <div className="flex items-center gap-space-xs min-w-0">
                <div className="w-8 h-8 rounded-full bg-surface-container-highest text-on-surface flex items-center justify-center font-telemetry-num text-label-md font-bold shrink-0">
                  18
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-headline-md text-label-lg text-on-surface font-bold truncate">
                    Restaurante Bom Gosto
                  </span>
                  <span className="font-body-sm text-body-sm text-outline truncate">
                    1 volume • R. Afonso Celso, 320
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-end shrink-0 pl-space-xs">
                <span className="font-headline-md text-headline-md text-on-surface-variant font-bold">12:30</span>
                <span className="font-label-sm text-label-sm text-outline-variant uppercase">Previsto</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Modal: Confirm Delivery */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-surface-container-lowest/90 backdrop-blur-md flex flex-col justify-end p-gutter-mobile">
          <div className="bg-surface-container-high rounded-t-3xl p-space-md space-y-space-md shadow-2xl max-w-lg mx-auto w-full border-t border-outline-variant/30 animate-in fade-in slide-in-from-bottom-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-xs">
                <span className="material-symbols-outlined text-secondary text-[26px]">task_alt</span>
                <h3 className="font-headline-lg text-headline-lg font-bold text-on-surface">
                  Baixar Parada #{currentStopIndex}
                </h3>
              </div>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center text-on-surface"
              >
                <span className="material-symbols-outlined text-[22px]">close</span>
              </button>
            </div>

            <p className="font-body-md text-body-md text-on-surface-variant">
              Colete os comprovantes obrigatórios para {currentClient.name}.
            </p>

            {/* Proof Buttons */}
            <div className="grid grid-cols-2 gap-space-xs">
              <button
                onClick={() => {
                  setHasPhoto(!hasPhoto);
                  showToast(hasPhoto ? 'Foto removida' : 'Foto do comprovante anexada!');
                }}
                className={`h-24 rounded-2xl flex flex-col items-center justify-center gap-1 active:scale-95 transition-all border ${
                  hasPhoto
                    ? 'bg-secondary/20 border-secondary text-secondary'
                    : 'bg-surface-container-lowest border-outline-variant/20 text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[28px]">
                  {hasPhoto ? 'check_circle' : 'photo_camera'}
                </span>
                <span className="font-label-sm text-label-sm font-bold text-on-surface">
                  {hasPhoto ? 'Canhoto Fotografado' : 'Tirar Foto do Canhoto'}
                </span>
              </button>

              <button
                onClick={drawMockSignature}
                className={`h-24 rounded-2xl flex flex-col items-center justify-center gap-1 active:scale-95 transition-all border ${
                  hasSignature
                    ? 'bg-secondary/20 border-secondary text-secondary'
                    : 'bg-surface-container-lowest border-outline-variant/20 text-secondary'
                }`}
              >
                <span className="material-symbols-outlined text-[28px]">
                  {hasSignature ? 'verified' : 'draw'}
                </span>
                <span className="font-label-sm text-label-sm font-bold text-on-surface">
                  {hasSignature ? 'Assinatura Coletada' : 'Assinatura Digital'}
                </span>
              </button>
            </div>

            {/* Signature Canvas Preview if active */}
            {hasSignature && (
              <div className="relative bg-surface-container-lowest p-2 rounded-2xl border border-secondary/30">
                <canvas ref={canvasRef} width={260} height={70} className="w-full h-16 rounded-xl bg-surface-container-high/40" />
                <button
                  onClick={clearSignature}
                  className="absolute top-2 right-2 text-xs text-on-surface-variant hover:text-error"
                >
                  Limpar
                </button>
              </div>
            )}

            {/* Receiver Name */}
            <div className="bg-surface-container-lowest p-space-xs rounded-2xl space-y-1 border border-outline-variant/20">
              <label className="font-label-sm text-label-sm text-outline">Nome do Recebedor na Doca</label>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-outline text-[20px]">badge</span>
                <input
                  type="text"
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  className="bg-transparent w-full text-on-surface font-body-lg text-body-lg focus:outline-none"
                />
              </div>
            </div>

            {/* Final Submit */}
            <button
              onClick={handleFinishDelivery}
              className="w-full h-14 bg-secondary text-on-secondary font-headline-md text-headline-md font-extrabold rounded-2xl shadow-lg flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              <span className="material-symbols-outlined text-[24px]">done_all</span>
              Finalizar e Seguir Viagem
            </button>
          </div>
        </div>
      )}

      {/* Modal: Incident / Issue Reporting */}
      {showIssueModal && (
        <div className="fixed inset-0 z-50 bg-surface-container-lowest/90 backdrop-blur-md flex flex-col justify-end p-gutter-mobile">
          <div className="bg-surface-container-high rounded-t-3xl p-space-md space-y-space-md shadow-2xl max-w-lg mx-auto w-full border-t border-error/30 animate-in fade-in slide-in-from-bottom-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-xs">
                <span className="material-symbols-outlined text-error text-[26px]">cancel</span>
                <h3 className="font-headline-lg text-headline-lg font-bold text-error">Registrar Insucesso</h3>
              </div>
              <button
                onClick={() => setShowIssueModal(false)}
                className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center text-on-surface"
              >
                <span className="material-symbols-outlined text-[22px]">close</span>
              </button>
            </div>

            <p className="font-body-md text-body-md text-on-surface-variant">
              Selecione o motivo da não entrega na Parada #{currentStopIndex}:
            </p>

            <div className="space-y-space-2xs">
              <button
                onClick={() => handleRegisterIssue('Cliente Ausente / Estabelecimento Fechado')}
                className="w-full text-left p-space-sm bg-surface-container rounded-2xl flex items-center justify-between active:bg-surface-container-lowest border border-outline-variant/15 hover:border-error/40"
              >
                <span className="font-body-lg text-body-lg text-on-surface font-semibold">
                  Cliente Ausente / Fechado
                </span>
                <span className="material-symbols-outlined text-outline">chevron_right</span>
              </button>

              <button
                onClick={() => handleRegisterIssue('Recusa da Carga (Avaria ou Divergência no Pedido)')}
                className="w-full text-left p-space-sm bg-surface-container rounded-2xl flex items-center justify-between active:bg-surface-container-lowest border border-outline-variant/15 hover:border-error/40"
              >
                <span className="font-body-lg text-body-lg text-on-surface font-semibold">
                  Recusa da Carga (Avaria / Divergência)
                </span>
                <span className="material-symbols-outlined text-outline">chevron_right</span>
              </button>

              <button
                onClick={() => handleRegisterIssue('Endereço Não Localizado / Vias Bloqueadas')}
                className="w-full text-left p-space-sm bg-surface-container rounded-2xl flex items-center justify-between active:bg-surface-container-lowest border border-outline-variant/15 hover:border-error/40"
              >
                <span className="font-body-lg text-body-lg text-on-surface font-semibold">
                  Endereço Não Localizado / Bloqueado
                </span>
                <span className="material-symbols-outlined text-outline">chevron_right</span>
              </button>
            </div>

            <button
              onClick={() => setShowIssueModal(false)}
              className="w-full h-12 bg-surface-container-highest text-on-surface font-label-lg text-label-lg font-bold rounded-2xl"
            >
              Cancelar e Voltar
            </button>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-4 right-4 z-50 flex items-center justify-between p-3.5 rounded-2xl bg-secondary text-on-secondary shadow-2xl animate-in fade-in slide-in-from-bottom-3 max-w-md mx-auto">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">check_circle</span>
            <span className="font-label-md text-label-md font-bold">{toastMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
};

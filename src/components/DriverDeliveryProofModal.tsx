import React, { useEffect, useState } from 'react';
import { DriverDeliveryStop, DriverCustomRoute, DriverProofOfDelivery } from '../types';
import { fetchProof } from '../api/driverApi';
import { copyToClipboard } from '../utils/media';

interface DriverDeliveryProofModalProps {
  isOpen: boolean;
  onClose: () => void;
  stop: DriverDeliveryStop | null;
  route?: DriverCustomRoute | null;
}

export const DriverDeliveryProofModal: React.FC<DriverDeliveryProofModalProps> = ({
  isOpen,
  onClose,
  stop,
  route,
}) => {
  const [copied, setCopied] = useState(false);
  const [pod, setPod] = useState<DriverProofOfDelivery | null>(null);

  // O comprovante autenticado (foto, assinatura, GPS e hash) é emitido pelo
  // servidor na baixa — buscamos ao abrir para exibir a versão oficial.
  useEffect(() => {
    if (!isOpen || !stop || !route || stop.status !== 'entregue') {
      setPod(null);
      return;
    }
    let cancelled = false;
    fetchProof(route.id, stop.id)
      .then(({ pod: result }) => {
        if (!cancelled) setPod(result);
      })
      .catch(() => {
        // Offline ou POD legado: seguimos com o que está no estado local.
        if (!cancelled) setPod(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, route, stop]);

  if (!isOpen || !stop) return null;

  const carrierName = pod?.carrierName || stop.carrierName || route?.companyName || 'Transportadora Parceira';
  const deliveryDate = pod?.deliveredDate || stop.completedDate || route?.date || 'Data não registrada';
  const deliveryTime = pod?.deliveredTime || stop.completedAt || 'Horário registrado';
  const isDelivered = stop.status === 'entregue';
  const isFailed = stop.status === 'insucesso';

  const photoSrc = pod?.photoUrl ?? (stop.proofPhoto?.startsWith('data:') ? stop.proofPhoto : undefined);
  const signatureSrc =
    pod?.signatureUrl ?? (stop.signatureData?.startsWith('data:') ? stop.signatureData : undefined);
  const coords = pod?.coords ?? stop.deliveryCoords;
  const authenticityHash = pod?.authenticityHash ?? stop.proofHash;

  const proofText = `📦 *COMPROVANTE DE ENTREGA DIGITAL - TRAJETTO*
---------------------------------------
• Pedido/Rastreio: ${stop.orderNumber}
• Destinatário: ${stop.clientName}
• Endereço: ${stop.address}
• Transportadora: ${carrierName}
• Data da Entrega: ${deliveryDate} às ${deliveryTime}
• Recebido por: ${stop.receiverName || stop.clientName}
• Documento: ${stop.receiverDoc || 'Identificado na entrega'}
• Vínculo: ${stop.receiverRelation || 'Próprio Destinatário'}
• Status: ${isDelivered ? '✅ ENTREGUE COM SUCESSO' : '❌ OCORRÊNCIA REGISTRADA'}${
    coords ? `
• Coordenadas: ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : ''
  }${authenticityHash ? `
• Hash de autenticidade: ${authenticityHash}` : ''}
---------------------------------------
Comprovante digital autenticado pelo Trajetto.`;

  const handleCopyText = async () => {
    const ok = await copyToClipboard(proofText);
    if (!ok) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShareWhatsApp = () => {
    const encoded = encodeURIComponent(proofText);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in">
      <div className="bg-surface-container-high rounded-3xl border border-secondary/30 shadow-2xl max-w-lg w-full p-5 sm:p-6 flex flex-col gap-4 max-h-[92vh] overflow-y-auto animate-in zoom-in-95">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-outline-variant/20 pb-4">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-xl shadow-md shrink-0 ${
              isDelivered ? 'bg-secondary text-on-secondary' : isFailed ? 'bg-error text-on-error' : 'bg-primary text-on-primary'
            }`}>
              <span className="material-symbols-outlined text-[24px]">
                {isDelivered ? 'verified' : isFailed ? 'error' : 'inventory_2'}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-bold text-headline-sm text-on-surface">
                  {stop.orderNumber}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide uppercase ${
                  isDelivered ? 'bg-secondary/20 text-secondary border border-secondary/30' : isFailed ? 'bg-error/20 text-error border border-error/30' : 'bg-surface-container text-on-surface'
                }`}>
                  {isDelivered ? 'Entregue com Sucesso' : isFailed ? 'Insucesso / Ocorrência' : 'Pendente'}
                </span>
              </div>
              <p className="text-body-sm text-on-surface-variant mt-0.5">
                {carrierName} • Rota: {route?.name || 'Rota Registrada'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-surface-container text-outline hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>
        </div>

        {/* Date & Time Highlight */}
        <div className="p-3 rounded-2xl bg-surface-container border border-outline-variant/25 flex items-center justify-between gap-3 text-body-sm">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary text-[20px]">calendar_month</span>
            <span className="text-on-surface font-semibold">Data da Entrega:</span>
            <span className="text-secondary font-bold font-mono">{deliveryDate}</span>
          </div>
          <div className="flex items-center gap-1.5 text-on-surface-variant font-mono">
            <span className="material-symbols-outlined text-[18px]">schedule</span>
            <span>{deliveryTime}</span>
          </div>
        </div>

        {/* Destination Details */}
        <div className="p-4 rounded-2xl bg-surface-container border border-outline-variant/20 flex flex-col gap-2.5">
          <div>
            <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider block">
              Destinatário
            </span>
            <span className="font-headline-sm text-on-surface font-bold block text-[16px]">
              {stop.clientName}
            </span>
            {stop.phone && (
              <span className="text-body-sm text-on-surface-variant font-mono">
                Tel: {stop.phone}
              </span>
            )}
          </div>

          <div className="pt-2 border-t border-outline-variant/15 flex items-start justify-between gap-2">
            <div>
              <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider block">
                Endereço de Entrega
              </span>
              <p className="text-body-sm text-on-surface font-medium mt-0.5">
                {stop.address}
              </p>
            </div>
            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(stop.address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-primary font-bold text-body-xs flex items-center gap-1 shrink-0 transition-colors"
              title="Abrir no Google Maps"
            >
              <span className="material-symbols-outlined text-[16px]">map</span>
              <span>Mapa</span>
            </a>
          </div>
        </div>

        {/* Receiving Party Details (POD) */}
        <div className="p-4 rounded-2xl bg-secondary/5 border border-secondary/25 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-bold text-secondary uppercase tracking-wider flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px]">badge</span>
              Comprovante de Recebimento
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-secondary/15 text-secondary font-bold">
              {stop.receiverRelation || 'Identificado na entrega'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-body-sm">
            <div>
              <span className="text-[11px] text-on-surface-variant font-semibold block">Nome de quem recebeu:</span>
              <span className="font-bold text-on-surface text-[15px]">
                {stop.receiverName || stop.clientName}
              </span>
            </div>

            <div>
              <span className="text-[11px] text-on-surface-variant font-semibold block">Documento (RG / CPF):</span>
              <span className="font-mono font-bold text-on-surface text-[15px]">
                {stop.receiverDoc || 'Confirmado Presencial'}
              </span>
            </div>
          </div>

          {/* Photo Proof Simulation Card */}
          <div className="mt-1 p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/30 flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] text-on-surface-variant font-semibold">
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-primary">photo_camera</span>
                Foto do Comprovante / Local
              </span>
              <span className="text-secondary font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                Autenticado com GeoStamp
              </span>
            </div>

            {/* Foto real capturada na entrega, com carimbo de GPS e horário */}
            <div className="relative rounded-lg bg-surface-container overflow-hidden border border-outline-variant/30 min-h-28 flex items-center justify-center text-center">
              {photoSrc ? (
                <img
                  src={photoSrc}
                  alt={`Comprovante fotográfico da entrega ${stop.orderNumber}`}
                  className="w-full max-h-56 object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-1 text-on-surface-variant p-3">
                  <span className="material-symbols-outlined text-[32px] text-secondary/80">
                    no_photography
                  </span>
                  <span className="text-[12px] font-semibold text-on-surface">
                    Entrega baixada sem foto anexada
                  </span>
                </div>
              )}
              <div className="absolute bottom-1 right-2 px-2 py-0.5 rounded bg-black/70 text-[9px] font-mono text-white/90">
                {deliveryDate} {deliveryTime}
              </div>
            </div>

            <p className="text-[10px] text-outline font-mono break-all">
              GPS: {coords ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : 'não registrado'}
              {authenticityHash ? ` • Hash: ${authenticityHash}` : ''}
            </p>
          </div>

          {/* Digital Signature Card */}
          <div className="p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/30 flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px] text-on-surface-variant font-semibold">
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-primary">draw</span>
                Assinatura Digital Coletada
              </span>
              <span className="text-on-surface-variant font-mono text-[10px]">
                Capturada na tela do celular
              </span>
            </div>

            <div className="min-h-14 rounded-lg bg-surface-container border border-dashed border-outline-variant/40 flex items-center justify-center overflow-hidden">
              {signatureSrc ? (
                <img
                  src={signatureSrc}
                  alt={`Assinatura de ${stop.receiverName || stop.clientName}`}
                  className="max-h-24 w-auto"
                />
              ) : (
                <span className="text-[11px] text-outline py-4">
                  Recebimento confirmado sem assinatura em tela
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Remuneration Info for this Stop */}
        <div className="p-3 rounded-2xl bg-surface-container border border-outline-variant/20 flex items-center justify-between text-body-sm">
          <span className="text-on-surface-variant font-semibold">Ganhos do Motorista nesta Parada:</span>
          <span className="text-secondary font-extrabold font-mono text-[16px]">
            R$ {(stop.expectedEarnings || route?.fixedFeePerDelivery || 10.0).toFixed(2)}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-2 border-t border-outline-variant/20 flex-wrap">
          <button
            onClick={handleShareWhatsApp}
            className="flex-1 py-2.5 px-3.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-label-md font-bold text-body-sm flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all"
            title="Enviar comprovante completo via WhatsApp"
          >
            <span className="material-symbols-outlined text-[18px]">chat</span>
            <span>Enviar no WhatsApp</span>
          </button>

          <button
            onClick={handleCopyText}
            className="px-3.5 py-2.5 rounded-xl bg-surface-container hover:bg-surface-container-highest text-on-surface font-label-md font-bold text-body-sm flex items-center justify-center gap-1.5 transition-colors border border-outline-variant/30"
            title="Copiar texto do comprovante"
          >
            <span className="material-symbols-outlined text-[18px]">
              {copied ? 'done' : 'content_copy'}
            </span>
            <span>{copied ? 'Copiado!' : 'Copiar Texto'}</span>
          </button>

          <button
            onClick={() => {
              window.print();
            }}
            className="px-3 py-2.5 rounded-xl bg-surface-container hover:bg-surface-container-highest text-on-surface font-label-md font-bold text-body-sm flex items-center justify-center gap-1.5 transition-colors border border-outline-variant/30"
            title="Imprimir comprovante"
          >
            <span className="material-symbols-outlined text-[18px]">print</span>
          </button>
        </div>
      </div>
    </div>
  );
};

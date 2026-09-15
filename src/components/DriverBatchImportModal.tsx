import React, { useState } from 'react';
import { DriverPartnerCarrier, DriverDeliveryStop } from '../types';

interface DriverBatchImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  carriers: DriverPartnerCarrier[];
  activeCarrierId?: string;
  onImportStops: (stops: DriverDeliveryStop[]) => void;
  existingStopsCount: number;
}

export const DriverBatchImportModal: React.FC<DriverBatchImportModalProps> = ({
  isOpen,
  onClose,
  carriers,
  activeCarrierId,
  onImportStops,
  existingStopsCount,
}) => {
  const [selectedCarrierId, setSelectedCarrierId] = useState<string>(
    activeCarrierId || carriers[0]?.id || ''
  );
  const [rawText, setRawText] = useState('');
  const [customRate, setCustomRate] = useState<number>(
    carriers.find((c) => c.id === activeCarrierId)?.ratePerDelivery || 10.0
  );

  if (!isOpen) return null;

  const currentCarrier = carriers.find((c) => c.id === selectedCarrierId);

  const handleCarrierChange = (carrierId: string) => {
    setSelectedCarrierId(carrierId);
    const found = carriers.find((c) => c.id === carrierId);
    if (found) {
      setCustomRate(found.ratePerDelivery);
    }
  };

  const sampleRomaneio = `PED-3010, João Paulo Silva, Av. Brigadeiro Faria Lima 2200 - Itaim Bibi, São Paulo - SP
PED-3011, Camila Rocha, Rua Oscar Freire 980 - Cerqueira César, São Paulo - SP
PED-3012, Lucas Ferreira, Alameda Santos 1400 - Paraíso, São Paulo - SP
PED-3013, Drogaria Mais Vida, Av. Paulista 850 - Bela Vista, São Paulo - SP
PED-3014, Ana Beatriz Lima, Rua da Consolação 2200 - Consolação, São Paulo - SP
PED-3015, TecnoLog Comércio, Rua Vergueiro 1800 - Vila Mariana, São Paulo - SP`;

  const handleLoadSample = () => {
    setRawText(sampleRomaneio);
  };

  // Parse lines into preview stops
  const parseLines = (): DriverDeliveryStop[] => {
    if (!rawText.trim()) return [];

    const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
    const parsed: DriverDeliveryStop[] = [];

    lines.forEach((line, index) => {
      // Split by comma, tab, or hyphen
      let orderNumber = '';
      let clientName = '';
      let address = '';

      if (line.includes('\t')) {
        const parts = line.split('\t').map((p) => p.trim());
        orderNumber = parts[0] || `ENCOMENDA-${index + 1}`;
        clientName = parts[1] || `Cliente ${index + 1}`;
        address = parts.slice(2).join(', ') || parts[1] || line;
      } else if (line.includes(',')) {
        const parts = line.split(',').map((p) => p.trim());
        orderNumber = parts[0] || `ENCOMENDA-${index + 1}`;
        clientName = parts[1] || `Destinatário ${index + 1}`;
        address = parts.slice(2).join(', ') || line;
      } else if (line.includes(' - ')) {
        const parts = line.split(' - ').map((p) => p.trim());
        orderNumber = parts[0] || `ENCOMENDA-${index + 1}`;
        clientName = parts[1] || `Cliente ${index + 1}`;
        address = parts.slice(2).join(' - ') || line;
      } else {
        orderNumber = `ENC-${Math.floor(1000 + Math.random() * 9000)}`;
        clientName = `Cliente ${index + 1}`;
        address = line;
      }

      parsed.push({
        id: `ds-batch-${Date.now()}-${index}`,
        seq: existingStopsCount + index + 1,
        clientName: clientName || `Destinatário #${index + 1}`,
        address: address || line,
        phone: '(11) 98888-0000',
        orderNumber: orderNumber || `PED-${index + 1}`,
        packagesCount: 1,
        weightKg: 5,
        window: 'Comercial (09:00 - 18:00)',
        expectedEarnings: Number(customRate) || 10.0,
        carrierId: currentCarrier?.id,
        carrierName: currentCarrier?.name || 'Transportadora Parceira',
        status: 'pendente',
      });
    });

    return parsed;
  };

  const parsedStops = parseLines();

  const handleConfirmImport = () => {
    if (parsedStops.length === 0) return;
    onImportStops(parsedStops);
    setRawText('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-container-high rounded-2xl border border-outline-variant/30 shadow-2xl max-w-3xl w-full p-5 flex flex-col gap-4 animate-in fade-in zoom-in-95 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-outline-variant/15">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary text-[24px]">post_add</span>
            <div>
              <h3 className="font-headline-md font-bold text-on-surface">
                Colar Romaneio / Importar Lote de Encomendas
              </h3>
              <p className="text-body-sm text-on-surface-variant">
                Cole a lista de pacotes do dia (WhatsApp, planilha ou texto) para lançar todas as entregas de uma vez.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Carrier Selection & Rate */}
        <div className="p-3.5 rounded-xl bg-surface-container border border-secondary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1">
            <label className="text-label-sm font-semibold text-on-surface block mb-1">
              Transportadora deste Lote
            </label>
            <select
              value={selectedCarrierId}
              onChange={(e) => handleCarrierChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface font-semibold focus:outline-none focus:border-secondary text-body-sm"
            >
              {carriers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — R$ {c.ratePerDelivery.toFixed(2)}/entrega {c.dailyBaseFee > 0 ? `(+ diária R$ ${c.dailyBaseFee.toFixed(2)})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-48">
            <label className="text-label-sm font-semibold text-secondary block mb-1">
              Valor por Entrega (R$)
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={customRate}
              onChange={(e) => setCustomRate(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-surface-container-high border border-secondary/40 text-secondary font-extrabold focus:outline-none focus:border-secondary"
            />
          </div>
        </div>

        {/* Input Area */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className="text-label-sm font-bold text-on-surface flex items-center gap-1.5">
              <span>Cole o texto do romaneio / lista de encomendas</span>
              <span className="text-[11px] font-normal text-on-surface-variant">
                (Formatos aceitos: Nº Encomenda, Nome, Endereço)
              </span>
            </label>
            <button
              type="button"
              onClick={handleLoadSample}
              className="text-label-sm font-bold text-secondary hover:underline flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">auto_fix_high</span>
              <span>Carregar Exemplo de Romaneio</span>
            </button>
          </div>

          <textarea
            rows={5}
            placeholder="Exemplo:&#10;PED-1029, Carlos Alberto, Av. Paulista 1000 - Bela Vista&#10;PED-1030, Maria Eduarda, Rua Augusta 500 - Consolação&#10;PED-1031, Roberto Dias, Alameda Santos 1200 - Cerqueira César"
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="w-full p-3 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface font-mono text-body-sm focus:outline-none focus:border-secondary"
          />
        </div>

        {/* Preview of Parsed Stops */}
        {parsedStops.length > 0 && (
          <div className="flex flex-col gap-2 p-3 rounded-xl bg-surface-container/60 border border-outline-variant/20">
            <div className="flex items-center justify-between">
              <span className="text-label-sm font-bold text-secondary flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]">check_circle</span>
                <span>{parsedStops.length} Encomendas identificadas no texto:</span>
              </span>
              <span className="text-body-sm font-bold text-secondary">
                Faturamento Bruto deste Lote: R$ {(parsedStops.length * customRate).toFixed(2)}
              </span>
            </div>

            <div className="max-h-48 overflow-y-auto flex flex-col gap-1.5 pr-1">
              {parsedStops.map((stop, i) => (
                <div
                  key={i}
                  className="px-3 py-2 rounded-lg bg-surface-container flex items-center justify-between gap-3 text-body-sm"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="w-6 h-6 rounded-full bg-secondary/20 text-secondary text-[11px] font-bold flex items-center justify-center shrink-0">
                      #{stop.seq}
                    </span>
                    <span className="font-bold text-on-surface shrink-0 text-[12px] px-1.5 py-0.5 rounded bg-surface-container-high border border-outline-variant/20">
                      {stop.orderNumber}
                    </span>
                    <span className="text-on-surface font-medium truncate">{stop.clientName}</span>
                    <span className="text-on-surface-variant truncate text-[12px]">• {stop.address}</span>
                  </div>
                  <span className="font-bold text-secondary shrink-0 text-[13px]">
                    R$ {stop.expectedEarnings.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant/15">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-on-surface-variant hover:text-on-surface text-body-sm font-semibold"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={parsedStops.length === 0}
            onClick={handleConfirmImport}
            className="px-5 py-2 rounded-xl bg-secondary text-on-secondary font-bold text-body-sm shadow-md hover:brightness-105 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">add_task</span>
            <span>Importar {parsedStops.length} Encomendas na Rota</span>
          </button>
        </div>
      </div>
    </div>
  );
};

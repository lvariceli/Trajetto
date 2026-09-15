import React, { useState } from 'react';
import { DriverPartnerCarrier } from '../types';

interface DriverCarriersModalProps {
  isOpen: boolean;
  onClose: () => void;
  carriers: DriverPartnerCarrier[];
  onUpdateCarriers: (carriers: DriverPartnerCarrier[]) => void;
  onSelectCarrierForRoute?: (carrier: DriverPartnerCarrier) => void;
}

export const DriverCarriersModal: React.FC<DriverCarriersModalProps> = ({
  isOpen,
  onClose,
  carriers,
  onUpdateCarriers,
  onSelectCarrierForRoute,
}) => {
  const [editingCarrier, setEditingCarrier] = useState<DriverPartnerCarrier | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [name, setName] = useState('');
  const [rate, setRate] = useState<number>(10.0);
  const [dailyBase, setDailyBase] = useState<number>(0);
  const [hub, setHub] = useState('');
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const handleOpenCreate = () => {
    setName('');
    setRate(10.0);
    setDailyBase(0);
    setHub('');
    setNotes('');
    setEditingCarrier(null);
    setIsCreating(true);
  };

  const handleOpenEdit = (carrier: DriverPartnerCarrier) => {
    setName(carrier.name);
    setRate(carrier.ratePerDelivery);
    setDailyBase(carrier.dailyBaseFee);
    setHub(carrier.hubAddress || '');
    setNotes(carrier.notes || '');
    setEditingCarrier(carrier);
    setIsCreating(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (isCreating) {
      const newCarrier: DriverPartnerCarrier = {
        id: `car-${Date.now()}`,
        name: name.trim(),
        ratePerDelivery: Number(rate) || 0,
        dailyBaseFee: Number(dailyBase) || 0,
        hubAddress: hub.trim() || undefined,
        notes: notes.trim() || undefined,
        color: 'bg-primary/20 text-primary border-primary/30',
      };
      onUpdateCarriers([...carriers, newCarrier]);
    } else if (editingCarrier) {
      const updated = carriers.map((c) =>
        c.id === editingCarrier.id
          ? {
              ...c,
              name: name.trim(),
              ratePerDelivery: Number(rate) || 0,
              dailyBaseFee: Number(dailyBase) || 0,
              hubAddress: hub.trim() || undefined,
              notes: notes.trim() || undefined,
            }
          : c
      );
      onUpdateCarriers(updated);
    }

    setIsCreating(false);
    setEditingCarrier(null);
  };

  const handleDelete = (id: string) => {
    if (confirm('Deseja remover esta transportadora da sua lista?')) {
      onUpdateCarriers(carriers.filter((c) => c.id !== id));
      if (editingCarrier?.id === id) {
        setEditingCarrier(null);
        setIsCreating(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-container-high rounded-2xl border border-outline-variant/30 shadow-2xl max-w-2xl w-full p-5 flex flex-col gap-4 animate-in fade-in zoom-in-95 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-outline-variant/15">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary text-[24px]">local_shipping</span>
            <div>
              <h3 className="font-headline-md font-bold text-on-surface">Minhas Transportadoras &amp; Valores</h3>
              <p className="text-body-sm text-on-surface-variant">
                Cadastre o valor por entrega e diária negociados com cada transportadora que você atende.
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

        {/* Form when creating or editing */}
        {(isCreating || editingCarrier) ? (
          <form onSubmit={handleSave} className="p-4 rounded-xl bg-surface-container border border-secondary/30 flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant/15">
              <span className="text-label-md font-bold text-secondary flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]">
                  {isCreating ? 'add_business' : 'edit'}
                </span>
                {isCreating ? 'Nova Transportadora Parceira' : `Editar: ${editingCarrier?.name}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setEditingCarrier(null);
                }}
                className="text-body-sm text-on-surface-variant hover:text-on-surface underline"
              >
                Voltar para lista
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Nome da Transportadora / Cliente *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Mercado Envios, Loggi, Shopee, etc."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
                />
              </div>

              <div>
                <label className="text-label-sm font-semibold text-secondary block mb-1">
                  Valor Negociado por Entrega (R$) *
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  required
                  placeholder="Ex: 8.50"
                  value={rate}
                  onChange={(e) => setRate(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-high border border-secondary/40 text-secondary font-bold focus:outline-none focus:border-secondary"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Diária Fixa / Saída Mínima (R$)
                </label>
                <input
                  type="number"
                  step="5"
                  min="0"
                  placeholder="Ex: 50.00 (ou 0 se for apenas taxa/entrega)"
                  value={dailyBase}
                  onChange={(e) => setDailyBase(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
                />
              </div>

              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Galpão / CD de Coleta (Ponto de Partida)
                </label>
                <input
                  type="text"
                  placeholder="Ex: CD Cajamar, Crossdocking Barra Funda"
                  value={hub}
                  onChange={(e) => setHub(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
                />
              </div>
            </div>

            <div>
              <label className="text-label-sm font-semibold text-on-surface block mb-1">
                Observações / Regras da Transportadora
              </label>
              <input
                type="text"
                placeholder="Ex: Pagamento quinzenal, bipagem de insucesso até as 20h"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant/15">
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setEditingCarrier(null);
                }}
                className="px-3.5 py-2 rounded-xl text-on-surface-variant hover:text-on-surface text-body-sm font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-secondary text-on-secondary font-bold text-body-sm shadow-md hover:brightness-105"
              >
                Salvar Transportadora
              </button>
            </div>
          </form>
        ) : null}

        {/* Carriers List */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-label-sm font-bold text-on-surface-variant uppercase tracking-wider">
              Transportadoras Cadastradas ({carriers.length})
            </span>
            {!isCreating && !editingCarrier && (
              <button
                onClick={handleOpenCreate}
                className="px-3 py-1.5 rounded-xl bg-secondary text-on-secondary font-label-sm font-bold flex items-center gap-1 shadow-sm hover:brightness-105"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                <span>Adicionar Transportadora</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {carriers.map((carrier) => (
              <div
                key={carrier.id}
                className="p-3.5 rounded-xl bg-surface-container border border-outline-variant/20 hover:border-secondary/40 transition-all flex flex-col justify-between gap-2.5 group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-secondary/15 text-secondary flex items-center justify-center font-bold text-sm shrink-0">
                      <span className="material-symbols-outlined text-[18px]">inventory_2</span>
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-headline-md font-bold text-on-surface truncate text-[15px]">
                        {carrier.name}
                      </h4>
                      {carrier.hubAddress && (
                        <span className="text-[11px] text-on-surface-variant flex items-center gap-0.5 truncate">
                          <span className="material-symbols-outlined text-[12px] text-primary">location_on</span>
                          {carrier.hubAddress}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 shrink-0">
                    <button
                      onClick={() => handleOpenEdit(carrier)}
                      className="p-1 rounded-lg hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface"
                      title="Editar"
                    >
                      <span className="material-symbols-outlined text-[16px]">edit</span>
                    </button>
                    <button
                      onClick={() => handleDelete(carrier.id)}
                      className="p-1 rounded-lg hover:bg-error/15 text-on-surface-variant hover:text-error"
                      title="Excluir"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 p-2 rounded-lg bg-surface-container-high/60 border border-outline-variant/10 text-[12px]">
                  <div>
                    <span className="text-on-surface-variant block text-[10px]">Valor por Entrega</span>
                    <span className="font-extrabold text-secondary text-[14px]">
                      R$ {carrier.ratePerDelivery.toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <span className="text-on-surface-variant block text-[10px]">Diária Fixa</span>
                    <span className="font-bold text-on-surface text-[14px]">
                      {carrier.dailyBaseFee > 0 ? `R$ ${carrier.dailyBaseFee.toFixed(2)}` : 'Sem diária'}
                    </span>
                  </div>
                </div>

                {onSelectCarrierForRoute && (
                  <button
                    onClick={() => {
                      onSelectCarrierForRoute(carrier);
                      onClose();
                    }}
                    className="w-full py-1.5 rounded-lg bg-secondary/10 hover:bg-secondary text-secondary hover:text-on-secondary font-label-sm font-bold text-[12px] flex items-center justify-center gap-1 transition-colors"
                  >
                    <span>Usar Nesta Rota</span>
                    <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end pt-2 border-t border-outline-variant/15 mt-1">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-surface-container-highest text-on-surface font-label-md font-bold text-body-sm hover:bg-surface-container"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useRef } from 'react';
import { ActiveTab, ColumnMapping, QuickFixItem } from '../types';
import { DEFAULT_COLUMN_MAPPINGS, INITIAL_QUICK_FIXES } from '../constants/assets';

interface ImportScreenProps {
  onNavigate: (tab: ActiveTab) => void;
}

export const ImportScreen: React.FC<ImportScreenProps> = ({ onNavigate }) => {
  const [fileName, setFileName] = useState('pedidos_sp_sul_1509.xlsx');
  const [fileSize, setFileSize] = useState('1.4 MB');
  const [totalRows, setTotalRows] = useState(1250);
  const [readyRows, setReadyRows] = useState(1210);
  const [pendingRows, setPendingRows] = useState(40);
  const [selectedTemplate, setSelectedTemplate] = useState('Transportadora Sul (Padrão SAP)');
  const [mappings] = useState<ColumnMapping[]>(DEFAULT_COLUMN_MAPPINGS);
  const [quickFixes, setQuickFixes] = useState<QuickFixItem[]>(INITIAL_QUICK_FIXES);
  const [fixNumberInput, setFixNumberInput] = useState('');
  const [isFix1Saved, setIsFix1Saved] = useState(false);
  const [isFix2Resolved, setIsFix2Resolved] = useState(false);
  const [showOtherIssues, setShowOtherIssues] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2500);
  };

  const handleFixNumber = () => {
    if (!fixNumberInput.trim()) {
      triggerToast('Informe o número predial (ex: 412)');
      return;
    }
    setIsFix1Saved(true);
    setReadyRows((prev) => prev + 1);
    setPendingRows((prev) => prev - 1);
    triggerToast(`Pedido #10423 geocodificado no nº ${fixNumberInput}!`);
  };

  const handleFixMapPin = () => {
    setIsFix2Resolved(true);
    setReadyRows((prev) => prev + 1);
    setPendingRows((prev) => prev - 1);
    triggerToast('Ponto geocodificado fixado no mapa para Auto Peças Morumbi!');
  };

  const handleDiscardOrder = (id: string) => {
    setQuickFixes((prev) => prev.filter((item) => item.id !== id));
    setPendingRows((prev) => prev - 1);
    triggerToast('Remessa descartada da rota.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFileName(file.name);
      setFileSize(`${(file.size / (1024 * 1024)).toFixed(1)} MB`);
      triggerToast(`Arquivo ${file.name} carregado e processado pela IA!`);
    }
  };

  return (
    <div className="flex flex-col w-full px-gutter-mobile gap-space-md max-w-5xl mx-auto pb-32 pt-2">
      {/* Contextual Header */}
      <div className="flex flex-col gap-space-2xs mt-space-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-space-xs">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[20px]">file_upload</span>
            </div>
            <div>
              <span className="font-label-sm text-label-sm text-primary uppercase tracking-wider">
                Etapa 1 de 3 • Ingestão
              </span>
              <h1 className="font-headline-lg text-headline-lg text-on-surface">Importar Entregas</h1>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm flex items-center gap-1 shadow-sm border border-outline-variant/15">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
            IA VRP Ativa
          </span>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          Carregue manifestos em Excel (.xlsx, .xls) ou CSV. Normalizamos colunas e geolocalizamos em segundos.
        </p>
      </div>

      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".xlsx,.xls,.csv"
        className="hidden"
      />

      {/* Dropzone / Active File Card */}
      <div className="relative overflow-hidden rounded-2xl bg-surface-container p-space-md shadow-md border border-outline-variant/15">
        <div className="absolute -right-12 -top-12 w-36 h-36 bg-primary/10 rounded-full blur-2xl pointer-events-none"></div>

        {/* Loaded File Pill */}
        <div className="flex items-center justify-between p-space-sm bg-surface-container-high rounded-xl mb-space-sm border border-outline-variant/20">
          <div className="flex items-center gap-space-sm min-w-0">
            <div className="w-11 h-11 rounded-lg bg-secondary-container/20 text-secondary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]">description</span>
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-headline-md text-headline-md text-on-surface truncate">
                  {fileName}
                </span>
                <span className="material-symbols-outlined text-secondary text-[16px] shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>
                  check_circle
                </span>
              </div>
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                {fileSize} • {totalRows.toLocaleString('pt-BR')} linhas detectadas
              </span>
            </div>
          </div>
          <button
            onClick={() => fileInputRef.current?.click()}
            aria-label="Remover ou trocar arquivo"
            className="w-9 h-9 rounded-full bg-surface-container-highest text-on-surface-variant hover:text-on-surface flex items-center justify-center shrink-0 active:scale-90 transition-transform"
            title="Carregar outro arquivo"
          >
            <span className="material-symbols-outlined text-[18px]">cached</span>
          </button>
        </div>

        {/* Dropzone Alternative / Replacement */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="p-space-md rounded-xl bg-surface-container-lowest/60 border border-dashed border-outline-variant/40 flex flex-col items-center justify-center text-center gap-space-2xs cursor-pointer group hover:bg-surface-container-lowest hover:border-primary/50 transition-all"
        >
          <div className="w-10 h-10 rounded-full bg-surface-container-high group-hover:bg-primary/20 group-hover:text-primary transition-colors flex items-center justify-center text-on-surface-variant">
            <span className="material-symbols-outlined text-[22px]">cloud_upload</span>
          </div>
          <p className="font-label-lg text-label-lg text-on-surface">Arraste outro arquivo ou toque aqui</p>
          <span className="font-body-sm text-body-sm text-on-surface-variant">Suporta XLS, XLSX e CSV até 25MB</span>
        </div>

        {/* Preset Template Selector */}
        <div className="mt-space-md pt-space-sm flex flex-col gap-space-xs border-t border-outline-variant/15">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-1">
              <span className="material-symbols-outlined text-[15px] text-tertiary">auto_awesome</span>
              Template De/Para Pré-definido
            </span>
            <button 
              onClick={() => triggerToast('Template salvo para reutilização futura!')}
              className="font-label-sm text-label-sm text-primary hover:underline flex items-center gap-0.5"
            >
              <span>Salvar novo</span>
              <span className="material-symbols-outlined text-[14px]">bookmark_add</span>
            </button>
          </div>

          <div className="flex items-center justify-between p-space-sm bg-surface-container-high rounded-full border border-outline-variant/20">
            <div className="flex items-center gap-2 min-w-0 pl-1">
              <span className="material-symbols-outlined text-tertiary text-[18px]">bookmark</span>
              <span className="font-label-md text-label-md text-on-surface truncate">{selectedTemplate}</span>
            </div>
            <button 
              onClick={() => triggerToast('Preset padrão SAP aplicado!')}
              className="px-3 py-1.5 rounded-full bg-primary-container text-on-primary-container font-label-sm text-label-sm flex items-center gap-1 shadow-sm active:scale-95"
            >
              <span>Aplicado</span>
              <span className="material-symbols-outlined text-[14px]">done</span>
            </button>
          </div>
        </div>
      </div>

      {/* Cargo Diagnostic Card */}
      <div className="rounded-2xl bg-surface-container p-space-md shadow-md flex flex-col gap-space-sm border border-outline-variant/15">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-space-xs">
            <span className="material-symbols-outlined text-primary text-[20px]">analytics</span>
            <span className="font-headline-md text-headline-md text-on-surface">Diagnóstico da Carga</span>
          </div>
          <span className="font-label-sm text-label-sm text-secondary bg-secondary/10 px-2 py-0.5 rounded-full font-bold">
            {((readyRows / totalRows) * 100).toFixed(1)}% Válidos
          </span>
        </div>

        {/* Visual Progress Bar */}
        <div className="w-full h-2.5 rounded-full bg-surface-container-lowest overflow-hidden flex p-0.5">
          <div
            className="h-full bg-secondary rounded-l-full transition-all duration-500"
            style={{ width: `${(readyRows / totalRows) * 100}%` }}
          ></div>
          <div
            className="h-full bg-error rounded-r-full transition-all duration-500"
            style={{ width: `${(pendingRows / totalRows) * 100}%` }}
          ></div>
        </div>

        {/* Operational Metrics Grid */}
        <div className="grid grid-cols-3 gap-space-xs mt-space-2xs">
          <div className="p-space-sm rounded-xl bg-surface-container-high flex flex-col border border-outline-variant/10">
            <span className="font-label-sm text-label-sm text-on-surface-variant">Total Lido</span>
            <span className="font-telemetry-num text-telemetry-num text-on-surface mt-0.5">
              {totalRows.toLocaleString('pt-BR')}
            </span>
            <span className="font-body-sm text-body-sm text-on-surface-variant">remessas</span>
          </div>

          <div className="p-space-sm rounded-xl bg-surface-container-high flex flex-col border border-outline-variant/10">
            <div className="flex items-center justify-between">
              <span className="font-label-sm text-label-sm text-on-surface-variant">Prontos</span>
              <span className="material-symbols-outlined text-secondary text-[16px]">check_circle</span>
            </div>
            <span className="font-telemetry-num text-telemetry-num text-secondary mt-0.5">
              {readyRows.toLocaleString('pt-BR')}
            </span>
            <span className="font-body-sm text-body-sm text-secondary/80">
              {((readyRows / totalRows) * 100).toFixed(1)}% aptos
            </span>
          </div>

          <button
            onClick={() => {
              const el = document.getElementById('quick-fix-section');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="p-space-sm rounded-xl bg-surface-container-high flex flex-col text-left active:scale-[0.98] transition-transform border border-outline-variant/10 hover:border-error/40"
          >
            <div className="flex items-center justify-between w-full">
              <span className="font-label-sm text-label-sm text-error">Revisão</span>
              <span className="material-symbols-outlined text-error text-[16px] animate-pulse">warning</span>
            </div>
            <span className="font-telemetry-num text-telemetry-num text-error mt-0.5">{pendingRows}</span>
            <span className="font-body-sm text-body-sm text-error/90 underline decoration-dotted">Ver pendentes</span>
          </button>
        </div>
      </div>

      {/* Smart Column Mapping De/Para */}
      <div className="rounded-2xl bg-surface-container p-space-md shadow-md flex flex-col gap-space-sm border border-outline-variant/15">
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-primary text-[20px]">hub</span>
              <span className="font-headline-md text-headline-md text-on-surface">Mapeamento De/Para</span>
            </div>
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              {mappings.length} colunas mapeadas com sucesso
            </span>
          </div>
          <button 
            onClick={() => triggerToast('Configuração de normalização de cabeçalhos')}
            className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-[18px]">tune</span>
          </button>
        </div>

        <div className="flex flex-col gap-space-xs mt-space-2xs">
          {mappings.map((m, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-space-sm rounded-xl bg-surface-container-high border border-outline-variant/10"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-1 rounded bg-surface-container-lowest font-label-sm text-label-sm text-primary font-mono truncate max-w-[110px]">
                  {m.csvColumn}
                </span>
                <span className="material-symbols-outlined text-outline text-[16px] shrink-0">arrow_forward</span>
                <span className="font-label-md text-label-md text-on-surface truncate">{m.systemField}</span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full font-label-sm text-label-sm flex items-center gap-1 shrink-0 ${
                  m.type === 'time'
                    ? 'bg-tertiary/20 text-tertiary'
                    : 'bg-secondary/15 text-secondary'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    m.type === 'time' ? 'bg-tertiary' : 'bg-secondary'
                  }`}
                ></span>
                {m.matchScore}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Fix Inline Section */}
      <div id="quick-fix-section" className="rounded-2xl bg-surface-container p-space-md shadow-md flex flex-col gap-space-sm border border-outline-variant/15 mb-space-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-space-xs">
            <div className="w-7 h-7 rounded-full bg-error/15 text-error flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[16px]">error</span>
            </div>
            <div>
              <span className="font-headline-md text-headline-md text-on-surface">Correção Rápida</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant block">
                Resolva pendências inline antes de gerar o VRP
              </span>
            </div>
          </div>
          <span className="font-label-sm text-label-sm text-error bg-error/15 px-2.5 py-1 rounded-full font-bold">
            {pendingRows} Falhas
          </span>
        </div>

        {/* Issue 1: Missing Number */}
        {!isFix1Saved && (
          <div className="p-space-sm rounded-xl bg-surface-container-high flex flex-col gap-space-xs border border-outline-variant/15">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded bg-surface-container-lowest font-mono font-bold text-label-sm text-primary">
                  #10423
                </span>
                <span className="font-label-md text-label-md text-on-surface truncate">Supermercado Nova Estrela</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-error/15 text-error font-label-sm text-label-sm shrink-0">
                Número ausente
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-on-surface-variant font-body-sm text-body-sm">
              <span className="material-symbols-outlined text-[15px] shrink-0">pin_drop</span>
              <span className="truncate">Rua das Flores, s/n • Bairro Pinheiros • SP</span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={fixNumberInput}
                  onChange={(e) => setFixNumberInput(e.target.value)}
                  placeholder="Digite o número (ex: 412)"
                  className="w-full h-11 px-3 rounded-full bg-surface-container-lowest text-on-surface font-body-md text-body-md placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                />
              </div>
              <button
                onClick={handleFixNumber}
                className="h-11 px-4 rounded-full bg-primary-container text-on-primary-container font-label-md text-label-md hover:bg-primary-container/90 active:scale-95 transition-all shrink-0 flex items-center gap-1 shadow-sm"
              >
                <span className="material-symbols-outlined text-[18px]">check</span>
                <span>Corrigir</span>
              </button>
            </div>
          </div>
        )}

        {/* Issue 2: Invalid CEP */}
        {!isFix2Resolved && (
          <div className="p-space-sm rounded-xl bg-surface-container-high flex flex-col gap-space-xs border border-outline-variant/15">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded bg-surface-container-lowest font-mono font-bold text-label-sm text-primary">
                  #10488
                </span>
                <span className="font-label-md text-label-md text-on-surface truncate">Auto Peças Morumbi Ltda</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-tertiary/15 text-tertiary font-label-sm text-label-sm shrink-0">
                CEP Inválido
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-on-surface-variant font-body-sm text-body-sm">
              <span className="material-symbols-outlined text-[15px] text-error shrink-0">wrong_location</span>
              <span className="truncate">CEP 00000-000 • Geocodificação não conclusiva</span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <button
                onClick={handleFixMapPin}
                className="w-full h-11 px-4 rounded-full bg-surface-container-highest hover:bg-surface-bright text-on-surface font-label-md text-label-md active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px] text-tertiary">map</span>
                <span>Buscar e Marcar no Mapa</span>
              </button>
              <button
                onClick={() => handleDiscardOrder('fix-2')}
                className="w-11 h-11 rounded-full bg-surface-container-highest hover:bg-surface-bright text-error flex items-center justify-center shrink-0 active:scale-90"
                title="Descartar da rota"
              >
                <span className="material-symbols-outlined text-[18px]">delete</span>
              </button>
            </div>
          </div>
        )}

        {isFix1Saved && isFix2Resolved && (
          <div className="p-3 rounded-xl bg-secondary/10 border border-secondary/20 flex items-center gap-2 text-secondary">
            <span className="material-symbols-outlined text-[20px]">task_alt</span>
            <span className="font-label-md text-label-md">Todas as inconsistências críticas prioritárias foram tratadas!</span>
          </div>
        )}

        {/* Show other issues toggle */}
        <button
          onClick={() => setShowOtherIssues(!showOtherIssues)}
          className="w-full py-2.5 rounded-full bg-surface-container-high/60 hover:bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm flex items-center justify-center gap-1 transition-colors"
        >
          <span>{showOtherIssues ? 'Ocultar inconsistências secundárias' : 'Ver outras 38 inconsistências'}</span>
          <span className={`material-symbols-outlined text-[16px] transition-transform ${showOtherIssues ? 'rotate-180' : ''}`}>
            expand_more
          </span>
        </button>

        {showOtherIssues && (
          <div className="space-y-2 pt-1 border-t border-outline-variant/15 text-body-sm text-on-surface-variant">
            <div className="p-2 rounded-lg bg-surface-container-high flex justify-between items-center">
              <span>#10512 - Drogaria São Paulo (Bairro não informado)</span>
              <span className="text-secondary font-semibold">Auto-completado pelo CEP</span>
            </div>
            <div className="p-2 rounded-lg bg-surface-container-high flex justify-between items-center">
              <span>#10544 - Padaria Central (Janela após horário comercial)</span>
              <span className="text-tertiary font-semibold">Alerta de entrega noturna</span>
            </div>
          </div>
        )}
      </div>

      {/* Floating Ergonomic Action Bar */}
      <div className="fixed bottom-20 inset-x-0 px-gutter-mobile z-40 max-w-lg mx-auto">
        <div className="p-2 rounded-full bg-surface-container-high/90 backdrop-blur-md shadow-2xl flex items-center gap-2 border border-outline-variant/25">
          <div className="flex-1 pl-3 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-headline-md text-headline-md text-on-surface font-bold">
                {readyRows.toLocaleString('pt-BR')}
              </span>
              <span className="font-label-sm text-label-sm text-secondary font-semibold">prontos</span>
            </div>
            <span className="font-body-sm text-body-sm text-on-surface-variant truncate block">
              {pendingRows} ignorados / em fila de revisão
            </span>
          </div>
          <button
            onClick={() => onNavigate('otimizar-vrp')}
            className="h-14 px-5 rounded-full bg-gradient-to-r from-primary-container to-inverse-primary text-on-primary-container font-label-lg text-label-lg active:scale-[0.98] transition-all flex items-center gap-2 shadow-lg shadow-primary-container/30 shrink-0"
          >
            <span>Avançar</span>
            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
          </button>
        </div>
      </div>

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-28 inset-x-4 mx-auto max-w-sm p-3 rounded-xl bg-primary text-on-primary shadow-2xl flex items-center gap-2 z-50 animate-in fade-in slide-in-from-bottom-2">
          <span className="material-symbols-outlined text-[20px]">info</span>
          <span className="font-label-md text-label-md">{toastMsg}</span>
        </div>
      )}
    </div>
  );
};

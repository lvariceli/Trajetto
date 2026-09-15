import React, { useState } from 'react';
import { AppMode } from '../types';

interface DirectUrlShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentMode: AppMode;
}

export const DirectUrlShareModal: React.FC<DirectUrlShareModalProps> = ({
  isOpen,
  onClose,
  currentMode,
}) => {
  const [copied, setCopied] = useState<string | null>(null);

  if (!isOpen) return null;

  const baseUrl = window.location.origin + window.location.pathname;
  const driverStandaloneUrl = `${baseUrl}?mode=motorista&standalone=true`;
  const driverDirectUrl = `${baseUrl}?mode=motorista`;
  const empresaDirectUrl = `${baseUrl}?mode=empresa`;

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 2500);
    } catch {
      // Fallback
      prompt('Copie o link abaixo:', text);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-lg bg-surface-container-high rounded-2xl border border-outline-variant/30 shadow-2xl p-5 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-secondary/20 text-secondary flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-[20px]">share</span>
            </div>
            <div>
              <h3 className="font-headline-md text-headline-md font-bold text-on-surface">
                Acesso Direto ao App do Motorista
              </h3>
              <p className="text-body-xs text-on-surface-variant">
                Compartilhe o link direto com o motorista ou abra no celular
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Links options */}
        <div className="space-y-3">
          {/* Standalone Driver Mode (Zero central clutter) */}
          <div className="p-3.5 rounded-xl bg-surface-container border border-secondary/30 hover:border-secondary/60 transition-all space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-on-surface text-body-sm flex items-center gap-1.5 text-secondary">
                <span className="material-symbols-outlined text-[18px]">smartphone</span>
                Modo PWA Motorista Exclusivo (Recomendado para Celular)
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-secondary/20 text-secondary">
                100% Limpo
              </span>
            </div>
            <p className="text-body-xs text-on-surface-variant">
              Abre direto no app do motorista sem a barra de gestão da central. Ideal para instalar na tela inicial do celular.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={driverStandaloneUrl}
                className="w-full text-xs font-mono bg-surface-container-highest text-on-surface px-2.5 py-2 rounded-lg border border-outline-variant/25 focus:outline-none select-all"
              />
              <button
                onClick={() => copyToClipboard(driverStandaloneUrl, 'standalone')}
                className="px-3 py-2 rounded-lg bg-secondary text-on-secondary text-xs font-bold shrink-0 flex items-center gap-1 shadow-sm hover:brightness-105 active:scale-95"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {copied === 'standalone' ? 'check' : 'content_copy'}
                </span>
                <span>{copied === 'standalone' ? 'Copiado!' : 'Copiar'}</span>
              </button>
              <a
                href={driverStandaloneUrl}
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-lg bg-surface-container-highest hover:bg-surface-variant text-on-surface text-xs shrink-0 flex items-center justify-center"
                title="Abrir em nova aba"
              >
                <span className="material-symbols-outlined text-[18px]">open_in_new</span>
              </a>
            </div>
          </div>

          {/* Standard Driver Link */}
          <div className="p-3 rounded-xl bg-surface-container border border-outline-variant/20 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-on-surface text-body-xs flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-on-surface-variant">link</span>
                Link Rápido Motorista (com alternador de visão)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={driverDirectUrl}
                className="w-full text-xs font-mono bg-surface-container-highest text-on-surface px-2.5 py-1.5 rounded-lg border border-outline-variant/25 focus:outline-none select-all"
              />
              <button
                onClick={() => copyToClipboard(driverDirectUrl, 'direct')}
                className="px-2.5 py-1.5 rounded-lg bg-surface-container-highest hover:bg-surface-variant text-on-surface text-xs font-semibold shrink-0 flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {copied === 'direct' ? 'check' : 'content_copy'}
                </span>
                <span>{copied === 'direct' ? 'Copiado!' : 'Copiar'}</span>
              </button>
            </div>
          </div>

          {/* Empresa Link */}
          <div className="p-3 rounded-xl bg-surface-container border border-outline-variant/20 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-on-surface text-body-xs flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-primary">business</span>
                Link Gestão Central / Empresa
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={empresaDirectUrl}
                className="w-full text-xs font-mono bg-surface-container-highest text-on-surface px-2.5 py-1.5 rounded-lg border border-outline-variant/25 focus:outline-none select-all"
              />
              <button
                onClick={() => copyToClipboard(empresaDirectUrl, 'empresa')}
                className="px-2.5 py-1.5 rounded-lg bg-surface-container-highest hover:bg-surface-variant text-on-surface text-xs font-semibold shrink-0 flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {copied === 'empresa' ? 'check' : 'content_copy'}
                </span>
                <span>{copied === 'empresa' ? 'Copiado!' : 'Copiar'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="p-3 rounded-xl bg-surface-container-highest/60 border border-outline-variant/15 text-body-xs text-on-surface-variant space-y-1">
          <div className="font-bold text-on-surface flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px] text-secondary">tips_and_updates</span>
            <span>Dica de Uso no Celular (PWA)</span>
          </div>
          <p>
            No navegador do celular (Chrome ou Safari), abra o link do motorista, clique em <strong>Compartilhar / Opções</strong> e selecione <strong>"Adicionar à Tela de Início"</strong>. O Trajetto Driver funcionará como um app nativo sem barras de navegador.
          </p>
        </div>

        {/* Footer */}
        <div className="pt-2 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-surface-container-highest text-on-surface font-label-md font-bold text-body-sm hover:bg-surface-variant transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

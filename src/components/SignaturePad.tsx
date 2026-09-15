/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Captura de assinatura no toque.
 *
 * Usa Pointer Events, que cobrem dedo, caneta e mouse com o mesmo código, e
 * desenha em resolução de dispositivo para a rubrica não sair serrilhada no
 * comprovante. Devolve a assinatura como data URL PNG com fundo transparente.
 */

import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';

export interface SignaturePadHandle {
  clear: () => void;
  toDataUrl: () => string | null;
  isEmpty: () => boolean;
}

interface SignaturePadProps {
  height?: number;
  strokeColor?: string;
  onChange?: (hasContent: boolean) => void;
}

export const SignaturePad = React.forwardRef<SignaturePadHandle, SignaturePadProps>(
  ({ height = 140, strokeColor = '#4edea3', onChange }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const drawingRef = useRef(false);
    const [hasContent, setHasContent] = useState(false);

    /** Reajusta o bitmap ao tamanho real em pixels do dispositivo. */
    const resize = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ratio = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0) return;

      canvas.width = Math.round(rect.width * ratio);
      canvas.height = Math.round(height * ratio);

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(ratio, ratio);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = strokeColor;
    }, [height, strokeColor]);

    useEffect(() => {
      resize();
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }, [resize]);

    const pointFrom = (event: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };

    const handleDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
      const ctx = canvasRef.current?.getContext('2d');
      if (!ctx) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      drawingRef.current = true;
      const { x, y } = pointFrom(event);
      ctx.beginPath();
      ctx.moveTo(x, y);
    };

    const handleMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
      if (!drawingRef.current) return;
      const ctx = canvasRef.current?.getContext('2d');
      if (!ctx) return;
      const { x, y } = pointFrom(event);
      ctx.lineTo(x, y);
      ctx.stroke();
      if (!hasContent) {
        setHasContent(true);
        onChange?.(true);
      }
    };

    const handleUp = () => {
      drawingRef.current = false;
    };

    const clear = useCallback(() => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasContent(false);
      onChange?.(false);
    }, [onChange]);

    useImperativeHandle(
      ref,
      () => ({
        clear,
        isEmpty: () => !hasContent,
        toDataUrl: () => (hasContent ? (canvasRef.current?.toDataURL('image/png') ?? null) : null),
      }),
      [clear, hasContent]
    );

    return (
      <div className="relative rounded-2xl border border-outline-variant/30 bg-surface-container overflow-hidden">
        <canvas
          ref={canvasRef}
          style={{ height }}
          className="w-full block touch-none cursor-crosshair"
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerLeave={handleUp}
          onPointerCancel={handleUp}
        />
        {!hasContent && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 pointer-events-none text-outline">
            <span className="material-symbols-outlined text-[22px]">draw</span>
            <span className="text-[11px]">Peça para assinar com o dedo aqui</span>
          </div>
        )}
        {hasContent && (
          <button
            type="button"
            onClick={clear}
            className="absolute top-1.5 right-1.5 min-h-[36px] px-3 rounded-full bg-surface-container-highest/90 text-error font-label-sm text-label-sm"
          >
            Limpar
          </button>
        )}
      </div>
    );
  }
);

SignaturePad.displayName = 'SignaturePad';

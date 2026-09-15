/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Utilidades de mídia e localização usadas na baixa de entrega.
 */

/** Largura máxima da foto do comprovante depois de reduzida. */
const MAX_DIMENSION = 1280;
const JPEG_QUALITY = 0.72;

/**
 * Converte a foto da câmera em uma data URL JPEG reduzida.
 *
 * Uma foto de celular tem 4 a 8 MB; enviar isso em 4G na porta do cliente
 * trava a baixa. Reduzir para ~1280px deixa o comprovante legível com uma
 * fração do tamanho, o que também importa quando a imagem fica na fila offline.
 */
export const fileToCompressedDataUrl = async (file: File): Promise<string> => {
  const dataUrl = await readFileAsDataUrl(file);
  try {
    return await downscale(dataUrl);
  } catch {
    // Navegador sem suporte a canvas/imagem: envia o original.
    return dataUrl;
  }
};

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
    reader.readAsDataURL(file);
  });

const downscale = (dataUrl: string): Promise<string> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, MAX_DIMENSION / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas indisponível.'));
        return;
      }
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', JPEG_QUALITY));
    };
    image.onerror = () => reject(new Error('Imagem inválida.'));
    image.src = dataUrl;
  });

/**
 * Lê a posição atual para carimbar o comprovante.
 * Resolve com `null` em vez de rejeitar: a entrega não pode ficar bloqueada
 * porque o GPS demorou ou o motorista negou a permissão.
 */
export const getCurrentCoords = (
  timeoutMs = 6000
): Promise<{ lat: number; lng: number } | null> =>
  new Promise((resolve) => {
    if (!('geolocation' in navigator)) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({ lat: position.coords.latitude, lng: position.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 30_000 }
    );
  });

/** Abre o app de navegação preferido do motorista com o endereço destino. */
export const navigationLinks = (address: string) => {
  const encoded = encodeURIComponent(address);
  return {
    waze: `https://waze.com/ul?q=${encoded}&navigate=yes`,
    googleMaps: `https://www.google.com/maps/dir/?api=1&destination=${encoded}&travelmode=driving`,
    geo: `geo:0,0?q=${encoded}`,
  };
};

/** Abre o WhatsApp do destinatário com uma mensagem pronta. */
export const whatsappLink = (phone: string, message: string): string => {
  const digits = phone.replace(/\D/g, '');
  const withCountry = digits.startsWith('55') ? digits : `55${digits}`;
  return `https://wa.me/${withCountry}?text=${encodeURIComponent(message)}`;
};

/** Copia texto usando a API moderna com fallback para navegadores antigos. */
export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // cai no fallback abaixo
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
};

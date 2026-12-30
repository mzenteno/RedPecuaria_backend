import { jsPDF } from 'jspdf';

export interface PdfLogo {
  dataUrl: string;
  width: number;
  height: number;
  /** Formato para `doc.addImage` ('PNG', 'JPEG', 'WEBP'). */
  format: string;
}

const SUPPORTED_FORMATS = new Set(['PNG', 'JPEG', 'JPG', 'WEBP']);

/**
 * Versión Node de `frontend/src/lib/pdf-logo.ts`. En el navegador el logo se
 * redibuja en un `<canvas>` (eso además convierte un SVG a PNG); en Node no
 * hay canvas, así que se usa el `data:` URI guardado en la empresa tal cual
 * y jsPDF lee sus dimensiones. PNG, JPEG y WEBP funcionan; un logo SVG no se
 * puede dibujar sin canvas y se omite (el PDF sale sin logo, igual que si la
 * empresa no tuviera uno).
 *
 * Devuelve `null` ante cualquier error — un logo roto no debe impedir
 * generar el PDF, solo se lo salta (mismo criterio que la web).
 */
export function loadCompanyLogo(url: string): PdfLogo | null {
  try {
    if (!url.startsWith('data:image/') || url.startsWith('data:image/svg'))
      return null;
    const properties = new jsPDF().getImageProperties(url);
    const format = String(properties.fileType).toUpperCase();
    if (
      !SUPPORTED_FORMATS.has(format) ||
      !properties.width ||
      !properties.height
    )
      return null;
    return {
      dataUrl: url,
      width: properties.width,
      height: properties.height,
      format: format === 'JPG' ? 'JPEG' : format,
    };
  } catch {
    return null;
  }
}

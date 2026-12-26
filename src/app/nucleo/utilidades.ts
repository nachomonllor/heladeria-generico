// Funciones chicas de formato que usan varios componentes.
import { region, tr } from '../idiomas/idioma';
import { Negocio, RenglonPedido, Textos } from './modelos';

/** Textos de respaldo por si a un módulo o rubro le falta alguno. */
export const TEXTOS_BASE: Textos = {
  item_singular: 'producto',
  item_plural: 'productos',
  menu_items: 'Productos',
  titulo_items: 'Lo que ofrecemos',
  texto_items: '',
  solicitud_singular: 'pedido',
  solicitud_plural: 'pedidos',
  menu_formulario: 'Hacer pedido',
  titulo_formulario: 'Hacé tu pedido',
  texto_formulario: '',
  boton_formulario: 'Enviar',
  etiqueta_fecha: '¿Para qué día?',
  etiqueta_hora: 'Horario preferido',
  etiqueta_notas: 'Aclaraciones',
  aviso: '',
  saludo_whatsapp: '¡Hola!',
  titulo_manana: 'Para mañana',
  eslogan: '',
  presentacion: '',
  texto_pie: '',
};

/** Junta los textos: lo del negocio pisa al rubro y el rubro al módulo. Los vacíos no pisan. */
export function juntarTextos(...capas: Partial<Textos>[]): Textos {
  const resultado: Textos = { ...TEXTOS_BASE };
  for (const capa of capas) {
    for (const [clave, valor] of Object.entries(capa ?? {})) {
      if (typeof valor === 'string' && valor.trim() !== '' && clave in resultado) {
        resultado[clave as keyof Textos] = valor;
      }
    }
  }
  return resultado;
}

/** 'producto' -> 'Producto'. */
export function mayuscula(texto: string): string {
  return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : texto;
}

/** Precio con la moneda del negocio: '$ 12.500'. Sin precio -> ''. */
export function formatearPrecio(valor: number | null | undefined, moneda: string): string {
  if (valor === null || valor === undefined) return '';
  if (Number(valor) === 0) return tr('Gratis');
  return `${moneda} ${Number(valor).toLocaleString(region(), { maximumFractionDigits: 2 })}`;
}

/** Cantidades sin ceros de más: 2 -> '2', 1.5 -> '1,5'. */
export function formatearCantidad(valor: number): string {
  return Number(valor).toLocaleString(region(), { maximumFractionDigits: 2 });
}

/** '2026-11-14' -> 'sábado 14 de noviembre'. */
export function formatearDia(fecha: string | null | undefined, corto = false): string {
  if (!fecha) return '';
  const [a, m, d] = fecha.slice(0, 10).split('-').map(Number);
  const dia = new Date(a, (m ?? 1) - 1, d ?? 1);
  return dia.toLocaleDateString(region(), corto ? { day: 'numeric', month: 'numeric' } : { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Fecha y hora de un registro: '14/11 22:30'. */
export function formatearMomento(iso: string | null | undefined): string {
  if (!iso) return '';
  const momento = new Date(iso);
  const dia = momento.toLocaleDateString(region(), { day: 'numeric', month: 'numeric', year: '2-digit' });
  const hora = momento.toLocaleTimeString(region(), { hour: '2-digit', minute: '2-digit' });
  return tr('{dia} a las {hora}', { dia, hora });
}

/** Fecha de hoy en formato 'aaaa-mm-dd' (hora local del navegador). */
export function hoy(): string {
  const d = new Date();
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

/** Iniciales para el logo automático: 'Nube de Azúcar (demo)' -> 'NA'. */
export function iniciales(nombre: string): string {
  const palabras = nombre
    .replace(/\(.*?\)/g, ' ')
    .split(/[\s,.·-]+/)
    .filter((p) => p.length > 2 || /^[A-ZÁÉÍÓÚÑ]/.test(p))
    .filter((p) => !/^(de|del|la|las|el|los|y|en)$/i.test(p));
  const letras = palabras.slice(0, 2).map((p) => p.charAt(0).toUpperCase());
  return letras.join('') || nombre.trim().charAt(0).toUpperCase() || '·';
}

/**
 * Saca de un mensaje de error lo que podría ser de una persona: emails,
 * teléfonos (números de 6 cifras o más) y lo que va después del ? en una dirección.
 */
export function sinDatosPersonales(texto: string): string {
  return texto
    .replace(/[^\s@<>"']+@[^\s@<>"',;]+/g, '[email]')
    .replace(/(https?:\/\/[^\s?#"']+)[?#][^\s"']*/g, '$1')
    .replace(/\+?\d(?:[\s().-]?\d){5,}/g, '[número]')
    .slice(0, 300);
}

/** Solo los dígitos de un teléfono (para wa.me). */
export function soloDigitos(telefono: string): string {
  return (telefono ?? '').replace(/\D/g, '');
}

/** Link de WhatsApp con el mensaje ya escrito. */
export function enlaceWhatsapp(numero: string, mensaje = ''): string {
  const texto = mensaje ? `?text=${encodeURIComponent(mensaje)}` : '';
  return `https://wa.me/${soloDigitos(numero)}${texto}`;
}

/** Link a Google Maps: el que cargó el dueño o una búsqueda por la dirección. */
export function enlaceMapa(negocio: Pick<Negocio, 'maps_url' | 'direccion' | 'localidad' | 'nombre'>): string {
  if (negocio.maps_url.trim()) return negocio.maps_url.trim();
  const consulta = [negocio.direccion, negocio.localidad].filter((p) => p.trim()).join(', ');
  return consulta ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(consulta)}` : '';
}

/** Link al perfil de Instagram a partir de '@usuario', 'usuario' o la dirección completa. */
export function enlaceInstagram(valor: string): string {
  const v = valor.trim();
  if (!v) return '';
  return /^https?:\/\//i.test(v) ? v : `https://www.instagram.com/${v.replace(/^@/, '')}`;
}

export function enlaceFacebook(valor: string): string {
  const v = valor.trim();
  if (!v) return '';
  return /^https?:\/\//i.test(v) ? v : `https://www.facebook.com/${v.replace(/^@/, '')}`;
}

/** Total estimado de un pedido (null si ningún renglón tiene precio). */
export function totalDe(renglones: RenglonPedido[]): number | null {
  const conPrecio = renglones.filter((r) => r.precio !== null);
  if (!conPrecio.length) return null;
  return conPrecio.reduce((suma, r) => suma + (r.precio ?? 0) * r.cantidad, 0);
}

/** Texto de un renglón: '2 x Medio kilo: Limón, Chocolate'. */
export function textoRenglon(r: RenglonPedido): string {
  const nombre = r.gustos?.length ? `${tr(r.nombre)}: ${r.gustos.map((g) => tr(g)).join(', ')}` : tr(r.nombre);
  return r.cantidad === 1 ? nombre : `${formatearCantidad(r.cantidad)} x ${nombre}`;
}

/** Baja un archivo de texto al dispositivo (respaldos). */
export function descargarArchivo(nombre: string, contenido: string | Uint8Array<ArrayBuffer>, tipo = 'application/json'): void {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Copia un texto al portapapeles. Devuelve si pudo. */
export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    // Navegadores viejos o sin permiso: plan B con un textarea.
    const area = document.createElement('textarea');
    area.value = texto;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    let pudo = false;
    try {
      pudo = document.execCommand('copy');
    } catch {
      pudo = false;
    }
    area.remove();
    return pudo;
  }
}

/** Texto -> base64url (para el link de acceso directo). */
export function aBase64Url(texto: string): string {
  const bytes = new TextEncoder().encode(texto);
  let binario = '';
  bytes.forEach((b) => (binario += String.fromCharCode(b)));
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** base64url -> texto. Devuelve null si no se puede leer. */
export function deBase64Url(codigo: string): string | null {
  try {
    const base64 = codigo.replace(/-/g, '+').replace(/_/g, '/');
    const binario = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
    return new TextDecoder().decode(Uint8Array.from(binario, (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

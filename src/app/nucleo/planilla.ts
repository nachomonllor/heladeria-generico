import { armarZip } from './zip';

/**
 * Planilla de Excel (.xlsx) de una sola hoja, sin librerías.
 * Los textos van como texto: un teléfono no se convierte en número, y algo que
 * un cliente haya escrito con "=" adelante no se ejecuta como fórmula.
 */
export type Celda = string | number | null;

const escapar = (texto: string) =>
  texto
    // Caracteres de control que romperían el archivo.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

/** 0 -> A, 25 -> Z, 26 -> AA. */
function letra(columna: number): string {
  return columna < 26 ? String.fromCharCode(65 + columna) : letra(Math.floor(columna / 26) - 1) + letra(columna % 26);
}

export function armarPlanilla(nombre: string, titulos: string[], filas: Celda[][]): Uint8Array {
  const celda = (valor: Celda, fila: number, columna: number, estilo: number) => {
    const donde = `${letra(columna)}${fila}`;
    if (valor === null || valor === '') return '';
    if (typeof valor === 'number') return `<c r="${donde}" s="${estilo}"><v>${valor}</v></c>`;
    return `<c r="${donde}" s="${estilo}" t="inlineStr"><is><t xml:space="preserve">${escapar(valor)}</t></is></c>`;
  };
  const todas = [titulos as Celda[], ...filas];
  const cuerpo = todas.map((f, i) => `<row r="${i + 1}">${f.map((v, c) => celda(v, i + 1, c, i === 0 ? 1 : 0)).join('')}</row>`).join('');
  const anchos = titulos
    .map((_, c) => {
      const largo = Math.max(...todas.slice(0, 200).map((f) => String(f[c] ?? '').length));
      return `<col min="${c + 1}" max="${c + 1}" width="${Math.min(50, Math.max(9, largo + 2))}" customWidth="1"/>`;
    })
    .join('');

  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const paquete = 'http://schemas.openxmlformats.org/package/2006';
  const oficina = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const hoja = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const tipo = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return armarZip([
    {
      ruta: '[Content_Types].xml',
      contenido: `${xml}<Types xmlns="${paquete}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${tipo}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${tipo}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${tipo}.styles+xml"/></Types>`,
    },
    { ruta: '_rels/.rels', contenido: `${xml}<Relationships xmlns="${paquete}/relationships"><Relationship Id="rId1" Type="${oficina}/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { ruta: 'xl/workbook.xml', contenido: `${xml}<workbook xmlns="${hoja}" xmlns:r="${oficina}"><sheets><sheet name="${escapar(nombre)}" sheetId="1" r:id="rId1"/></sheets></workbook>` },
    {
      ruta: 'xl/_rels/workbook.xml.rels',
      contenido: `${xml}<Relationships xmlns="${paquete}/relationships"><Relationship Id="rId1" Type="${oficina}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${oficina}/styles" Target="styles.xml"/></Relationships>`,
    },
    {
      ruta: 'xl/styles.xml',
      contenido: `${xml}<styleSheet xmlns="${hoja}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>`,
    },
    {
      ruta: 'xl/worksheets/sheet1.xml',
      contenido: `${xml}<worksheet xmlns="${hoja}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${anchos}</cols><sheetData>${cuerpo}</sheetData></worksheet>`,
    },
  ]);
}

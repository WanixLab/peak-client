export interface ImportResultRow {
  name: string;
  email: string;
  username: string;
  groups: string;
  teams?: string;
  password: string;
  status: 'สำเร็จ' | 'ไม่สำเร็จ';
  detail: string;
}

/** Download the standard XLSX import result workbook with rows and temporary passwords. */
export async function downloadImportResult(
  rows: ImportResultRow[],
  filename = 'user-import-result.xlsx',
): Promise<void> {
  const isStudentResult = filename.startsWith('student-');
  const template = isStudentResult ? 'student-import-result-template.xlsx' : 'user-import-result-template.xlsx';
  const response = await fetch(`/templates/${template}`);
  if (!response.ok) throw new Error('โหลดแม่แบบผลการนำเข้าไม่สำเร็จ');
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(await response.arrayBuffer());
  const parser = new DOMParser();
  const workbookFile = zip.file('xl/workbook.xml');
  const relationshipsFile = zip.file('xl/_rels/workbook.xml.rels');
  if (!workbookFile || !relationshipsFile) throw new Error('รูปแบบแม่แบบผลการนำเข้าไม่ถูกต้อง');

  const workbookDocument = parser.parseFromString(await workbookFile.async('text'), 'application/xml');
  const resultSheet = Array.from(workbookDocument.getElementsByTagNameNS('*', 'sheet'))
    .find((sheet) => sheet.getAttribute('name') === 'ผลการนำเข้า');
  const relationshipId = resultSheet?.getAttribute('r:id')
    ?? resultSheet?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
  const relationshipsDocument = parser.parseFromString(await relationshipsFile.async('text'), 'application/xml');
  const relationship = Array.from(relationshipsDocument.getElementsByTagNameNS('*', 'Relationship'))
    .find((item) => item.getAttribute('Id') === relationshipId);
  const target = relationship?.getAttribute('Target')?.replaceAll('\\', '/');
  const worksheetPath = target?.startsWith('/')
    ? target.slice(1)
    : target ? `xl/${target.replace(/^\.\//, '')}` : null;
  const worksheetFile = worksheetPath ? zip.file(worksheetPath) : null;
  if (!worksheetFile || !worksheetPath) throw new Error('ไม่พบ sheet “ผลการนำเข้า” ในแม่แบบ');

  const xml = await worksheetFile.async('text');
  const document = parser.parseFromString(xml, 'application/xml');
  if (document.querySelector('parsererror')) throw new Error('อ่านแม่แบบผลการนำเข้าไม่สำเร็จ');
  const namespace = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const sheetData = document.getElementsByTagNameNS(namespace, 'sheetData')[0];
  if (!sheetData) throw new Error('ไม่พบตารางผลการนำเข้าในแม่แบบ');

  const findRow = (rowNumber: number): Element | undefined =>
    Array.from(sheetData.children).find(
      (element) => element.localName === 'row' && element.getAttribute('r') === String(rowNumber),
    );
  const findCell = (reference: string): Element | undefined => {
    const rowNumber = Number(reference.match(/\d+$/)?.[0]);
    return Array.from(findRow(rowNumber)?.children ?? []).find(
      (element) => element.localName === 'c' && element.getAttribute('r') === reference,
    );
  };
  // Student imports also report team membership. Insert it beside permission
  // groups and shift the remaining result columns to the right.
  const columns = document.getElementsByTagNameNS(namespace, 'cols')[0];
  if (columns) {
    for (const column of Array.from(columns.children)) {
      const index = Number(column.getAttribute('min'));
      if (index === 6) column.setAttribute('width', '28');
      if (index === 7) column.setAttribute('min', '8');
      if (index === 7) column.setAttribute('max', '8');
      if (index === 8) {
        column.setAttribute('min', '9');
        column.setAttribute('max', '9');
      }
    }
    if (!Array.from(columns.children).some((column) => column.getAttribute('min') === '7')) {
      const passwordColumn = document.createElementNS(namespace, 'col');
      passwordColumn.setAttribute('min', '7');
      passwordColumn.setAttribute('max', '7');
      passwordColumn.setAttribute('width', '26');
      passwordColumn.setAttribute('customWidth', '1');
      columns.appendChild(passwordColumn);
    }
    Array.from(columns.children)
      .sort((left, right) => Number(left.getAttribute('min')) - Number(right.getAttribute('min')))
      .forEach((column) => columns.appendChild(column));
  }
  for (const row of Array.from(sheetData.children)) {
    const rowNumber = Number(row.getAttribute('r'));
    if (rowNumber < 8) continue;
    for (const cell of Array.from(row.children)) {
      const reference = cell.getAttribute('r') ?? '';
      const match = reference.match(/^([FGH])(\d+)$/);
      if (!match) continue;
      const shifted = match[1] === 'H' ? 'I' : match[1] === 'G' ? 'H' : 'G';
      cell.setAttribute('r', `${shifted}${match[2]}`);
    }
  }
  for (const merge of Array.from(document.getElementsByTagNameNS(namespace, 'mergeCell'))) {
    const reference = merge.getAttribute('ref');
    if (reference === 'A1:H2') merge.setAttribute('ref', 'A1:I2');
    if (reference === 'A3:H3' || reference === 'A7:H7') merge.setAttribute('ref', reference.replace('H', 'I'));
  }
  const conditionalFormatting = Array.from(document.getElementsByTagNameNS(namespace, 'conditionalFormatting'))
    .find((item) => item.getAttribute('sqref') === 'A9:H208');
  if (conditionalFormatting) {
    conditionalFormatting.setAttribute('sqref', 'A9:I208');
    for (const formula of Array.from(conditionalFormatting.getElementsByTagNameNS(namespace, 'formula'))) {
      formula.textContent = formula.textContent?.replace(/\$G(\d+)/g, (_match, row: string) => `$H${row}`) ?? '';
    }
  }
  const statusFormulas = ['D5', 'G5'];
  for (const reference of statusFormulas) {
    const formula = findCell(reference)?.getElementsByTagNameNS(namespace, 'f')[0];
    if (formula) formula.textContent = formula.textContent?.replace(/G(\d+)/g, (_match, row: string) => `H${row}`) ?? '';
  }
  const headerCell = findCell('F8') ?? (() => {
    const row = findRow(8);
    if (!row) return undefined;
    const cell = document.createElementNS(namespace, 'c');
    cell.setAttribute('r', 'F8');
    cell.setAttribute('s', findCell('E8')?.getAttribute('s') ?? '62');
    row.appendChild(cell);
    return cell;
  })();
  if (headerCell) {
    headerCell.setAttribute('t', 'inlineStr');
    const inline = document.createElementNS(namespace, 'is');
    const text = document.createElementNS(namespace, 't');
    text.textContent = 'ทีม';
    inline.appendChild(text);
    headerCell.replaceChildren(inline);
  }
  for (let rowNumber = 9; rowNumber <= 208; rowNumber += 1) {
    if (findCell(`F${rowNumber}`)) continue;
    const row = findRow(rowNumber);
    if (!row) continue;
    const cell = document.createElementNS(namespace, 'c');
    cell.setAttribute('r', `F${rowNumber}`);
    cell.setAttribute('s', findCell(`E${rowNumber}`)?.getAttribute('s') ?? '67');
    row.appendChild(cell);
  }
  const dimension = document.getElementsByTagNameNS(namespace, 'dimension')[0];
  if (dimension) dimension.setAttribute('ref', dimension.getAttribute('ref')?.replace(/H(\d+)$/, 'I$1') ?? 'A1:I208');
  const setCellValue = (reference: string, value: string | number): void => {
    const rowNumber = Number(reference.match(/\d+$/)?.[0]);
    let row = findRow(rowNumber);
    if (!row) {
      row = document.createElementNS(namespace, 'row');
      row.setAttribute('r', String(rowNumber));
      sheetData.appendChild(row);
    }
    let cell = findCell(reference);
    if (!cell) {
      cell = document.createElementNS(namespace, 'c');
      cell.setAttribute('r', reference);
      row.appendChild(cell);
    }
    cell.replaceChildren();
    if (typeof value === 'number') {
      cell.removeAttribute('t');
      const cellValue = document.createElementNS(namespace, 'v');
      cellValue.textContent = String(value);
      cell.appendChild(cellValue);
      return;
    }
    if (!value) {
      cell.removeAttribute('t');
      return;
    }
    cell.setAttribute('t', 'inlineStr');
    const inlineString = document.createElementNS(namespace, 'is');
    const text = document.createElementNS(namespace, 't');
    text.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve');
    text.textContent = value;
    inlineString.appendChild(text);
    cell.appendChild(inlineString);
  };
  const setFormulaResult = (reference: string, value: number): void => {
    const cell = findCell(reference);
    if (!cell) return;
    Array.from(cell.children).filter((child) => child.localName === 'v').forEach((child) => child.remove());
    const result = document.createElementNS(namespace, 'v');
    result.textContent = String(value);
    cell.appendChild(result);
  };

  rows.forEach((row, index) => {
    const rowNumber = index + 9;
    const values: Array<string | number> = [
      index + 1, row.name, row.email, row.username, row.groups,
      row.teams ?? '', row.password, row.status, row.detail,
    ];
    'ABCDEFGHI'.split('').forEach((column, columnIndex) => {
      setCellValue(`${column}${rowNumber}`, values[columnIndex]);
    });
  });
  for (const row of Array.from(sheetData.children)) {
    const cells = Array.from(row.children).filter((child) => child.localName === 'c');
    cells.sort((left, right) => {
      const leftColumn = left.getAttribute('r')?.match(/^[A-Z]+/)?.[0] ?? '';
      const rightColumn = right.getAttribute('r')?.match(/^[A-Z]+/)?.[0] ?? '';
      return leftColumn.localeCompare(rightColumn);
    });
    cells.forEach((cell) => row.appendChild(cell));
  }
  setFormulaResult('A5', rows.length);
  setFormulaResult('D5', rows.filter((row) => row.status === 'สำเร็จ').length);
  setFormulaResult('G5', rows.filter((row) => row.status === 'ไม่สำเร็จ').length);

  zip.file(worksheetPath, new XMLSerializer().serializeToString(document));
  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

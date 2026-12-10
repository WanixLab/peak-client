import type JSZip from 'jszip';
import type { StudentImportTemplateDataDto } from '@/models/studentImport.model';

/**
 * เติมข้อมูลจากระบบลงไฟล์ฐาน public/templates/student-import-template.xlsx
 * (ไฟล์ฐานสร้างจาก peak-server: npm run template:student-import)
 *
 * - sheet “กรอกข้อมูล”: รายการ dropdown ในคอลัมน์ซ่อน L (สาขา) M (วิชา) N (ทีม),
 *   dropdown ช่อง E–H และค่าตัวอย่างในแถว 5
 * - sheet “คำแนะนำ”: ตาราง “รหัสสาขาในระบบ” ท้าย sheet (ใช้สไตล์จากแถวต้นแบบ 2 แถวสุดท้าย)
 */

const TEMPLATE_URL = '/templates/student-import-template.xlsx';
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const GUIDE_SHEET = 'คำแนะนำ';
const DATA_SHEET = 'กรอกข้อมูล';
const FIRST_DATA_ROW = 6;
const LAST_DATA_ROW = 505;
const LIST_COLUMN = { department: 'L', course: 'M', team: 'N' } as const;
/** ตรงกับ peak-server admission-year.ts */
const MIN_ADMISSION_YEAR = 2000;

interface SheetXml {
  path: string;
  doc: XMLDocument;
}

async function openSheet(zip: JSZip, name: string): Promise<SheetXml> {
  const parser = new DOMParser();
  const read = async (path: string) => {
    const file = zip.file(path);
    if (!file) throw new Error('รูปแบบเทมเพลตไม่ถูกต้อง');
    return parser.parseFromString(await file.async('text'), 'application/xml');
  };
  const workbook = await read('xl/workbook.xml');
  const relationId = Array.from(workbook.getElementsByTagNameNS(NS, 'sheet'))
    .find((sheet) => sheet.getAttribute('name') === name)
    ?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
  const relationships = await read('xl/_rels/workbook.xml.rels');
  const target = Array.from(relationships.getElementsByTagName('Relationship'))
    .find((item) => item.getAttribute('Id') === relationId)
    ?.getAttribute('Target');
  if (!target) throw new Error(`ไม่พบ sheet “${name}” ในเทมเพลต`);
  const path = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`;
  return { path, doc: await read(path) };
}

const columnIndex = (ref: string) =>
  ref.replace(/\d+/g, '').split('').reduce((total, char) => total * 26 + char.charCodeAt(0) - 64, 0);

const element = (sheet: SheetXml, name: string) => {
  const found = sheet.doc.getElementsByTagNameNS(NS, name)[0];
  if (!found) throw new Error('โครงสร้างเทมเพลตไม่ถูกต้อง');
  return found;
};

function getRow(sheet: SheetXml, rowNumber: number): Element {
  const sheetData = element(sheet, 'sheetData');
  const rows = Array.from(sheetData.getElementsByTagNameNS(NS, 'row'));
  const found = rows.find((row) => Number(row.getAttribute('r')) === rowNumber);
  if (found) return found;
  const row = sheet.doc.createElementNS(NS, 'row');
  row.setAttribute('r', String(rowNumber));
  sheetData.insertBefore(row, rows.find((item) => Number(item.getAttribute('r')) > rowNumber) ?? null);
  return row;
}

/** ใส่ค่าในเซลล์ (คงสไตล์เดิมของเซลล์ถ้ามี) — ข้อความเป็น inline string */
function setCell(sheet: SheetXml, ref: string, value: string | number) {
  const row = getRow(sheet, Number(ref.replace(/\D/g, '')));
  const cells = Array.from(row.getElementsByTagNameNS(NS, 'c'));
  let cell = cells.find((item) => item.getAttribute('r') === ref);
  if (!cell) {
    cell = sheet.doc.createElementNS(NS, 'c');
    cell.setAttribute('r', ref);
    row.insertBefore(
      cell,
      cells.find((item) => columnIndex(item.getAttribute('r') ?? '') > columnIndex(ref)) ?? null,
    );
  }
  while (cell.firstChild) cell.removeChild(cell.firstChild);
  if (typeof value === 'number') {
    cell.removeAttribute('t');
    const v = sheet.doc.createElementNS(NS, 'v');
    v.textContent = String(value);
    cell.appendChild(v);
  } else {
    cell.setAttribute('t', 'inlineStr');
    const inline = sheet.doc.createElementNS(NS, 'is');
    const text = sheet.doc.createElementNS(NS, 't');
    text.textContent = value;
    inline.appendChild(text);
    cell.appendChild(inline);
  }
}

function addValidation(
  sheet: SheetXml,
  column: string,
  formula: string,
  error?: { title: string; message: string },
) {
  const validations = element(sheet, 'dataValidations');
  const validation = sheet.doc.createElementNS(NS, 'dataValidation');
  validation.setAttribute('type', 'list');
  validation.setAttribute('allowBlank', '1');
  if (error) {
    // เลือกได้เฉพาะค่าในรายการ
    validation.setAttribute('showErrorMessage', '1');
    validation.setAttribute('errorStyle', 'stop');
    validation.setAttribute('errorTitle', error.title);
    validation.setAttribute('error', error.message);
  }
  validation.setAttribute('sqref', `${column}${FIRST_DATA_ROW}:${column}${LAST_DATA_ROW}`);
  const formula1 = sheet.doc.createElementNS(NS, 'formula1');
  formula1.textContent = formula;
  validation.appendChild(formula1);
  validations.appendChild(validation);
  validations.setAttribute('count', String(validations.getElementsByTagNameNS(NS, 'dataValidation').length));
}

function fillDataSheet(sheet: SheetXml, data: StudentImportTemplateDataDto) {
  const writeList = (column: string, values: string[]) => {
    values.forEach((value, index) => setCell(sheet, `${column}${index + 1}`, value));
    return values.length ? `$${column}$1:$${column}$${values.length}` : undefined;
  };
  const departmentRange = writeList(LIST_COLUMN.department, data.departments.map((item) => item.code));
  const courseRange = writeList(LIST_COLUMN.course, data.courses.map((item) => item.code));
  const teamRange = writeList(LIST_COLUMN.team, [...new Set(data.teams.map((item) => item.name))]);

  if (departmentRange) {
    addValidation(sheet, 'E', departmentRange, {
      title: 'รหัสสาขาไม่ถูกต้อง',
      message: 'เลือกรหัสสาขาจากรายการ (ดูชื่อสาขาที่ sheet “คำแนะนำ”)',
    });
  }
  // ปีล่าสุดอยู่บนสุด รับล่วงหน้า 1 ปี
  const maxYear = new Date().getFullYear() + 1;
  const years = Array.from({ length: maxYear - MIN_ADMISSION_YEAR + 1 }, (_, index) => maxYear - index);
  addValidation(sheet, 'F', `"${years.join(',')}"`, {
    title: 'ปีไม่ถูกต้อง',
    message: `เลือกปี ค.ศ. ระหว่าง ${MIN_ADMISSION_YEAR} ถึง ${maxYear} (ไม่ใช่ พ.ศ.)`,
  });
  // วิชา/ทีม: เลือกหรือพิมพ์เองได้ (ทีมใหม่ หรือหลายค่าคั่นด้วย |)
  if (courseRange) addValidation(sheet, 'G', courseRange);
  if (teamRange) addValidation(sheet, 'H', teamRange);

  // แถวตัวอย่างใช้ข้อมูลจริง
  const sampleCourse = data.courses[0]?.code;
  if (data.departments[0]) setCell(sheet, 'E5', data.departments[0].code);
  setCell(sheet, 'F5', data.year);
  if (sampleCourse) {
    setCell(sheet, 'G5', sampleCourse);
    const sampleTeam = data.teams.find((team) => team.course_code === sampleCourse);
    if (sampleTeam) setCell(sheet, 'H5', sampleTeam.name);
  }
}

function fillGuideSheet(sheet: SheetXml, data: StudentImportTemplateDataDto) {
  if (!data.departments.length) return; // คงแถว “ยังไม่มีสาขาในระบบ”
  const sheetData = element(sheet, 'sheetData');
  const rows = Array.from(sheetData.getElementsByTagNameNS(NS, 'row'));
  const [plain, striped] = rows.slice(-2);
  const firstRow = Number(plain.getAttribute('r'));
  plain.remove();
  striped.remove();

  const mergeCells = element(sheet, 'mergeCells');
  Array.from(mergeCells.getElementsByTagNameNS(NS, 'mergeCell'))
    .filter((merge) => Number((merge.getAttribute('ref') ?? '').match(/\d+/)?.[0]) >= firstRow)
    .forEach((merge) => merge.remove());

  data.departments.forEach((department, index) => {
    const rowNumber = firstRow + index;
    const row = (index % 2 ? striped : plain).cloneNode(true) as Element;
    row.setAttribute('r', String(rowNumber));
    Array.from(row.getElementsByTagNameNS(NS, 'c')).forEach((cell) => {
      cell.setAttribute('r', `${(cell.getAttribute('r') ?? '').replace(/\d+/g, '')}${rowNumber}`);
    });
    sheetData.appendChild(row);
    setCell(sheet, `A${rowNumber}`, department.code);
    setCell(sheet, `C${rowNumber}`, department.name);
    setCell(sheet, `D${rowNumber}`, department.faculty);
    for (const ref of [`A${rowNumber}:B${rowNumber}`, `D${rowNumber}:E${rowNumber}`]) {
      const merge = sheet.doc.createElementNS(NS, 'mergeCell');
      merge.setAttribute('ref', ref);
      mergeCells.appendChild(merge);
    }
  });
  mergeCells.setAttribute('count', String(mergeCells.getElementsByTagNameNS(NS, 'mergeCell').length));
  const dimension = sheet.doc.getElementsByTagNameNS(NS, 'dimension')[0];
  dimension?.setAttribute('ref', `A1:E${firstRow + data.departments.length - 1}`);
}

/** โหลดไฟล์ฐานจาก public/templates แล้วเติมข้อมูลจากระบบ */
export async function buildStudentImportTemplate(data: StudentImportTemplateDataDto): Promise<Blob> {
  const response = await fetch(TEMPLATE_URL);
  if (!response.ok) throw new Error('ดาวน์โหลดเทมเพลตไม่สำเร็จ');
  const { default: JSZipLib } = await import('jszip');
  const zip = await JSZipLib.loadAsync(await response.arrayBuffer());
  const guide = await openSheet(zip, GUIDE_SHEET);
  const dataSheet = await openSheet(zip, DATA_SHEET);
  fillGuideSheet(guide, data);
  fillDataSheet(dataSheet, data);
  const serializer = new XMLSerializer();
  for (const sheet of [guide, dataSheet]) zip.file(sheet.path, serializer.serializeToString(sheet.doc));
  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

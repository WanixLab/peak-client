'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Avatar, Box, Card, IconButton, Stack, Switch, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { DataGrid, type GridColDef, type GridRenderCellParams } from '@mui/x-data-grid';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { thTH } from '@mui/x-date-pickers/locales';
import { th } from 'date-fns/locale';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import LockIcon from '@mui/icons-material/LockOutlined';
import LockOpenIcon from '@mui/icons-material/LockOpenOutlined';
import PasswordIcon from '@mui/icons-material/PasswordOutlined';
import TableChartIcon from '@mui/icons-material/TableChartOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import FilterBar from '@/components/common/FilterBar';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { alert } from '@/components/alert/AlertProvider';
import { usePagePermission } from '@/components/layout/PagePermission';
import { allowedUserStatuses, allowedUserTypes } from '@/components/user/UserForm';
import { ApiError } from '@/services/apiClient';
import * as groupPermissionService from '@/services/groupPermissionService';
import * as statusService from '@/services/statusService';
import * as userService from '@/services/userService';
import type { GroupPermissionDto, RefDto, StatusDto, SystemUserDto } from '@/models';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';

const typeColors = [ACCENT.blue, ACCENT.violet, ACCENT.cyan, ACCENT.pink];

function initials(name: string): string {
  return name.split(/\s+/).map((part) => part[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
}

function typeColor(code: string | null): string {
  const value = code ?? '';
  const index = [...value].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return typeColors[index % typeColors.length];
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) return error.message;
  return 'ดำเนินการไม่สำเร็จ';
}

function isLocked(user: SystemUserDto): boolean {
  if (!user.locked_until) return false;
  const databaseLocal = user.locked_until.match(
    /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2}(?:\.\d+)?)/,
  );
  const lockedUntil = databaseLocal
    ? new Date(`${databaseLocal[1]}T${databaseLocal[2]}+07:00`)
    : new Date(user.locked_until);
  return !Number.isNaN(lockedUntil.getTime()) && lockedUntil.getTime() > Date.now();
}

function formatSuspensionDateTime(value: Date): string {
  return new Intl.DateTimeFormat('th-TH-u-ca-gregory', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(value);
}

function SuspensionUntilPicker({
  userName,
  onChange,
}: {
  userName: string;
  onChange: (value: Date | null) => void;
}) {
  const [value, setValue] = React.useState<Date | null>(null);
  const [minimumDateTime] = React.useState(() => new Date(Date.now() + 60_000));

  return (
    <Stack spacing={1.25} sx={{ width: '100%', mt: 0.5, textAlign: 'left' }}>
      <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
        “{userName}” จะไม่สามารถเข้าสู่ระบบได้ในช่วงเวลาที่กำหนด
      </Typography>
      <LocalizationProvider
        dateAdapter={AdapterDateFns}
        adapterLocale={th}
        localeText={thTH.components.MuiLocalizationProvider.defaultProps.localeText}
      >
        <DateTimePicker
          label="ระงับถึงวันและเวลา"
          value={value}
          onChange={(nextValue) => {
            setValue(nextValue);
            onChange(nextValue);
          }}
          disablePast
          minDateTime={minimumDateTime}
          format="dd/MM/yyyy HH:mm"
          ampm={false}
          minutesStep={5}
          slotProps={{
            textField: { fullWidth: true, size: 'small' },
            actionBar: { actions: ['clear', 'today', 'cancel', 'accept'] },
            popper: { disablePortal: true, sx: { zIndex: 1600 } },
          }}
          sx={{ width: '100%' }}
        />
      </LocalizationProvider>
      <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
        ไม่กรอกวันเวลา = ระงับไปจนกว่าผู้ดูแลระบบจะปลดระงับ
      </Typography>
    </Stack>
  );
}

function downloadTemplate(): void {
  const anchor = window.document.createElement('a');
  anchor.href = '/templates/user-import-template.xlsx';
  anchor.download = 'user-import-template.xlsx';
  anchor.click();
}

function generateTemporaryPassword(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return `P${Array.from(bytes, (value) => alphabet[value % alphabet.length]).join('')}a1!`;
}

interface ImportResultRow {
  name: string;
  email: string;
  username: string;
  groups: string;
  password: string;
  status: 'สำเร็จ' | 'ไม่สำเร็จ';
  detail: string;
}

async function downloadImportResult(rows: ImportResultRow[]): Promise<void> {
  const response = await fetch('/templates/user-import-result-template.xlsx');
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
  const relationshipsDocument = parser.parseFromString(
    await relationshipsFile.async('text'),
    'application/xml',
  );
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
      index + 1,
      row.name,
      row.email,
      row.username,
      row.groups,
      row.password,
      row.status,
      row.detail,
    ];
    'ABCDEFGH'.split('').forEach((column, columnIndex) => {
      setCellValue(`${column}${rowNumber}`, values[columnIndex]);
    });
  });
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
  anchor.download = 'user-import-result.xlsx';
  anchor.click();
  URL.revokeObjectURL(url);
}

function formatDatabaseDate(value: string | null): string {
  if (!value) return 'ยังไม่เคยเข้าสู่ระบบ';
  const match = value.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})/);
  return match ? `${match[1]} ${match[2]}` : value;
}

export default function UserPage() {
  const router = useRouter();
  const { canManage, isViewOnly } = usePagePermission();
  const importInputRef = React.useRef<HTMLInputElement>(null);
  const [users, setUsers] = React.useState<SystemUserDto[]>([]);
  const [statuses, setStatuses] = React.useState<StatusDto[]>([]);
  const [userTypes, setUserTypes] = React.useState<RefDto[]>([]);
  const [groups, setGroups] = React.useState<GroupPermissionDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [importing, setImporting] = React.useState(false);
  const [busyIds, setBusyIds] = React.useState<Set<string>>(() => new Set());
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState('');
  const [userType, setUserType] = React.useState('all');
  const [status, setStatus] = React.useState('all');

  const loadUsers = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [userRows, statusRows, typeRows, groupRows] = await Promise.all([
        userService.list(),
        statusService.list(),
        userService.types(),
        groupPermissionService.list({ page_size: 200 }),
      ]);
      setUsers(userRows);
      setStatuses(allowedUserStatuses(statusRows));
      setUserTypes(allowedUserTypes(typeRows));
      setGroups(groupRows.items);
    } catch (error) {
      setLoadError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let current = true;
    void Promise.all([
      userService.list(),
      statusService.list(),
      userService.types(),
      groupPermissionService.list({ page_size: 200 }),
    ])
      .then(([userRows, statusRows, typeRows, groupRows]) => {
        if (!current) return;
        setUsers(userRows);
        setStatuses(allowedUserStatuses(statusRows));
        setUserTypes(allowedUserTypes(typeRows));
        setGroups(groupRows.items);
      })
      .catch((error: unknown) => {
        if (current) setLoadError(errorMessage(error));
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, []);

  const setBusy = React.useCallback((id: string, busy: boolean) => {
    setBusyIds((current) => {
      const next = new Set(current);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const replaceUser = React.useCallback((updated: SystemUserDto) => {
    setUsers((current) => current.map((item) => (item.id === updated.id ? updated : item)));
  }, []);

  const removeUser = React.useCallback(async (user: SystemUserDto) => {
    const confirmed = await alert.confirm(
      'ลบผู้ใช้งาน',
      `ต้องการลบ “${user.name}” ใช่หรือไม่? ผู้ใช้งานจะไม่สามารถเข้าสู่ระบบได้`,
      { confirmText: 'ลบ', cancelText: 'ยกเลิก', danger: true },
    );
    if (!confirmed) return;
    setBusy(user.id, true);
    try {
      await userService.remove(user.id);
      setUsers((current) => current.filter((item) => item.id !== user.id));
      await alert.success('ลบแล้ว', `ลบผู้ใช้งาน “${user.name}” เรียบร้อย`);
    } catch (error) {
      await alert.error('ลบไม่สำเร็จ', errorMessage(error));
    } finally {
      setBusy(user.id, false);
    }
  }, [setBusy]);

  const toggleStatus = React.useCallback(async (user: SystemUserDto, active: boolean) => {
    const code = active ? 'ACTIVE' : 'INACTIVE';
    const target = statuses.find((item) => item.code.toUpperCase() === code);
    if (!target) {
      await alert.error('เปลี่ยนสถานะไม่สำเร็จ', `ไม่พบสถานะ ${code} ในระบบ`);
      return;
    }
    setBusy(user.id, true);
    try {
      replaceUser(await userService.update(user.id, { status_id: target.id }));
    } catch (error) {
      await alert.error('เปลี่ยนสถานะไม่สำเร็จ', errorMessage(error));
    } finally {
      setBusy(user.id, false);
    }
  }, [replaceUser, setBusy, statuses]);

  const toggleLock = React.useCallback(async (user: SystemUserDto) => {
    const locked = isLocked(user);
    const suspensionSelection: { current: Date | null } = { current: null };
    const confirmed = await alert.confirm(
      locked ? 'ปลดล็อกบัญชี?' : 'ระงับบัญชี?',
      locked
        ? `อนุญาตให้ “${user.name}” เข้าสู่ระบบอีกครั้ง`
        : (
          <SuspensionUntilPicker
            userName={user.name}
            onChange={(value) => { suspensionSelection.current = value; }}
          />
        ),
      { confirmText: locked ? 'ปลดล็อก' : 'ระงับบัญชี', cancelText: 'ยกเลิก', danger: !locked },
    );
    if (!confirmed) return;
    const suspendUntil = suspensionSelection.current;
    if (!locked && suspendUntil && (
      Number.isNaN(suspendUntil.getTime()) || suspendUntil.getTime() <= Date.now()
    )) {
      await alert.error('วันเวลาสิ้นสุดไม่ถูกต้อง', 'กรุณาเลือกวันและเวลาในอนาคต');
      return;
    }
    setBusy(user.id, true);
    try {
      const result = locked
        ? await userService.unlock(user.id)
        : await userService.lock(user.id, suspendUntil?.toISOString());
      setUsers((current) => current.map((item) => (
        item.id === user.id ? { ...item, locked_until: result.lockedUntil } : item
      )));
      await alert.success(
        locked ? 'ปลดล็อกแล้ว' : 'ระงับบัญชีแล้ว',
        locked
          ? `บัญชี “${user.name}” สามารถเข้าสู่ระบบได้แล้ว`
          : suspendUntil
            ? `ระงับบัญชี “${user.name}” ถึงวันที่ ${formatSuspensionDateTime(suspendUntil)}`
            : `ระงับบัญชี “${user.name}” แบบไม่มีกำหนด`,
      );
    } catch (error) {
      await alert.error('อัปเดตการล็อกไม่สำเร็จ', errorMessage(error));
    } finally {
      setBusy(user.id, false);
    }
  }, [setBusy]);

  const resetPassword = React.useCallback(async (user: SystemUserDto) => {
    const confirmed = await alert.confirm(
      'รีเซ็ตรหัสผ่าน?',
      `ระบบจะสร้างรหัสผ่านชั่วคราวใหม่ให้ “${user.name}” และออกจากระบบทุกอุปกรณ์`,
      { confirmText: 'รีเซ็ต', cancelText: 'ยกเลิก', danger: true },
    );
    if (!confirmed) return;
    setBusy(user.id, true);
    try {
      const result = await userService.resetPassword(user.id);
      setUsers((current) => current.map((item) => (
        item.id === user.id ? { ...item, must_change_password: true } : item
      )));
      await alert.success(
        'รีเซ็ตรหัสผ่านแล้ว',
        <Stack spacing={0.75} sx={{ alignItems: 'center' }}>
          <span>รหัสผ่านชั่วคราว (กรุณาคัดลอกและส่งให้ผู้ใช้งาน)</span>
          <Box component="code" sx={{ px: 1.5, py: 0.75, borderRadius: 1, bgcolor: 'action.hover', fontSize: 16 }}>
            {result.temporary_password}
          </Box>
        </Stack>,
      );
    } catch (error) {
      await alert.error('รีเซ็ตรหัสผ่านไม่สำเร็จ', errorMessage(error));
    } finally {
      setBusy(user.id, false);
    }
  }, [setBusy]);

  const importWorkbook = React.useCallback(async (file: File) => {
    setImporting(true);
    try {
      const { default: readXlsxFile, readSheetNames } = await import('read-excel-file');
      const sheetNames = await readSheetNames(file);
      if (!sheetNames.includes('กรอกข้อมูล')) {
        throw new Error('ไม่พบ sheet “กรอกข้อมูล” กรุณาใช้ไฟล์เทมเพลตจากระบบ');
      }
      const workbookRows = await readXlsxFile(file, { sheet: 'กรอกข้อมูล' });

      const expectedHeaders = ['ชื่อ-นามสกุล *', 'อีเมล *', 'ชื่อผู้ใช้ *', 'บทบาท *', 'กลุ่มสิทธิ์ *'];
      const actualHeaders = expectedHeaders.map((_header, index) => String(workbookRows[3]?.[index] ?? '').trim());
      if (actualHeaders.some((header, index) => header !== expectedHeaders[index])) {
        throw new Error('ชื่อหัวคอลัมน์ไม่ตรงกับเทมเพลต กรุณาดาวน์โหลดไฟล์ใหม่แล้วกรอกอีกครั้ง');
      }

      const typeByCode = new Map(userTypes.map((item) => [item.code?.toUpperCase(), item.id]));
      const activeStatusId = statuses.find((item) => item.code.toUpperCase() === 'ACTIVE')?.id;
      if (!activeStatusId) throw new Error('ไม่พบสถานะ ACTIVE ในระบบ');
      const groupByName = new Map(
        groups.map((group) => [group.name.trim().toLocaleLowerCase('th'), group]),
      );
      const failures: string[] = [];
      const results: ImportResultRow[] = [];

      for (let rowIndex = 5; rowIndex < workbookRows.length; rowIndex += 1) {
        const rowNumber = rowIndex + 1;
        const [name, email, username, role, groupNamesText] = [0, 1, 2, 3, 4]
          .map((column) => String(workbookRows[rowIndex]?.[column] ?? '').trim());
        if (![name, email, username, role, groupNamesText].some(Boolean)) continue;

        try {
          if (!name || !email || !username || !role || !groupNamesText) {
            throw new Error('กรอกข้อมูลที่มีเครื่องหมาย * ไม่ครบ');
          }
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error('รูปแบบอีเมลไม่ถูกต้อง');
          }
          const typeId = typeByCode.get(role.toUpperCase());
          if (!typeId) throw new Error(`บทบาท “${role}” ไม่ถูกต้อง`);

          const groupNames = groupNamesText.split(',').map((value) => value.trim()).filter(Boolean);
          const selectedGroups = groupNames.map((groupName) => {
            const group = groupByName.get(groupName.toLocaleLowerCase('th'));
            if (!group) throw new Error(`ไม่พบกลุ่มสิทธิ์ “${groupName}”`);
            return group;
          });
          const temporaryPassword = generateTemporaryPassword();
          const createdUser = await userService.create({
            name,
            email,
            username,
            password: temporaryPassword,
            user_type_id: typeId,
            status_id: activeStatusId,
            must_change_password: true,
          });
          try {
            for (const group of selectedGroups) {
              await groupPermissionService.addUsers(group.id, [createdUser.id]);
            }
          } catch (error) {
            await userService.remove(createdUser.id).catch(() => undefined);
            throw error;
          }
          results.push({
            name,
            email,
            username,
            groups: groupNamesText,
            password: temporaryPassword,
            status: 'สำเร็จ',
            detail: 'สร้างบัญชีและเพิ่มเข้ากลุ่มสิทธิ์แล้ว',
          });
        } catch (error) {
          const detail = errorMessage(error);
          failures.push(`แถว ${rowNumber}: ${detail}`);
          results.push({
            name,
            email,
            username,
            groups: groupNamesText,
            password: '',
            status: 'ไม่สำเร็จ',
            detail,
          });
        }
      }
      if (results.length === 0) {
        throw new Error('ไม่พบข้อมูล กรุณากรอกข้อมูลจริงตั้งแต่แถวที่ 6 เป็นต้นไป');
      }
      await loadUsers();
      const importedCount = results.filter((row) => row.status === 'สำเร็จ').length;
      try {
        await downloadImportResult(results);
      } catch (error) {
        await alert.warning(
          'นำเข้าข้อมูลแล้ว แต่ดาวน์โหลดผลลัพธ์ไม่สำเร็จ',
          `${errorMessage(error)} (สำเร็จ ${importedCount}, ไม่สำเร็จ ${failures.length})`,
        );
        return;
      }
      if (failures.length > 0) {
        await alert.warning(
          `นำเข้าสำเร็จ ${importedCount} รายการ, ไม่สำเร็จ ${failures.length} รายการ`,
          `${failures.slice(0, 5).join('\n')}\nระบบดาวน์โหลดไฟล์ผลลัพธ์ทั้งหมดแล้ว`,
        );
      } else {
        await alert.success(
          'นำเข้าสำเร็จ',
          `เพิ่มผู้ใช้งาน ${importedCount} รายการ และดาวน์โหลดไฟล์ผลการนำเข้าแล้ว`,
        );
      }
    } catch (error) {
      await alert.error('นำเข้าไม่สำเร็จ', errorMessage(error));
    } finally {
      setImporting(false);
    }
  }, [groups, loadUsers, statuses, userTypes]);

  const typeOptions = React.useMemo(() => [...userTypes].sort((left, right) => left.name.localeCompare(right.name, 'th')), [userTypes]);
  const statusOptions = React.useMemo(() => [...statuses].sort((left, right) => left.name.localeCompare(right.name, 'th')), [statuses]);
  const rows = React.useMemo(() => {
    const query = search.trim().toLocaleLowerCase('th');
    return users.filter((user) => {
      const matchesStatus = status === 'all'
        || (status === 'SUSPENDED' ? isLocked(user) : !isLocked(user) && user.status.id === status);
      return (userType === 'all' || user.user_type.id === userType)
        && matchesStatus
        && (!query
          || user.name.toLocaleLowerCase('th').includes(query)
          || user.email.toLocaleLowerCase('th').includes(query)
          || user.username.toLocaleLowerCase('th').includes(query));
    });
  }, [search, status, userType, users]);

  const columns = React.useMemo<GridColDef<SystemUserDto>[]>(() => {
    const base: GridColDef<SystemUserDto>[] = [
      {
        field: 'order', headerName: 'ลำดับ', width: 72, sortable: false, filterable: false,
        disableColumnMenu: true, align: 'center', headerAlign: 'center',
        renderCell: (params: GridRenderCellParams<SystemUserDto>) => params.api.getRowIndexRelativeToVisibleRows(params.id) + 1,
      },
      {
        field: 'name', headerName: 'ผู้ใช้งาน', flex: 1.5, minWidth: 250,
        renderCell: (params: GridRenderCellParams<SystemUserDto>) => {
          const avatarColor = typeColor(params.row.user_type.code);
          const hasProfile = Boolean(params.row.profile_url);
          return (
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', width: '100%', minWidth: 0, overflow: 'hidden' }}>
              <Avatar
                src={params.row.profile_url ?? undefined}
                alt={params.row.name}
                sx={{
                  width: 40,
                  height: 40,
                  flexShrink: 0,
                  fontSize: 13,
                  fontWeight: 700,
                  letterSpacing: 0.4,
                  ...(hasProfile ? {
                    bgcolor: 'action.hover',
                    border: '2px solid',
                    borderColor: 'background.paper',
                    boxShadow: (theme) => `0 0 0 1px ${alpha(theme.palette.divider, 0.8)}`,
                  } : {
                    color: avatarColor,
                    background: `linear-gradient(145deg, ${alpha(avatarColor, 0.2)}, ${alpha(avatarColor, 0.08)})`,
                    border: `1px solid ${alpha(avatarColor, 0.24)}`,
                    boxShadow: `0 3px 10px ${alpha(avatarColor, 0.14)}`,
                  }),
                }}
              >
                {initials(params.row.name)}
              </Avatar>
              <Box sx={{ display: 'flex', minWidth: 0, flex: 1, flexDirection: 'column', justifyContent: 'center' }}>
                <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.35 }} noWrap>{params.row.name}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.35 }} noWrap>{params.row.email}</Typography>
              </Box>
            </Stack>
          );
        },
      },
      { field: 'username', headerName: 'ชื่อผู้ใช้', flex: 0.8, minWidth: 140 },
      {
        field: 'user_type', headerName: 'ประเภทผู้ใช้งาน', width: 165,
        valueGetter: (_value, row) => row.user_type.name,
        renderCell: (params: GridRenderCellParams<SystemUserDto>) => (
          <Chip size="sm" variant="plain" label={params.row.user_type.name} color={typeColor(params.row.user_type.code)} />
        ),
      },
      {
        field: 'status', headerName: 'สถานะ', width: 175,
        valueGetter: (_value, row) => isLocked(row) ? 'ถูกระงับ' : row.status.name,
        renderCell: (params: GridRenderCellParams<SystemUserDto>) => {
          const locked = isLocked(params.row);
          if (locked) return <Chip size="sm" variant="plain" label="ถูกระงับ" color={ACCENT.amber} />;
          const active = params.row.status.code?.toUpperCase() === 'ACTIVE';
          return (
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
              <Switch
                size="small"
                checked={active}
                disabled={!canManage || busyIds.has(params.row.id)}
                slotProps={{ input: { 'aria-label': `เปลี่ยนสถานะ ${params.row.name}` } }}
                onChange={(_event, checked) => void toggleStatus(params.row, checked)}
              />
              <Chip
                size="sm"
                variant="plain"
                label={params.row.status.name}
                color={active ? ACCENT.green : ACCENT.red}
              />
            </Stack>
          );
        },
      },
      {
        field: 'last_login_at', headerName: 'เข้าสู่ระบบล่าสุด', minWidth: 205, flex: 0.9,
        valueFormatter: (value: string | null) => formatDatabaseDate(value),
      },
    ];
    if (canManage) {
      base.push({
        field: 'actions', headerName: 'จัดการ', width: 180, sortable: false, filterable: false,
        disableColumnMenu: true, align: 'center', headerAlign: 'center',
        renderCell: (params: GridRenderCellParams<SystemUserDto>) => {
          const locked = isLocked(params.row);
          const disabled = busyIds.has(params.row.id);
          return (
            <Stack direction="row" spacing={0.25} sx={{ height: '100%', alignItems: 'center', justifyContent: 'center' }}>
              <Tooltip title="แก้ไข">
                <span>
                  <IconButton
                    disabled={disabled}
                    size="small"
                    onClick={() => router.push(`/permission-management/user/edit/${params.row.id}`)}
                    sx={{ color: 'text.secondary', '&:hover': { color: ACCENT.amber, bgcolor: alpha(ACCENT.amber, 0.08) } }}
                  >
                    <EditIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="รีเซ็ตรหัสผ่าน">
                <span>
                  <IconButton
                    disabled={disabled}
                    size="small"
                    onClick={() => void resetPassword(params.row)}
                    sx={{ color: 'text.secondary', '&:hover': { color: ACCENT.violet, bgcolor: alpha(ACCENT.violet, 0.08) } }}
                  >
                    <PasswordIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title={locked ? 'ปลดล็อกบัญชี' : 'ระงับบัญชี'}>
                <span>
                  <IconButton
                    disabled={disabled}
                    size="small"
                    onClick={() => void toggleLock(params.row)}
                    sx={{
                      color: 'text.secondary',
                      '&:hover': {
                        color: locked ? ACCENT.green : ACCENT.blue,
                        bgcolor: alpha(locked ? ACCENT.green : ACCENT.blue, 0.08),
                      },
                    }}
                  >
                    {locked ? <LockOpenIcon fontSize="small" /> : <LockIcon fontSize="small" />}
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="ลบ">
                <span>
                  <IconButton
                    disabled={disabled}
                    size="small"
                    onClick={() => void removeUser(params.row)}
                    sx={{ color: 'text.secondary', '&:hover': { color: 'error.main', bgcolor: alpha(ACCENT.red, 0.08) } }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          );
        },
      });
    }
    return base;
  }, [busyIds, canManage, removeUser, resetPassword, router, toggleLock, toggleStatus]);

  return (
    <Stack spacing={3} sx={{ minWidth: 0 }}>
      <PageLoadingOverlay
        open={loading}
        title="กำลังโหลดรายชื่อผู้ใช้งาน"
        description="ระบบกำลังดึงข้อมูลบัญชี ประเภท และสถานะผู้ใช้งาน"
      />
      <input
        ref={importInputRef}
        hidden
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void importWorkbook(file);
        }}
      />
      <PageHeader
        title="ผู้ใช้งาน"
        description={isViewOnly ? 'ดูบัญชีและประเภทผู้ใช้งาน (สิทธิ์ดูอย่างเดียว)' : 'จัดการบัญชี ประเภท และสถานะผู้ใช้งาน'}
        actions={canManage ? (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button variant="soft" color="#188038" startIcon={TableChartIcon} onClick={downloadTemplate}>ดาวน์โหลดเทมเพลต</Button>
            <Button variant="solid" color="#188038" startIcon={TableChartIcon} loading={importing} onClick={() => importInputRef.current?.click()}>นำเข้า</Button>
            <Button variant="solid" startIcon={AddIcon} onClick={() => router.push('/permission-management/user/add')}>เพิ่มผู้ใช้งาน</Button>
          </Stack>
        ) : undefined}
      />

      {loadError && (
        <Alert severity="error" action={<Button variant="ghost" size="sm" onClick={() => void loadUsers()}>ลองใหม่</Button>}>
          {loadError}
        </Alert>
      )}

      <Card sx={(theme) => ({ ...softCard(theme), minWidth: 0, overflow: 'hidden', p: { xs: 2, sm: 3 } })}>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', lg: 'row' }, alignItems: { xs: 'stretch', lg: 'center' }, justifyContent: 'space-between', gap: 1.5, mb: 2 }}>
          <Typography variant="subtitle2">รายการผู้ใช้งาน {rows.length} รายการ</Typography>
          <FilterBar
            disableCard
            filters={[
              { key: 'userType', label: 'ประเภทผู้ใช้งาน', value: userType, onChange: setUserType, minWidth: 170, options: [{ value: 'all', label: 'ทุกประเภท' }, ...typeOptions.map((type) => ({ value: type.id, label: type.name }))] },
              { key: 'status', label: 'สถานะ', value: status, onChange: setStatus, minWidth: 140, options: [{ value: 'all', label: 'ทุกสถานะ' }, ...statusOptions.map((item) => ({ value: item.id, label: item.name })), { value: 'SUSPENDED', label: 'ถูกระงับ' }] },
            ]}
            search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาชื่อ อีเมล หรือชื่อผู้ใช้…', minWidth: 280 }}
            active={search !== '' || userType !== 'all' || status !== 'all'}
            onReset={() => { setSearch(''); setUserType('all'); setStatus('all'); }}
          />
        </Box>

        <Box sx={{ width: '100%', minWidth: 0 }}>
          <DataGrid
            rows={rows}
            columns={columns}
            loading={loading}
            getRowId={(row) => row.id}
            disableRowSelectionOnClick
            columnHeaderHeight={56}
            rowHeight={76}
            pageSizeOptions={[10, 25, 50]}
            initialState={{ pagination: { paginationModel: { pageSize: 10, page: 0 } } }}
            localeText={{ noRowsLabel: 'ไม่พบผู้ใช้งาน' }}
            sx={(theme) => ({
              border: 'none', width: '100%', minWidth: 0, minHeight: 440,
              '& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center', overflow: 'hidden', borderBottom: 'none', py: 0 },
              '& .MuiDataGrid-columnHeaders': { borderBottom: 'none' },
              '& .MuiDataGrid-footerContainer': { borderTop: 'none' },
              '& .MuiDataGrid-columnHeader': { backgroundColor: alpha(theme.palette.primary.main, 0.08) },
              '& .MuiDataGrid-columnHeaderTitle': { color: theme.palette.primary.main },
            })}
          />
        </Box>
      </Card>
    </Stack>
  );
}

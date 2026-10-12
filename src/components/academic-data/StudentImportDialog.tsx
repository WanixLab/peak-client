'use client';

import * as React from 'react';
import { Alert, Stack, Typography } from '@mui/material';
import ImportReviewDialog from '@/components/common/ImportReviewDialog';
import Chip from '@/components/common/Chip';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import { errorMessage } from '@/utils/errorMessage';
import { downloadImportResult, type ImportResultRow } from '@/utils/importResult';
import { applyStudentImport, parseStudentWorkbook, planStudentImport } from '@/utils/studentImport';
import type { StudentImportPlan } from '@/models/studentImport.model';
import { useAcademicData } from './AcademicDataProvider';

interface StudentImportDialogProps {
  open: boolean;
  onClose: () => void;
}

function generateTemporaryPassword(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return `P${Array.from(bytes, (value) => alphabet[value % alphabet.length]).join('')}a1!`;
}

export default function StudentImportDialog({ open, onClose }: StudentImportDialogProps) {
  const data = useAcademicData();
  const parsedRowsRef = React.useRef<StudentImportPlan[]>([]);
  const parseFile = React.useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.xlsx')) throw new Error('รองรับไฟล์ .xlsx เท่านั้น');
    if (file.size > 5 * 1024 * 1024) throw new Error('ขนาดไฟล์ต้องไม่เกิน 5 MB');
    const { default: readXlsxFile, readSheetNames } = await import('read-excel-file');
    if (!(await readSheetNames(file)).includes('กรอกข้อมูล')) throw new Error('ไม่พบชีต “กรอกข้อมูล” กรุณาใช้เทมเพลตของระบบ');
    const rows = parseStudentWorkbook(await readXlsxFile(file, { sheet: 'กรอกข้อมูล' }));
    const plans = planStudentImport(rows, data);
    parsedRowsRef.current = plans;
    return plans;
  }, [data]);

  const canSelect = React.useCallback((row: StudentImportPlan) => row.errors.length === 0, []);
  const confirmImport = React.useCallback(async (selectedRows: StudentImportPlan[]) => {
    try {
      const next = applyStudentImport(selectedRows, data, () => crypto.randomUUID());
      data.setStudents(next.students);
      data.setAccounts(next.accounts);
      data.setGroups(next.groups);
      const selectedKeys = new Set(selectedRows.map((row) => `${row.rowNumber}-${row.code}`));
      const temporaryPasswords = new Map(selectedRows.filter((row) => !row.accountId)
        .map((row) => [`${row.rowNumber}-${row.code}`, generateTemporaryPassword()]));
      const results: ImportResultRow[] = parsedRowsRef.current.map((row) => {
        const key = `${row.rowNumber}-${row.code}`;
        if (row.errors.length) {
          return { name: `${row.code} · ${row.name}`, email: row.email, username: row.username, groups: row.permissionNames, teams: row.teamNames, password: '', status: 'ไม่สำเร็จ', detail: row.errors.join(' / ') };
        }
        if (!selectedKeys.has(key)) {
          return { name: `${row.code} · ${row.name}`, email: row.email, username: row.username, groups: row.permissionNames, teams: row.teamNames, password: '', status: 'ไม่สำเร็จ', detail: 'ผู้ใช้เลือกไม่เพิ่มรายการนี้' };
        }
        const password = temporaryPasswords.get(key) ?? '';
        return {
          name: `${row.code} · ${row.name}`,
          email: row.email,
          username: row.username,
          groups: row.permissionNames,
          teams: row.teamNames,
          password,
          status: 'สำเร็จ',
          detail: row.accountId ? 'เชื่อมบัญชีเดิม ไม่ได้สร้างหรือเปลี่ยนรหัสผ่าน' : 'บัญชีทดลองใหม่ · รหัสผ่านชั่วคราว (จำลอง)',
        };
      });
      let resultDownloaded = true;
      try {
        await downloadImportResult(results, 'student-import-result.xlsx');
      } catch (cause) {
        resultDownloaded = false;
        await alert.warning('นำเข้าข้อมูลแล้ว แต่ดาวน์โหลดผลลัพธ์ไม่สำเร็จ', errorMessage(cause));
      }
      await alert.success(
        'นำเข้าในโหมดทดลองสำเร็จ',
        resultDownloaded
          ? `เพิ่มหรืออัปเดตข้อมูลนักศึกษา ${next.imported.length} รายการแล้ว ดาวน์โหลดไฟล์ student-import-result.xlsx เพื่อดูผลและรหัสผ่านจำลองของบัญชีใหม่ ข้อมูลจะรีเซ็ตเมื่อรีเฟรช`
          : `เพิ่มหรืออัปเดตข้อมูลนักศึกษา ${next.imported.length} รายการแล้ว แต่ดาวน์โหลดไฟล์ผลลัพธ์ไม่สำเร็จ ข้อมูลจะรีเซ็ตเมื่อรีเฟรช`,
      );
      parsedRowsRef.current = [];
    } catch (cause) {
      throw new Error(errorMessage(cause));
    }
  }, [data]);

  return (
    <ImportReviewDialog<StudentImportPlan>
      open={open}
      title="นำเข้านักศึกษา"
      description="โหมดทดลอง — เลือกไฟล์ Excel ตรวจสอบข้อมูล แล้วเลือกนักศึกษาที่ต้องการเพิ่มหรืออัปเดต ข้อมูลจำลองจะแสดงในหน้านี้และรีเซ็ตเมื่อรีเฟรช"
      parseFile={parseFile}
      getRowKey={(row) => `${row.rowNumber}-${row.code}`}
      canSelect={canSelect}
      renderRow={(row) => (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={0.5} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', py: 0.5 }}>
          <Stack spacing={0.25} sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{row.code || 'ไม่มีรหัส'} · {row.name || 'ไม่มีชื่อ'}</Typography>
            <Typography variant="caption" color="text.secondary">แถว {row.rowNumber} · {row.username || 'ไม่มีชื่อผู้ใช้'} · {row.accountId ? 'เชื่อมบัญชีเดิม' : 'สร้างบัญชีใหม่'} · {row.action === 'update' ? 'อัปเดตข้อมูล' : 'เพิ่มนักศึกษา'}</Typography>
            <Typography variant="caption" color="text.secondary">กลุ่มสิทธิ์: {row.permissionNames || '—'} · ทีม: {row.teamNames || '—'}</Typography>
            {!!row.errors.length && <Typography variant="caption" color="error.main">{row.errors.join(' / ')}</Typography>}
          </Stack>
          <Chip size="sm" color={row.errors.length ? ACCENT.red : ACCENT.green} variant="plain" label={row.errors.length ? 'ตรวจไม่ผ่าน' : 'พร้อมเพิ่ม'} />
        </Stack>
      )}
      footer={<Alert severity="info">บัญชีและสิทธิ์ของนักศึกษาใช้แสดงผลใน academic-data เท่านั้น รหัสผ่านในไฟล์ผลลัพธ์เป็นข้อมูลจำลองและใช้เข้าสู่ระบบจริงไม่ได้</Alert>}
      onConfirm={confirmImport}
      onClose={onClose}
    />
  );
}

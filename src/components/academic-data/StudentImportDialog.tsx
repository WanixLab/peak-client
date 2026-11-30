'use client';

import * as React from 'react';
import { Alert, Stack, Typography } from '@mui/material';
import ImportReviewDialog from '@/components/common/ImportReviewDialog';
import Chip from '@/components/common/Chip';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import { errorMessage } from '@/utils/errorMessage';
import { describeImportTeam, fromParsedImportRow, saveBlob, toStudentImportRequestRow } from '@/utils/studentImport';
import { ApiError } from '@/services/apiClient';
import type {
  StudentImportResultFileRow,
  StudentImportResultRowDto,
  StudentImportRow,
  StudentImportTeamDto,
} from '@/models/studentImport.model';
import * as studentService from '@/services/studentService';
import { CATEGORY_COLORS } from '@/config';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';

interface StudentImportDialogProps {
  open: boolean;
  onClose: () => void;
  /** เรียกหลังนำเข้าเสร็จ (มีแถวที่สร้างสำเร็จ) — ให้หน้ารายการรีเซ็ตตัวกรองเพื่อแสดงนักศึกษาที่เพิ่งเพิ่ม */
  onImported?: () => void;
}

/** แถวจากไฟล์ + ผลตรวจจาก POST /students/import/validate */
interface StudentImportReviewRow extends StudentImportRow {
  errors: string[];
  /** ทีมที่จะเข้าร่วม/สร้าง ตามผลตรวจของ server */
  teams: StudentImportTeamDto[];
}

/** ตรงกับขีดจำกัดของ server (413 เมื่อเกิน) */
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const rowKey = (row: StudentImportRow) => `${row.rowNumber}-${row.code}`;
const messagesOf = (result?: StudentImportResultRowDto) => result?.errors.map((error) => error.message) ?? [];

export default function StudentImportDialog({ open, onClose, onImported }: StudentImportDialogProps) {
  const parsedRowsRef = React.useRef<StudentImportReviewRow[]>([]);

  // ให้ server อ่านไฟล์ (รองรับไฟล์ที่ผ่าน Google Sheets/Numbers/LibreOffice) แล้วตรวจ (dry run)
  // — รหัสซ้ำในระบบ/ในไฟล์ รหัสสาขา และทีม ตรวจที่ server ทั้งหมด
  const parseFile = React.useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.xlsx')) throw new Error('รองรับไฟล์ .xlsx เท่านั้น');
    if (file.size > MAX_FILE_SIZE) throw new Error('ขนาดไฟล์ต้องไม่เกิน 5 MB');
    let parsed;
    try {
      parsed = await studentService.parseImportFile(file);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 413) throw new Error('ขนาดไฟล์ต้องไม่เกิน 5 MB');
      throw new Error(errorMessage(cause));
    }
    const rows = parsed.map(fromParsedImportRow);
    const validation = await studentService.validateImport(rows.map(toStudentImportRequestRow));
    const resultByRow = new Map(validation.rows.map((result) => [result.row_number, result]));
    const reviewed = rows.map((row) => {
      const result = resultByRow.get(row.rowNumber);
      const errors = messagesOf(result);
      return {
        ...row,
        errors: result && result.status !== 'valid' && !errors.length ? ['ข้อมูลไม่ถูกต้อง'] : errors,
        teams: result?.teams ?? [],
      };
    });
    parsedRowsRef.current = reviewed;
    return reviewed;
  }, []);

  const canSelect = React.useCallback((row: StudentImportReviewRow) => row.errors.length === 0, []);

  const confirmImport = React.useCallback(async (selectedRows: StudentImportReviewRow[]) => {
    let imported;
    try {
      imported = await pageLoading.run(() => studentService.importStudents(selectedRows.map(toStudentImportRequestRow)), PAGE_LOADING.import);
    } catch (cause) {
      throw new Error(errorMessage(cause));
    }
    // หน้ารายการโหลดหน้าปัจจุบันใหม่เอง (onImported) — ตารางและตัวเลขสรุปจะมีนักศึกษาที่นำเข้าแล้ว
    if (imported.succeeded) onImported?.();

    const resultByRow = new Map(imported.rows.map((result) => [result.row_number, result]));
    const selectedKeys = new Set(selectedRows.map(rowKey));
    // ทุกแถวในไฟล์ (รวมแถวที่ตรวจไม่ผ่าน/ไม่ได้เลือก) → ให้ server จัดรูปแบบไฟล์ผลลัพธ์
    const teamsText = (teams: StudentImportTeamDto[], fallback: string) =>
      teams.length ? teams.map(describeImportTeam).join('\n') : fallback;
    const results: StudentImportResultFileRow[] = parsedRowsRef.current.map((row) => {
      const base = { row_number: row.rowNumber, student_code: row.code, name: row.name, username: row.username, email: row.email, teams: teamsText(row.teams, row.teamName) };
      if (row.errors.length) return { ...base, status: 'invalid', detail: row.errors.join(' / ') };
      if (!selectedKeys.has(rowKey(row))) return { ...base, status: 'invalid', detail: 'ผู้ใช้เลือกไม่เพิ่มรายการนี้' };
      const result = resultByRow.get(row.rowNumber);
      if (result?.status !== 'created') {
        return { ...base, status: result?.status === 'invalid' ? 'invalid' : 'failed', detail: messagesOf(result).join(' / ') || 'บันทึกไม่สำเร็จ' };
      }
      return {
        ...base,
        teams: teamsText(result.teams, base.teams),
        username: result.username ?? row.username,
        temporary_password: result.temporary_password,
        status: 'created',
        detail: 'สร้างบัญชีนักศึกษาใหม่, ต้องเปลี่ยนรหัสผ่านเมื่อเข้าสู่ระบบครั้งแรก',
      };
    });
    let resultDownloaded = true;
    try {
      saveBlob(await studentService.downloadImportResultFile(results), 'student-import-result.xlsx');
    } catch (cause) {
      resultDownloaded = false;
      await alert.warning('นำเข้าข้อมูลแล้ว แต่ดาวน์โหลดผลลัพธ์ไม่สำเร็จ', errorMessage(cause));
    }
    const summary = `เพิ่มนักศึกษาสำเร็จ ${imported.succeeded} รายการ${imported.failed ? `, ไม่สำเร็จ ${imported.failed} รายการ` : ''}`;
    const passwordNote = resultDownloaded
      ? ' ดาวน์โหลดไฟล์ student-import-result.xlsx เพื่อดูผลและรหัสผ่านชั่วคราว (แสดงครั้งเดียว ไม่สามารถดูย้อนหลังได้)'
      : ' แต่ดาวน์โหลดไฟล์ผลลัพธ์ไม่สำเร็จ — รหัสผ่านชั่วคราวดูย้อนหลังไม่ได้ ให้รีเซ็ตรหัสผ่านจากหน้าจัดการผู้ใช้งาน';
    if (imported.failed) await alert.warning('นำเข้าข้อมูลเสร็จ (มีบางรายการไม่สำเร็จ)', summary + passwordNote);
    else await alert.success('นำเข้าข้อมูลสำเร็จ', summary + passwordNote);
    parsedRowsRef.current = [];
  }, [onImported]);

  return (
    <ImportReviewDialog<StudentImportReviewRow>
      open={open}
      testId="students-import"
      title="นำเข้านักศึกษา"
      description="เลือกไฟล์ Excel ระบบจะตรวจข้อมูลกับฐานข้อมูล แล้วเลือกนักศึกษาที่ต้องการเพิ่ม — แต่ละคนจะได้บัญชีผู้ใช้ประเภทนักศึกษาใหม่พร้อมรหัสผ่านชั่วคราว และเข้าทีมตามที่ระบุในไฟล์ (ทีมที่ยังไม่มีจะถูกสร้างใหม่)"
      parseFile={parseFile}
      getRowKey={rowKey}
      canSelect={canSelect}
      renderRow={(row) => (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={0.5} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', py: 0.5 }}>
          <Stack spacing={0.25} sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }} data-testid="students-import-row-name">{row.code || 'ไม่มีรหัส'} {row.name || 'ไม่มีชื่อ'}</Typography>
            <Typography variant="caption" color="text.secondary">แถว {row.rowNumber} {row.username || 'ไม่มีชื่อผู้ใช้'} สาขา {row.departmentCode || '-'} ปีที่เข้า {row.enrollYear || '-'}</Typography>
            {row.teams.length > 0 && (
              <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap', mt: 0.25 }}>
                {row.teams.map((team) => (
                  <Chip
                    key={`${team.course_code}-${team.name}`}
                    size="sm"
                    variant="plain"
                    color={team.is_new ? CATEGORY_COLORS.info.NEW : CATEGORY_COLORS.info.COUNT}
                    label={describeImportTeam(team)}
                    testId="students-import-row-team"
                  />
                ))}
              </Stack>
            )}
            {!!row.errors.length && <Typography variant="caption" color="error.main" data-testid="students-import-row-errors">{row.errors.join(' / ')}</Typography>}
          </Stack>
          <Chip size="sm" color={row.errors.length ? ACCENT.red : ACCENT.green} variant="plain" label={row.errors.length ? 'ตรวจไม่ผ่าน' : 'พร้อมเพิ่ม'} testId="students-import-row-status" />
        </Stack>
      )}
      footer={<Alert severity="info">รหัสผ่านชั่วคราวจะแสดงในไฟล์ผลลัพธ์เพียงครั้งเดียว กรุณาเก็บไฟล์ไว้ให้ดี</Alert>}
      onConfirm={confirmImport}
      onClose={onClose}
    />
  );
}

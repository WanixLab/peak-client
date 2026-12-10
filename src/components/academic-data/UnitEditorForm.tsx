"use client";

import * as React from 'react';
import { Alert, Box, Card, FormControlLabel, Radio, RadioGroup, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import BusinessIcon from '@mui/icons-material/Business';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import CloseIcon from '@mui/icons-material/CloseRounded';
import SaveIcon from '@mui/icons-material/SaveOutlined';
import AddIcon from '@mui/icons-material/AddRounded';
import Button from '@/components/common/Button';
import { HeaderActionGroup, HeaderBackAction } from '@/components/common/PageHeaderActions';
import Chip from '@/components/common/Chip';
import PageHeader from '@/components/common/PageHeader';
import { alert } from '@/components/alert/AlertProvider';
import { confirmLeave } from '@/utils/confirmLeave';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import type { DepartmentDto, FacultyDto } from '@/models';
import { buildUnitFormSchema, type UnitDraft } from '@/components/validate/orgUnitForm';
import { FormTestIdProvider, RHFSelect, RHFText } from './formKit';
import FormActionBar from '@/components/common/FormActionBar';
import SectionHeader from '@/components/common/SectionHeader';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';

export type { UnitDraft };

export default function UnitEditorForm({ mode, initial, currentId, faculties, departments, onClose, onSubmit, onAddDepartment }: {
  mode: 'add' | 'edit';
  initial: UnitDraft;
  /** หน่วยงานที่กำลังแก้ไข — ไม่นับว่าซ้ำกับตัวเอง */
  currentId?: string;
  faculties: FacultyDto[];
  departments: DepartmentDto[];
  onClose: () => void | Promise<void>;
  onSubmit: (draft: UnitDraft) => void | Promise<void>;
  /** แก้ไขคณะ: ไปหน้าเพิ่มสาขาโดยเลือกคณะนี้ไว้ให้ */
  onAddDepartment?: () => void | Promise<void>;
}) {
  const schema = React.useMemo(() => buildUnitFormSchema(faculties, departments, currentId), [faculties, departments, currentId]);
  const { control, handleSubmit, setValue, trigger, formState: { errors, isDirty, isSubmitting, touchedFields } } = useForm<UnitDraft>({
    resolver: zodResolver(schema), defaultValues: initial, mode: 'onTouched',
  });
  // เปลี่ยนคณะต้นสังกัด → เช็กซ้ำรหัส/ชื่อที่กรอกไว้กับคณะใหม่
  const revalidate = () => {
    const fields = (['code', 'name'] as const).filter((field) => touchedFields[field]);
    if (fields.length) void trigger(fields);
  };
  const { kind, parentId } = useWatch({ control });
  const isDepartment = kind === 'department';
  const parent = faculties.find((faculty) => faculty.id === parentId);
  const label = isDepartment ? 'ภาควิชา / สาขา' : 'คณะ';
  const accent = isDepartment ? ACCENT.cyan : ACCENT.violet;
  const Icon = isDepartment ? AccountTreeIcon : BusinessIcon;
  const leave = async () => { if (!isSubmitting && await confirmLeave(isDirty)) await onClose(); };
  const submit = handleSubmit(async (data) => {
    if (await alert.confirm('ยืนยันการบันทึก?', `บันทึก “${data.name.trim()}”${isDepartment && parent ? ` ภายใต้${parent.name}` : ''} ใช่หรือไม่`, { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' })) await onSubmit({ ...data, code: data.code.trim(), name: data.name.trim() });
  });

  return (
    <FormTestIdProvider value="organization-form">
    <Stack component="form" onSubmit={submit} spacing={3} data-testid="organization-form">
      <PageHeader testId="organization-form" eyebrow="ข้อมูลวิชาการ" icon={AccountTreeIcon} gradientTo={ACCENT.violet}
        title={mode === 'add' ? 'เพิ่มหน่วยงาน' : 'แก้ไขหน่วยงาน'}
        description={mode === 'add' ? 'กำหนดประเภท ชื่อ และสังกัด เพื่อจัดโครงสร้างคณะและสาขา' : 'ปรับปรุงชื่อหน่วยงานและเลือกคณะต้นสังกัดของภาควิชา / สาขา'}
        actions={<HeaderActionGroup><HeaderBackAction label="กลับหน้ารายการ" disabled={isSubmitting} onClick={leave} testId="organization-form-back-button" /></HeaderActionGroup>} />

            <Box component="fieldset" disabled={isSubmitting} sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
              <Stack spacing={3}>
                <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
                  <Box id="unit-kind-label" sx={{ mb: 2 }}>
                    <SectionHeader icon={CategoryOutlinedIcon} title="ประเภทหน่วยงาน" description={mode === 'add' ? 'เลือกตำแหน่งของหน่วยงานในโครงสร้าง' : 'ประเภทหน่วยงานและคณะต้นสังกัดที่เลือก'} />
                  </Box>
                  {mode === 'add' ? <>
                    <RadioGroup aria-labelledby="unit-kind-label" value={kind} onChange={(_event, value) => {
                      setValue('kind', value as UnitDraft['kind'], { shouldDirty: true });
                      setValue('parentId', value === 'department' ? faculties[0]?.id ?? '' : '', { shouldDirty: true, shouldValidate: true });
                    }} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
                      {([
                        { value: 'faculty', title: 'คณะ', detail: 'หน่วยงานหลัก รองรับภาควิชาและสาขา', icon: BusinessIcon, color: ACCENT.violet },
                        { value: 'department', title: 'ภาควิชา / สาขา', detail: 'หน่วยงานย่อยภายใต้คณะที่เลือก', icon: AccountTreeIcon, color: ACCENT.cyan },
                      ] as const).map((option) => <FormControlLabel key={option.value} value={option.value}
                        data-testid={`organization-form-kind-${option.value}-radio`}
                        disabled={isSubmitting || (option.value === 'department' && faculties.length === 0)}
                        control={<Radio size="small" sx={{ '&.Mui-checked': { color: option.color } }} />}
                        sx={{ m: 0, p: 1.5, border: 1, borderRadius: 1.25, alignItems: 'flex-start', borderColor: kind === option.value ? option.color : 'divider', bgcolor: kind === option.value ? alpha(option.color, 0.06) : 'transparent', '& .MuiFormControlLabel-label': { flex: 1 }, '&:focus-within': { outline: `2px solid ${option.color}`, outlineOffset: 2 } }}
                        label={<Stack spacing={1} sx={{ py: 0.5 }}><option.icon sx={{ color: option.color, fontSize: 26 }} /><Typography variant="subtitle2">{option.title}</Typography><Typography variant="caption" color="text.secondary">{option.detail}</Typography></Stack>} />)}
                    </RadioGroup>
                    {faculties.length === 0 && <Alert severity="warning" sx={{ mt: 2 }} data-testid="organization-form-no-faculty-message">เพิ่มคณะก่อน จึงจะเพิ่มภาควิชาหรือสาขาภายใต้คณะได้</Alert>}
                  </> : <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}><Chip icon={Icon} label={label} color={accent} variant="plain" testId="organization-form-kind-chip" /><Typography variant="body2" color="text.secondary" data-testid="organization-form-parent-name">{isDepartment ? parent?.name ?? 'ไม่พบคณะต้นสังกัด' : 'หน่วยงานระดับบน'}</Typography></Stack>}
                </Card>
                <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
                  <Box sx={{ mb: 2 }}><SectionHeader icon={BadgeOutlinedIcon} title="ข้อมูลหน่วยงาน" description="รหัส ชื่อ และสังกัดของหน่วยงาน" /></Box>
                  <Stack spacing={1.5}>
                    {isDepartment && <RHFSelect control={control} name="parentId" label="คณะต้นสังกัด" required options={faculties.map((faculty) => ({ value: faculty.id, label: `${faculty.code} ${faculty.name}` }))} errorMessage={errors.parentId?.message} helperText="หน่วยงานนี้จะปรากฏภายใต้คณะที่เลือก" onValueChange={revalidate} />}
                    <RHFText control={control} name="code" label={isDepartment ? 'รหัสภาควิชา / สาขา' : 'รหัสคณะ'} required placeholder={isDepartment ? 'เช่น CPE' : 'เช่น ENG'} errorMessage={errors.code?.message} helperText={isDepartment ? 'ห้ามซ้ำกับภาควิชาอื่นในคณะเดียวกัน' : 'ห้ามซ้ำกับคณะอื่น'} />
                    <RHFText control={control} name="name" label={isDepartment ? 'ชื่อภาควิชา / สาขา' : 'ชื่อคณะ'} required placeholder={isDepartment ? 'เช่น สาขาวิศวกรรมคอมพิวเตอร์' : 'เช่น คณะวิศวกรรมศาสตร์'} errorMessage={errors.name?.message} helperText={isDepartment ? 'ใช้ชื่อเต็ม ห้ามซ้ำกับภาควิชาอื่นในคณะเดียวกัน' : 'ใช้ชื่อเต็ม ห้ามซ้ำกับคณะอื่น'} />
                  </Stack>
                </Card>
                {mode === 'edit' && !isDepartment && currentId && onAddDepartment && (
                  <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 2 }}>
                      <SectionHeader icon={AccountTreeIcon} title="ภาควิชา / สาขาในคณะนี้" description="เพิ่มสาขาใหม่ภายใต้คณะนี้ได้จากที่นี่" />
                      <Button variant="solid" color={ACCENT.cyan} size="sm" startIcon={AddIcon} disabled={isSubmitting} onClick={async () => { if (await confirmLeave(isDirty)) await onAddDepartment(); }} data-testid="organization-form-add-department-button">เพิ่มสาขา</Button>
                    </Stack>
                    {(() => {
                      const children = departments.filter((item) => item.faculty.id === currentId);
                      return children.length ? (
                        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
                          {children.map((item) => <Chip key={item.id} label={`${item.code} ${item.name}`} color={ACCENT.cyan} variant="plain" testId={`organization-form-department-${item.id}`} />)}
                        </Stack>
                      ) : <Typography variant="body2" color="text.secondary">ยังไม่มีภาควิชาหรือสาขาในคณะนี้</Typography>;
                    })()}
                  </Card>
                )}
              </Stack>
            </Box>

      <FormActionBar>
        <Button variant="solid" color={ACCENT.red} startIcon={CloseIcon} disabled={isSubmitting} onClick={leave} data-testid="organization-form-cancel-button">ยกเลิก</Button>
        <Button type="submit" variant="solid" color={ACCENT.green} startIcon={SaveIcon} loading={isSubmitting} data-testid="organization-form-save-button">บันทึก</Button>
      </FormActionBar>
    </Stack>
    </FormTestIdProvider>
  );
}

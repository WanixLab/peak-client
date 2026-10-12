"use client";

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Alert, Box, Card, Divider, Stack, Typography } from '@mui/material';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import AddIcon from '@mui/icons-material/AddRounded';
import ArrowBackIcon from '@mui/icons-material/ArrowBackRounded';
import CloseIcon from '@mui/icons-material/CloseRounded';
import DeleteIcon from '@mui/icons-material/DeleteOutlineRounded';
import SaveIcon from '@mui/icons-material/SaveOutlined';
import SchoolIcon from '@mui/icons-material/SchoolOutlined';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import PageHeader from '@/components/common/PageHeader';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { confirmLeave } from '@/utils/confirmLeave';
import type { AcademicYear } from '@/data/academicData';
import { buildAcademicPeriodSchema, type AcademicPeriodFormValues } from '@/components/validate/academicTermForm';
import { useAcademicData } from './AcademicDataProvider';
import { RHFSelect, RHFText } from './formKit';

const TERM_LABELS = ['ภาคเรียนที่ 1', 'ภาคเรียนที่ 2', 'ภาคฤดูร้อน'];
const emptySemester = (label = TERM_LABELS[0]) => ({ id: '', label, start: '', end: '' });

export default function AcademicPeriodEditorPage({ mode, semester = false }: {
  mode: 'add' | 'edit';
  semester?: boolean;
}) {
  const { id, year } = useParams<{ id?: string; year?: string }>();
  const { years } = useAcademicData();
  const router = useRouter();
  // Old semester links open the same complete year editor.
  const initial = semester
    ? years.find((item) => mode === 'add' ? item.year === year : item.semesters.some((term) => term.id === id))
    : years.find((item) => item.year === id);
  if ((mode === 'edit' || semester) && !initial) {
    return <Stack spacing={2}>
      <Alert severity="warning">ไม่พบปีการศึกษาที่ต้องการ</Alert>
      <Button onClick={() => router.push('/academic-data/academic-period')}>กลับหน้ารายการ</Button>
    </Stack>;
  }
  return <AcademicPeriodForm key={`${initial?.year ?? 'new'}-${semester}-${mode}`} initial={initial} appendSemester={semester && mode === 'add'} />;
}

function AcademicPeriodForm({ initial, appendSemester }: { initial?: AcademicYear; appendSemester: boolean }) {
  const { years, setYears } = useAcademicData();
  const router = useRouter();
  const schema = React.useMemo(() => buildAcademicPeriodSchema(years.map((item) => item.year), initial?.year), [years, initial?.year]);
  const unusedLabel = TERM_LABELS.find((label) => !initial?.semesters.some((term) => term.label === label));
  const { control, handleSubmit, getValues, formState: { errors, isDirty, isSubmitting } } = useForm<AcademicPeriodFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      year: initial?.year ?? '',
      semesters: initial
        ? [...initial.semesters, ...(appendSemester && unusedLabel ? [emptySemester(unusedLabel)] : [])]
        : [emptySemester()],
    },
    mode: 'onTouched',
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'semesters' });
  const values = useWatch({ control });
  const nextLabel = TERM_LABELS.find((label) => !values.semesters?.some((term) => term.label === label));
  const back = () => router.push('/academic-data/academic-period');
  const leave = async () => {
    if (!isSubmitting && await confirmLeave(isDirty || appendSemester)) back();
  };
  const removeSemester = async (index: number) => {
    const term = getValues(`semesters.${index}`);
    if (await alert.confirm('นำภาคเรียนออก?', `นำ “${term.label}” ออกจากปีการศึกษานี้ การเปลี่ยนแปลงจะมีผลเมื่อกดบันทึก`, { confirmText: 'นำออก', cancelText: 'ยกเลิก', danger: true })) remove(index);
  };
  const save = handleSubmit(async (input) => {
    if (!(await alert.confirm('ยืนยันการบันทึก?', `บันทึกปีการศึกษา ${input.year} พร้อมภาคเรียน ${input.semesters.length} รายการใช่หรือไม่`, { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' }))) return;
    const record: AcademicYear = {
      year: input.year,
      semesters: input.semesters.map((term) => ({ ...term, id: term.id || `semester-${crypto.randomUUID()}` })).sort((a, b) => a.start.localeCompare(b.start)),
    };
    setYears((previous) => (initial ? previous.map((item) => item.year === initial.year ? record : item) : [...previous, record]).sort((a, b) => b.year.localeCompare(a.year)));
    await alert.success('บันทึกสำเร็จ', `บันทึกปีการศึกษา ${record.year} และภาคเรียนเรียบร้อยแล้ว`);
    back();
  });

  return (
    <Stack component="form" onSubmit={save} spacing={3}>
      <PageHeader
        title={initial ? 'แก้ไขปีการศึกษา / ภาคเรียน' : 'เพิ่มปีการศึกษา / ภาคเรียน'}
        description="จัดการปีการศึกษาและภาคเรียนทั้งหมดในหน้าเดียว แล้วบันทึกพร้อมกัน"
        icon={SchoolIcon}
        actions={<Button variant="soft" color="#ffffff" startIcon={ArrowBackIcon} disabled={isSubmitting} onClick={leave}>กลับหน้ารายการ</Button>}
      />
      <Box component="fieldset" disabled={isSubmitting} sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
        <Stack spacing={3}>
          <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>01 · ข้อมูลปีการศึกษา</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>ภาคเรียนด้านล่างทั้งหมดจะอยู่ภายใต้ปีการศึกษานี้</Typography>
              </Box>
              <RHFText control={control} name="year" label="ปีการศึกษา (พ.ศ.)" required placeholder="เช่น 2569" errorMessage={errors.year?.message} helperText="ระบุปีการศึกษาที่ต้องการจัดการ" sx={{ maxWidth: { md: 320 } }} />
            </Stack>
          </Card>
          <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 2.5 }}>
              <Box>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>02 · ภาคเรียนในปีการศึกษา</Typography>
                  <Chip size="sm" variant="plain" color={ACCENT.green} label={`${fields.length} รายการ`} />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>กำหนดภาคเรียนและช่วงวันที่ หรือเพิ่มภาคเรียนภายหลังได้</Typography>
              </Box>
              <Box sx={{ flexShrink: 0, width: { xs: '100%', sm: 'auto' } }}>
                {nextLabel ? (
                  <Button
                    variant="solid"
                    startIcon={AddIcon}
                    fullWidth
                    disabled={isSubmitting}
                    onClick={() => append(emptySemester(nextLabel))}
                  >
                    เพิ่มภาคเรียน
                  </Button>
                ) : (
                  <Chip variant="plain" color={ACCENT.green} icon={SchoolIcon} label="เพิ่มครบทุกภาคเรียนแล้ว" />
                )}
              </Box>
            </Stack>
            <Divider sx={{ mb: 2.5 }} />
            <Stack spacing={2}>
              {fields.length === 0 && <Alert severity="info">ยังไม่มีภาคเรียน สามารถบันทึกปีการศึกษาไว้ก่อน แล้วกลับมาเพิ่มภาคเรียนภายหลัง</Alert>}
              {fields.map((field, index) => (
                <Box key={field.id} sx={{ border: 1, borderColor: 'divider', borderRadius: 2, p: { xs: 2, sm: 2.5 } }}>
                  <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                    <Typography variant="subtitle2">ภาคเรียนลำดับที่ {index + 1}</Typography>
                    <Button size="sm" variant="ghost" color={ACCENT.red} startIcon={DeleteIcon} disabled={isSubmitting} onClick={() => void removeSemester(index)}>นำออก</Button>
                  </Stack>
                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                    <RHFSelect control={control} name={`semesters.${index}.label`} label="ภาคเรียน" required options={TERM_LABELS.map((label) => ({ value: label, label, disabled: values.semesters?.some((term, other) => other !== index && term.label === label) }))} errorMessage={errors.semesters?.[index]?.label?.message} />
                    <RHFText control={control} name={`semesters.${index}.start`} label="วันเริ่ม" type="date" required errorMessage={errors.semesters?.[index]?.start?.message} />
                    <RHFText control={control} name={`semesters.${index}.end`} label="วันสิ้นสุด" type="date" required errorMessage={errors.semesters?.[index]?.end?.message} />
                  </Stack>
                </Box>
              ))}
            </Stack>
          </Card>
        </Stack>
      </Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
        <Typography variant="body2" color="text.secondary">บันทึกปีการศึกษาและภาคเรียน {fields.length} รายการพร้อมกัน</Typography>
        <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
          <Button variant="solid" color={ACCENT.red} startIcon={CloseIcon} disabled={isSubmitting} onClick={leave}>ยกเลิก</Button>
          <Button type="submit" variant="solid" color={ACCENT.green} startIcon={SaveIcon} loading={isSubmitting}>บันทึกทั้งหมด</Button>
        </Stack>
      </Stack>
    </Stack>
  );
}

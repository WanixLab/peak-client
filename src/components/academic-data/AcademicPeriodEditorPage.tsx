"use client";
import PageSkeleton from '@/components/common/PageSkeleton';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Alert, Box, Card, Divider, Stack } from '@mui/material';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import AddIcon from '@mui/icons-material/AddRounded';
import CloseIcon from '@mui/icons-material/CloseRounded';
import DeleteIcon from '@mui/icons-material/DeleteOutlineRounded';
import SaveIcon from '@mui/icons-material/SaveOutlined';
import SchoolIcon from '@mui/icons-material/SchoolOutlined';
import Button from '@/components/common/Button';
import { HeaderActionGroup, HeaderBackAction } from '@/components/common/PageHeaderActions';
import Chip from '@/components/common/Chip';
import PageHeader from '@/components/common/PageHeader';
import { alert } from '@/components/alert/AlertProvider';
import { usePagePermission } from '@/components/layout/PagePermission';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { confirmLeave } from '@/utils/confirmLeave';
import type { AcademicTermDto } from '@/models';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  createAcademicTerm,
  fetchAcademicTerms,
  selectAcademicTermError,
  selectAcademicTerms,
  selectAcademicTermsStatus,
  updateAcademicTerm,
} from '@/redux/slices/academicTermSlice';
import { buildAcademicPeriodSchema, type AcademicPeriodFormValues } from '@/components/validate/academicTermForm';
import { FormTestIdProvider, RHFSelect, RHFText } from './formKit';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import { toBE, toCE } from '@/utils/buddhistYear';
import EmptyState from '@/components/common/EmptyState';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';
import FormActionBar from '@/components/common/FormActionBar';
import SectionHeader from '@/components/common/SectionHeader';
import LoadErrorState from '@/components/common/LoadErrorState';

const TERM_LABELS = ['ภาคเรียนที่ 1', 'ภาคเรียนที่ 2', 'ภาคฤดูร้อน'];
const emptySemester = (label = TERM_LABELS[0]) => ({ id: '', label, start: '', end: '' });

export default function AcademicPeriodEditorPage({ mode, semester = false }: {
  mode: 'add' | 'edit';
  semester?: boolean;
}) {
  const { id, year } = useParams<{ id?: string; year?: string }>();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const years = useAppSelector(selectAcademicTerms);
  const status = useAppSelector(selectAcademicTermsStatus);
  const error = useAppSelector(selectAcademicTermError);
  const yearOfId = years.find((item) => item.id === id || item.semesters.some((term) => term.id === id));
  useBreadcrumbLabel(id, yearOfId ? `ปีการศึกษา ${toBE(yearOfId.year)}` : undefined);
  useBreadcrumbLabel(year, year ? `ปีการศึกษา ${toBE(year)}` : undefined);
  // Refetch on open so the duplicate-year check sees the latest list; wait for
  // this fetch rather than rendering the form from a list loaded earlier.
  const [fetched, setFetched] = React.useState(false);
  React.useEffect(() => {
    void dispatch(fetchAcademicTerms()).finally(() => setFetched(true));
  }, [dispatch]);
  if (!fetched) return <PageSkeleton variant="form" />;
  if (status === 'failed') {
    return <Stack spacing={2}>
      <LoadErrorState message={error} />
      <Button data-testid="academic-period-form-back-button" onClick={() => router.push('/academic-data/academic-period')}>กลับหน้ารายการ</Button>
    </Stack>;
  }
  // Old semester links open the same complete year editor.
  const initial = semester
    ? years.find((item) => mode === 'add' ? String(item.year) === year : item.semesters.some((term) => term.id === id))
    : years.find((item) => item.id === id);
  if ((mode === 'edit' || semester) && !initial) {
    return <Stack spacing={2}>
      <Alert severity="warning" data-testid="academic-period-form-not-found-message">ไม่พบปีการศึกษาที่ต้องการ</Alert>
      <Button data-testid="academic-period-form-back-button" onClick={() => router.push('/academic-data/academic-period')}>กลับหน้ารายการ</Button>
    </Stack>;
  }
  return <AcademicPeriodForm key={`${initial?.id ?? 'new'}-${semester}-${mode}`} years={years} initial={initial} appendSemester={semester && mode === 'add'} />;
}

function AcademicPeriodForm({ years, initial, appendSemester }: { years: AcademicTermDto[]; initial?: AcademicTermDto; appendSemester: boolean }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  // route add/edit ถูกกันจากส่วนกลางแล้ว — เช็กซ้ำใน handler ก่อนยิง mutation อีกชั้น
  const { canManage } = usePagePermission();
  const initialYear = initial ? String(toBE(initial.year)) : undefined;
  const schema = React.useMemo(() => buildAcademicPeriodSchema(years.map((item) => String(toBE(item.year))), initialYear), [years, initialYear]);
  const initialSemesters = (initial?.semesters ?? []).map((term) => ({ id: term.id, label: term.name, start: term.start_date, end: term.end_date }));
  // Keep names saved outside the standard labels selectable for their own row.
  const labelOptions = [...TERM_LABELS, ...initialSemesters.map((term) => term.label).filter((label) => !TERM_LABELS.includes(label))];
  const unusedLabel = TERM_LABELS.find((label) => !initialSemesters.some((term) => term.label === label));
  const { control, handleSubmit, getValues, trigger, formState: { errors, isDirty, isSubmitting } } = useForm<AcademicPeriodFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      year: initialYear ?? '',
      semesters: initial
        ? [...initialSemesters, ...(appendSemester && unusedLabel ? [emptySemester(unusedLabel)] : [])]
        : [emptySemester()],
    },
    mode: 'onTouched',
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'semesters' });
  const values = useWatch({ control });
  // ช่วงวันที่ทับกัน/ปีไม่ตรงปีการศึกษาเป็น error ข้ามช่อง — เมื่อปีการศึกษาหรือวันที่ช่องใดเปลี่ยน ให้ validate ช่องวันที่ที่กรอกแล้วทุกแถวใหม่
  // เพื่อให้ error ขึ้น/หายทันทีโดยไม่ต้องรอแตะช่องของแถวนั้น
  const dateKey = `${values.year};${(values.semesters ?? []).map((term) => `${term?.start ?? ''}|${term?.end ?? ''}`).join(',')}`;
  React.useEffect(() => {
    const filled = getValues('semesters').flatMap((term, index) => [
      ...(term.start ? [`semesters.${index}.start` as const] : []),
      ...(term.end ? [`semesters.${index}.end` as const] : []),
    ]);
    if (filled.length) void trigger(filled);
  }, [dateKey, getValues, trigger]);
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
    if (!canManage) return;
    if (!(await alert.confirm('ยืนยันการบันทึก?', `บันทึกปีการศึกษา ${input.year} พร้อมภาคเรียน ${input.semesters.length} รายการใช่หรือไม่`, { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' }))) return;
    const payload = {
      year: toCE(input.year),
      semesters: input.semesters.map((term) => ({ ...(term.id ? { id: term.id } : {}), name: term.label, start_date: term.start, end_date: term.end })),
    };
    try {
      if (initial) await pageLoading.run(() => dispatch(updateAcademicTerm({ id: initial.id, input: payload })).unwrap(), PAGE_LOADING.save);
      else await pageLoading.run(() => dispatch(createAcademicTerm(payload)).unwrap(), PAGE_LOADING.create);
    } catch (message) {
      await alert.error('บันทึกไม่สำเร็จ', String(message));
      return;
    }
    await alert.success('บันทึกสำเร็จ', `บันทึกปีการศึกษา ${input.year} และภาคเรียนเรียบร้อยแล้ว`);
    back();
  });

  return (
    <FormTestIdProvider value="academic-period-form">
    <Stack spacing={3} data-testid="academic-period-form">
      <PageHeader
        testId="academic-period-form"
        title={initial ? 'แก้ไขปีการศึกษา / ภาคเรียน' : 'เพิ่มปีการศึกษา / ภาคเรียน'}
        description="จัดการปีการศึกษาและภาคเรียนทั้งหมดในหน้าเดียว แล้วบันทึกพร้อมกัน"
        icon={SchoolIcon}
        actions={<HeaderActionGroup><HeaderBackAction label="กลับหน้ารายการ" disabled={isSubmitting} onClick={leave} testId="academic-period-form-back-button" /></HeaderActionGroup>}
      />
      <Box component="form" onSubmit={save}>
      <Box component="fieldset" disabled={isSubmitting} sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
        <Stack spacing={3}>
          <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
            <Stack spacing={2.5}>
              <SectionHeader icon={SchoolIcon} title="ข้อมูลปีการศึกษา" description="ภาคเรียนด้านล่างทั้งหมดจะอยู่ภายใต้ปีการศึกษานี้" />
              <RHFText control={control} name="year" label="ปีการศึกษา (พ.ศ.)" required placeholder="เช่น 2569" errorMessage={errors.year?.message} helperText="กรอกเป็น พ.ศ. ระบบจะบันทึกเป็น ค.ศ. ให้อัตโนมัติ" />
            </Stack>
          </Card>
          <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 2.5 }}>
              <SectionHeader
                icon={EventNoteOutlinedIcon}
                title="ภาคเรียนในปีการศึกษา"
                meta={<Chip size="sm" variant="plain" color={ACCENT.green} label={`${fields.length} รายการ`} testId="academic-period-form-semester-count" />}
                description="กำหนดภาคเรียนและช่วงวันที่ หรือเพิ่มภาคเรียนภายหลังได้"
              />
              <Box sx={{ flexShrink: 0, width: { xs: '100%', sm: 'auto' } }}>
                {nextLabel ? (
                  <Button
                    variant="solid"
                    startIcon={AddIcon}
                    fullWidth
                    disabled={isSubmitting}
                    data-testid="academic-period-form-add-semester-button"
                    onClick={() => append(emptySemester(nextLabel))}
                  >
                    เพิ่มภาคเรียน
                  </Button>
                ) : (
                  <Chip variant="plain" color={ACCENT.green} icon={SchoolIcon} label="เพิ่มครบทุกภาคเรียนแล้ว" testId="academic-period-form-all-semesters-added" />
                )}
              </Box>
            </Stack>
            <Divider sx={{ mb: 2.5 }} />
            <Stack spacing={2}>
              {fields.length === 0 && <EmptyState card size="sm" icon={EventNoteOutlinedIcon} title="ยังไม่มีภาคเรียน" description="สามารถบันทึกปีการศึกษาไว้ก่อน แล้วกลับมาเพิ่มภาคเรียนภายหลัง" actions={nextLabel ? <Button variant="solid" startIcon={AddIcon} disabled={isSubmitting} data-testid="academic-period-form-empty-add-semester-button" onClick={() => append(emptySemester(nextLabel))}>เพิ่มภาคเรียน</Button> : undefined} testId="academic-period-form-no-semesters-message" />}
              {fields.map((field, index) => (
                <Box key={field.id} data-testid={`academic-period-form-semesters-${index}`} sx={{ border: 1, borderColor: 'divider', borderRadius: 1.25, p: { xs: 2, sm: 2.5 } }}>
                  <Box sx={{ mb: 2 }}>
                    <SectionHeader level={2} title={`ภาคเรียนลำดับที่ ${index + 1}`} description="ชื่อภาคเรียนและช่วงวันที่เริ่มถึงสิ้นสุด" action={<Button size="sm" variant="ghost" color={ACCENT.red} startIcon={DeleteIcon} disabled={isSubmitting} data-testid={`academic-period-form-semesters-${index}-remove-button`} onClick={() => void removeSemester(index)}>นำออก</Button>} />
                  </Box>
                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                    <RHFSelect control={control} name={`semesters.${index}.label`} label="ภาคเรียน" required options={labelOptions.map((label) => ({ value: label, label, disabled: values.semesters?.some((term, other) => other !== index && term.label === label) }))} errorMessage={errors.semesters?.[index]?.label?.message} />
                    <RHFText control={control} name={`semesters.${index}.start`} label="วันเริ่ม" type="date" required errorMessage={errors.semesters?.[index]?.start?.message} />
                    <RHFText control={control} name={`semesters.${index}.end`} label="วันสิ้นสุด" type="date" required errorMessage={errors.semesters?.[index]?.end?.message} />
                  </Stack>
                </Box>
              ))}
            </Stack>
          </Card>
        </Stack>
      </Box>
      </Box>
      <FormActionBar message={<>บันทึกปีการศึกษาและภาคเรียน {fields.length} รายการพร้อมกัน</>}>
          <Button variant="solid" color={ACCENT.red} startIcon={CloseIcon} disabled={isSubmitting} onClick={leave} data-testid="academic-period-form-cancel-button">ยกเลิก</Button>
          <Button variant="solid" color={ACCENT.green} startIcon={SaveIcon} loading={isSubmitting} onClick={() => void save()} data-testid="academic-period-form-save-button">บันทึกทั้งหมด</Button>
        </FormActionBar>
    </Stack>
    </FormTestIdProvider>
  );
}

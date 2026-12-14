'use client';

import * as React from 'react';
import { Box, Skeleton, Stack, Typography } from '@mui/material';
import Chip from '@/components/common/Chip';
import FormRenderer, { type FormRendererStyles } from '@/components/form-management/renderer/FormRenderer';
import { versionToDraft } from '@/components/form-management/builder/formDraftAdapter';
import type { BuilderFieldDraft, BuilderSectionDraft, FormDraft } from '@/models';
import { answerText, evaluatorName, isSubmitted, type AssignmentMatchReport, type EvaluationAssignmentReport, type EvaluationResponseReport, type ReportAnswer } from '@/models/scoreReport.model';
import * as viewScoreService from '@/services/viewScoreService';
import { CATEGORY_COLORS } from '@/config';
import EmptyState from '@/components/common/EmptyState';
import QuestionAnswerOutlinedIcon from '@mui/icons-material/QuestionAnswerOutlined';

const dateTime = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' });

// schema ของฟอร์มใช้ร่วมกันทุกการ์ดในหน้า — โหลดครั้งเดียวต่อ version
const draftCache = new Map<string, Promise<FormDraft | null>>();
function loadDraft(versionId: string, scope: 'all' | 'my') {
  const key = `${scope}:${versionId}`;
  if (!draftCache.has(key)) {
    draftCache.set(key, viewScoreService.getFormVersion(versionId, scope)
      .then((version) => versionToDraft({ ...version.forms, description: null, department_id: null, form_category_id: null, tags: [] }, version))
      .catch(() => { draftCache.delete(key); return null; }));
  }
  return draftCache.get(key)!;
}

/** ค่าที่ส่งมาในรายงาน (option id) → ค่าที่ renderer ใช้ (option value) */
function toRendererValue(field: BuilderFieldDraft, value: ReportAnswer['value']): unknown {
  if (value == null || value === '') return undefined;
  if (!field.options.length) return value;
  // บางสภาพแวดล้อมเก็บเป็น option id บางที่เก็บเป็นค่า (อาจเป็นตัวเลขหรือข้อความ) — เทียบแบบข้อความทั้งสองแบบ
  const byId = (raw: unknown) => {
    const text = String(raw);
    const option = field.options.find((item) => String(item.id) === text)
      ?? field.options.find((item) => String(item.value) === text)
      ?? (typeof raw === 'number' || !Number.isNaN(Number(raw)) ? field.options.find((item) => Number(item.value) === Number(raw)) : undefined);
    return option?.value ?? raw;
  };
  return Array.isArray(value) ? value.map(byId) : byId(value);
}

function toFormData(sections: BuilderSectionDraft[], answers: ReportAnswer[]): Record<string, unknown> {
  const byField = new Map(answers.map((answer) => [answer.field_id, answer.value]));
  const data: Record<string, unknown> = {};
  sections.forEach((section, index) => {
    const part: Record<string, unknown> = {};
    section.fields.forEach((field) => {
      const value = toRendererValue(field, byField.get(field.id) ?? null);
      if (value !== undefined) part[field.field_code] = value;
    });
    data[`section_${index + 1}`] = part;
  });
  return data;
}

const noop = () => undefined;

// เทาอ่อนของธีม ปรับตามโหมดสว่าง/มืดเอง
const answerFill = 'action.hover';
/** หน้าดูผล: ช่องคำตอบแบบข้อความ/ตัวเลข/ตัวเลือก ไม่มีขอบ พื้นเทาอ่อน ให้อ่านง่าย */
const ANSWER_STYLES: FormRendererStyles = {
  question: {
    '& .peak-rich-text-box': { border: 0, bgcolor: answerFill },
    '& .MuiOutlinedInput-root': { bgcolor: answerFill },
    '& .MuiOutlinedInput-notchedOutline': { border: 0 },
  },
};

/** เหลือเฉพาะส่วนที่ผู้ประเมินคนนี้ตอบอย่างน้อยหนึ่งข้อ (แต่ละคนประเมินคนละหัวข้อ) */
function answeredOnly(draft: FormDraft, answers: ReportAnswer[], fallback = true): FormDraft {
  const answered = new Set(answers.filter((answer) => answer.value != null && answer.value !== '' && !(Array.isArray(answer.value) && !answer.value.length)).map((answer) => answer.field_id));
  const sections = draft.sections.filter((section) => section.fields.some((field) => answered.has(field.id)));
  return sections.length || !fallback ? { ...draft, sections } : draft;
}

type Answered = { response: EvaluationResponseReport; name: string };

/**
 * One form section, in the same card as the form itself. Answered by one evaluator → their answers;
 * by several → a chip per evaluator above the card picks whose answers are shown.
 */
function SectionResult({ draft, section, number, answeredBy, testId }: { draft: FormDraft; section: BuilderSectionDraft; number: number; answeredBy: Answered[]; testId?: string }) {
  const [selected, setSelected] = React.useState(0);
  const current = answeredBy[Math.min(selected, answeredBy.length - 1)];
  const single = React.useMemo<FormDraft>(() => ({ ...draft, sections: [section] }), [draft, section]);
  const formData = React.useMemo(() => toFormData(single.sections, current.response.answers), [single, current]);
  const many = answeredBy.length > 1;
  return (
    <Box data-testid={testId ? `${testId}-item` : undefined}>
      <Stack direction="row" spacing={0.75} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 1 }}>
        <Typography variant="caption" color="text.secondary" sx={{ mr: 0.25 }}>{many ? `ผู้ประเมิน ${answeredBy.length} คน` : 'ประเมินโดย'}</Typography>
        {many ? answeredBy.map(({ response, name }, index) => (
          <Chip
            key={response.id}
            size="sm"
            variant={index === selected ? 'solid' : 'soft'}
            color={CATEGORY_COLORS.info.HIGHLIGHT}
            selected={index === selected}
            onClick={() => setSelected(index)}
            label={name}
          />
        )) : (
          <Typography variant="caption" sx={{ fontWeight: 600 }}>
            {current.name}
            {current.response.submitted_at && <Typography component="span" variant="caption" color="text.secondary"> ส่ง {dateTime.format(new Date(current.response.submitted_at))}</Typography>}
          </Typography>
        )}
      </Stack>
      <FormRenderer draft={single} formData={formData} onChange={noop} readOnly showHeader={false} firstSectionNumber={number} styles={ANSWER_STYLES} surfaceProps={{ maxWidth: 'none', sx: { p: { xs: 0, sm: 0 }, bgcolor: 'transparent' } }} />
    </Box>
  );
}
/** `testId` prefix → each response is `<testId>-item`, its header `<testId>-item-toggle`. `scope` picks the schema endpoint (my-scores vs view-scores). */
export default function AnswerResults({ assignment, matches, testId, scope = 'all' }: { assignment: EvaluationAssignmentReport; matches: AssignmentMatchReport[]; testId?: string; scope?: 'all' | 'my' }) {
  const [loaded, setLoaded] = React.useState<{ id: string; draft: FormDraft | null } | null>(null);
  React.useEffect(() => {
    let active = true;
    loadDraft(assignment.form_version_id, scope).then((draft) => { if (active) setLoaded({ id: assignment.form_version_id, draft }); });
    return () => { active = false; };
  }, [assignment.form_version_id, scope]);
  const draft = loaded?.id === assignment.form_version_id ? loaded.draft : undefined;

  const responses = matches.flatMap((match, index) => {
    const response = match.task.latest_response;
    return isSubmitted(response) ? [{ response, name: evaluatorName(assignment, match, index) }] : [];
  });
  const fieldKey = assignment.fields.map((field) => field.id).join(',');
  const shownIds = React.useMemo(() => new Set(fieldKey.split(',')), [fieldKey]);
  // ลำดับคำถามตามฟอร์มจริง; ถ้าโหลด schema ไม่ได้ ใช้ข้อมูลจากรายงานแทน
  const shownDraft = React.useMemo(() => draft && ({ ...draft, sections: draft.sections.map((section) => ({ ...section, fields: section.fields.filter((field) => shownIds.has(field.id)) })).filter((section) => section.fields.length) }), [draft, shownIds]);

  return (
    <Stack spacing={2} sx={{ mt: 2 }}>
      <Box>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>ผลรายข้อ</Typography>
        <Typography variant="body2" color="text.secondary">คำตอบจากผู้ประเมินที่ส่งแล้ว {responses.length} คน แสดงตามส่วนของฟอร์ม ในหน้าตาเดียวกับตอนประเมิน</Typography>
      </Box>
      {!responses.length && <EmptyState size="sm" icon={QuestionAnswerOutlinedIcon} title="ยังไม่มีคำตอบที่ส่งแล้ว" />}
      {responses.length > 0 && draft === undefined && <Stack spacing={1.5}>{[0, 1, 2].map((key) => <Skeleton key={key} variant="rounded" height={120} />)}</Stack>}

      {/* schema โหลดไม่ได้ — แสดงคำตอบเป็นข้อความ */}
      {responses.length > 0 && draft === null && assignment.fields.map((field, index) => (
        <Box key={field.id} sx={{ p: 2, borderRadius: 2, bgcolor: answerFill }}>
          <Typography sx={{ fontWeight: 600 }}>{index + 1}. {field.label}</Typography>
          <Stack spacing={0.75} sx={{ mt: 1 }}>
            {responses.map(({ response, name }) => (
              <Typography key={response.id} variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                <Box component="span" sx={{ color: 'text.secondary' }}>{name}: </Box>
                {answerText(field, response.answers.find((answer) => answer.field_id === field.id)?.value ?? null)}
              </Typography>
            ))}
          </Stack>
        </Box>
      ))}

      {/* ทั้งฟอร์มเรียงตามส่วน แต่ละส่วนแสดงคำตอบของผู้ประเมินที่ตอบส่วนนั้น */}
      {responses.length > 0 && draft && shownDraft && draft.sections.map((section, index) => {
        const shown = shownDraft.sections.find((item) => item.id === section.id);
        if (!shown) return null;
        const answeredBy = responses.filter(({ response }) => answeredOnly({ ...draft, sections: [shown] }, response.answers, false).sections.length > 0);
        if (!answeredBy.length) return null;
        return <SectionResult key={section.id} draft={draft} section={shown} number={index + 1} answeredBy={answeredBy} testId={testId} />;
      })}
    </Stack>
  );
}

'use client';

import { Accordion, AccordionDetails, AccordionSummary, Box, Stack, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { answerText, evaluatorName, isSubmitted, type AssignmentMatchReport, type EvaluationAssignmentReport } from '@/models/scoreReport.model';

/** `testId` prefix → each response is `<testId>-item`, its header `<testId>-item-toggle`. */
export default function AnswerResults({ assignment, matches, testId }: { assignment: EvaluationAssignmentReport; matches: AssignmentMatchReport[]; testId?: string }) {
  const responses = matches.flatMap((match, index) => {
    const response = match.task.latest_response;
    return isSubmitted(response) ? [{ response, name: evaluatorName(assignment, match, index) }] : [];
  });
  return (
    <Stack spacing={2} sx={{ mt: 2 }}>
      <Typography variant="h6" sx={{ fontWeight: 600 }}>ผลรายข้อ</Typography>
      {!responses.length && <Typography color="text.secondary">ยังไม่มีคำตอบที่ส่งแล้ว</Typography>}
      {responses.length > 0 && assignment.fields.map((field, index) => {
        const answers = responses.flatMap(({ response, name }) => {
          const answer = response.answers.find((item) => item.field_id === field.id);
          return answer?.value == null || answer.value === '' ? [] : [{ id: response.id, name, value: answer.value }];
        });
        return (
          <Box key={field.id} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1.25 }}>
            <Typography sx={{ fontWeight: 600 }}>{index + 1}. {field.label}</Typography>
            <Typography variant="caption" color="text.secondary">ตอบ {answers.length}/{responses.length} คน</Typography>
            {field.options ? <Stack spacing={0.5} sx={{ mt: 1 }}>
              {field.options.map((option) => {
                const count = answers.filter(({ value }) => Array.isArray(value) ? value.includes(option.id) : value === option.id).length;
                return <Typography key={option.id} variant="body2">{option.label}: {count} คน ({answers.length ? Math.round(count / answers.length * 100) : 0}%)</Typography>;
              })}
              <Typography variant="caption" color="text.secondary">คิดจากผู้ตอบข้อนี้{field.type === 'MULTIPLE_CHOICE' ? ' · เลือกได้หลายข้อ ผลรวมอาจเกิน 100%' : ''}</Typography>
            </Stack> : <Stack spacing={1} sx={{ mt: 1 }}>
              {answers.map(({ id, name, value }) => <Box key={id}><Typography variant="caption" color="text.secondary">{name}</Typography><Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{answerText(field, value)}</Typography></Box>)}
            </Stack>}
            {!answers.length && <Typography variant="body2" color="text.secondary">ไม่มีคำตอบสำหรับข้อนี้</Typography>}
          </Box>
        );
      })}
      {responses.length > 0 && <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>รายละเอียดคำตอบที่ส่งล่าสุด</Typography>}
      {responses.map(({ response, name }) => <Accordion key={response.id} disableGutters data-testid={testId ? `${testId}-item` : undefined}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />} data-testid={testId ? `${testId}-item-toggle` : undefined}><Typography>{name} · ครั้งที่ {response.attempt_no}{response.submitted_at ? ` · ${new Date(response.submitted_at).toLocaleString('th-TH')}` : ''}</Typography></AccordionSummary>
        <AccordionDetails><Stack spacing={1.5}>{assignment.fields.map((field, index) => <Box key={field.id}><Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{index + 1}. {field.label}</Typography><Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{answerText(field, response.answers.find((answer) => answer.field_id === field.id)?.value ?? null)}</Typography></Box>)}</Stack></AccordionDetails>
      </Accordion>)}
    </Stack>
  );
}

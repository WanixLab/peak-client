import type { FormVersionReadinessIssueDto } from '@/models';

/**
 * Thai wording for each readiness issue code from
 * `GET /form-builder/versions/:id/readiness`. The server message (English, with
 * the field / rubric names) is still shown underneath as the detail.
 */
export const READINESS_ISSUE_LABEL: Record<string, string> = {
  NO_SECTIONS: 'แบบฟอร์มยังไม่มีส่วน (Section)',
  NO_FIELDS: 'แบบฟอร์มยังไม่มีคำถาม',
  OPTIONS_REQUIRED: 'คำถามแบบตัวเลือกต้องมีอย่างน้อย 1 ตัวเลือก',
  OPTION_SCORE_REQUIRED: 'ตัวเลือกของคำถามที่ให้คะแนนต้องมีคะแนนครบทุกตัว',
  RUBRIC_REQUIRED: 'ยังไม่มีชุดเกณฑ์ — เผยแพร่ได้ แต่จะนำไปสร้างงานประเมินและคิดคะแนนไม่ได้',
  SCORED_FIELD_NOT_MAPPED: 'คำถามเปิดให้คะแนนแต่ไม่ได้ผูกกับหัวข้อในชุดเกณฑ์ — คะแนนข้อนี้จะไม่ถูกนับ',
  RUBRIC_NOT_ACTIVE: 'ชุดเกณฑ์ยังเป็นฉบับร่าง — หลังเผยแพร่จะเลือกใช้ในงานประเมินไม่ได้ ให้เปลี่ยนสถานะเป็นเปิดใช้งานก่อน',
  RUBRIC_CRITERIA_REQUIRED: 'ชุดเกณฑ์ยังไม่มีหัวข้อเกณฑ์',
  RUBRIC_WEIGHT_NOT_100: 'น้ำหนักรวมของชุดเกณฑ์แบบถ่วงน้ำหนักต้องเท่ากับ 100%',
  RUBRIC_FIELD_REQUIRED: 'หัวข้อของชุดเกณฑ์แบบคะแนนจากคำตอบต้องผูกกับคำถามที่มีคะแนน',
  FIELD_MAX_SCORE_REQUIRED: 'คำถามที่ผูกกับหัวข้อต้องมีคะแนนเต็มมากกว่า 0',
  RUBRIC_LEVELS_REQUIRED: 'หัวข้อของชุดเกณฑ์แบบเลือกระดับต้องมีระดับคะแนนอย่างน้อย 1 ระดับ',
  RUBRIC_SCORE_SOURCE_CONFLICT: 'หัวข้อไม่ตรงกับวิธีให้คะแนนของชุดเกณฑ์',
  RUBRIC_SCORING_MODE_CONFLICT: 'ชุดเกณฑ์มีหัวข้อคนละวิธีให้คะแนนปะปนกัน',
};

export const issueLabel = (issue: FormVersionReadinessIssueDto) =>
  READINESS_ISSUE_LABEL[issue.code] ?? issue.message;

/** Servers before severity existed only sent blocking issues. */
export const isBlockingIssue = (issue: FormVersionReadinessIssueDto) =>
  (issue.severity ?? 'error') === 'error';

/** Where the issue is fixed — derived from the code for servers that send no target. */
export const issueTarget = (issue: FormVersionReadinessIssueDto): 'builder' | 'rubric' =>
  issue.target ?? (issue.code.startsWith('RUBRIC') || issue.code.includes('SCORE') ? 'rubric' : 'builder');

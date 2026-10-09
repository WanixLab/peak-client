'use client';

import {
  Avatar,
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  LinearProgress,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import CloseIcon from '@mui/icons-material/Close';
import DynamicFormIcon from '@mui/icons-material/DynamicForm';
import RuleIcon from '@mui/icons-material/Rule';
import GradeIcon from '@mui/icons-material/Grade';
import FlagIcon from '@mui/icons-material/Flag';
import EventIcon from '@mui/icons-material/Event';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { ACCENT } from '@/theme/accents';
import {
  EVAL_TYPE_META,
  FORMULA_META,
  getForm,
  getRubric,
  taskCount,
  type Assignment,
} from '@/data/formManagement';
import { dateFmt, initials } from './formKit';
import { AssignmentSettingsSummary } from './AssignmentSettings';

// --- กล่องรายละเอียด --------------------------------------------------------

export default function DetailDialog({ a, onClose }: { a: Assignment | null; onClose: () => void }) {
  if (!a) return null;
  const form = getForm(a.formId);
  const rubric = getRubric(a.rubricId);
  const typeMeta = EVAL_TYPE_META[a.type];
  const total = taskCount(a);
  const pct = total === 0 ? 0 : Math.round((a.submitted / total) * 100);

  return (
    <Dialog open={Boolean(a)} onClose={onClose} fullWidth maxWidth="sm" scroll="paper">
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Avatar variant="rounded" sx={{ bgcolor: alpha(typeMeta.color, 0.14), color: typeMeta.color, borderRadius: 2 }}>
            <AssignmentIndIcon />
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>{a.title}</Typography>
            <Typography variant="caption" color="text.secondary">
              {a.subjectCode} · {a.subject} · ประเภท{typeMeta.label}
            </Typography>
          </Box>
        </Stack>
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5}>
          {a.description && <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{a.description}</Typography>}
          <AssignmentSettingsSummary value={a} />
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>ลำดับการให้คะแนน</Typography>
            <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75, mt: 0.75, alignItems: 'center' }}>
              <Chip icon={DynamicFormIcon} label={form?.name ?? '—'} color={ACCENT.blue} variant="outlined" size="sm" />
              <ArrowForwardIcon sx={{ fontSize: 16, color: 'text.disabled' }} />
              <Chip icon={RuleIcon} label={rubric?.name ?? '—'} color={ACCENT.cyan} variant="outlined" size="sm" />
              <ArrowForwardIcon sx={{ fontSize: 16, color: 'text.disabled' }} />
              <Chip icon={GradeIcon} label={rubric ? `${FORMULA_META[rubric.formula].label} · ผ่าน ≥ ${rubric.passThreshold}%` : '—'} color={ACCENT.green} variant="soft" size="sm" />
            </Stack>
          </Box>

          <Box>
            <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="caption" color="text.secondary">ความคืบหน้า · {a.submitted}/{total} งาน</Typography>
              <Typography variant="caption" sx={{ fontWeight: 700 }}>{pct}%</Typography>
            </Stack>
            <LinearProgress variant="determinate" value={pct} sx={{ height: 8, borderRadius: 5 }} />
          </Box>

          <Grid container spacing={2}>
            <Grid size={6}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                ผู้ประเมิน ({a.evaluators.length})
              </Typography>
              <Stack spacing={0.5} sx={{ mt: 0.75 }}>
                {a.evaluators.map((e) => (
                  <Stack key={e} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Avatar sx={{ width: 24, height: 24, fontSize: 10, bgcolor: alpha(typeMeta.color, 0.16), color: typeMeta.color }}>{initials(e)}</Avatar>
                    <Typography variant="body2" noWrap>{e}</Typography>
                  </Stack>
                ))}
              </Stack>
            </Grid>
            <Grid size={6}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                ผู้ถูกประเมิน ({a.targets.length})
              </Typography>
              <Stack spacing={0.5} sx={{ mt: 0.75 }}>
                {a.targets.map((t) => (
                  <Stack key={t} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <FlagIcon sx={{ fontSize: 16, color: 'text.disabled' }} />
                    <Typography variant="body2" noWrap>{t}</Typography>
                  </Stack>
                ))}
              </Stack>
            </Grid>
          </Grid>

          {a.topicSplit && a.topicSplit.length > 0 && (
            <>
              <Divider />
              <Box>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mb: 1 }}>
                  <RuleIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                    การแบ่งหัวข้อระหว่างผู้ประเมิน (ไม่ทับกัน)
                  </Typography>
                </Stack>
                <Stack spacing={1}>
                  {a.topicSplit.map((s) => (
                    <Box key={s.evaluator}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
                        <Avatar sx={{ width: 22, height: 22, fontSize: 10, bgcolor: alpha(typeMeta.color, 0.16), color: typeMeta.color }}>
                          {initials(s.evaluator)}
                        </Avatar>
                        <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{s.evaluator}</Typography>
                        <Chip label={`${s.topics.length} หัวข้อ`} color={typeMeta.color} variant="soft" size="sm" />
                      </Stack>
                      <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', gap: 0.5, pl: 3.75 }}>
                        {s.topics.map((t) => (
                          <Chip key={t} label={t} color={ACCENT.cyan} variant="outlined" size="sm" />
                        ))}
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              </Box>
            </>
          )}

          <Divider />
          <Stack direction="row" spacing={2}>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <EventIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
              <Typography variant="caption" color="text.secondary">มอบหมาย {dateFmt.format(new Date(a.assignedDate))}</Typography>
            </Stack>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <PendingActionsIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
              <Typography variant="caption" color="text.secondary">ครบกำหนด {dateFmt.format(new Date(a.dueDate))}</Typography>
            </Stack>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="solid" color={ACCENT.red} startIcon={CloseIcon} onClick={onClose}>ปิด</Button>
      </DialogActions>
    </Dialog>
  );
}

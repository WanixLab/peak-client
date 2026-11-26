'use client';

import * as React from 'react';
import { Box, Card, Stack, TextField, Typography } from '@mui/material';
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import { alert } from '@/components/alert/AlertProvider';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import type { ScoreAppealDto } from '@/models/lifecycle.model';
import { createAppeal, myAppeals } from '@/services/assignmentLifecycleService';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { formatIsoDateTime } from '@/utils/dateTime';
import { errorMessage } from '@/utils/errorMessage';

const STATUS: Record<ScoreAppealDto['status'], { label: string; color: string }> = {
  PENDING: { label: 'รอพิจารณา', color: ACCENT.amber },
  ACCEPTED: { label: 'รับพิจารณา', color: ACCENT.green },
  REJECTED: { label: 'ไม่รับพิจารณา', color: ACCENT.red },
};

/** The user's score appeals for one released result, plus a form to file a new one. */
export default function ScoreAppealPanel({ assignmentTargetId, released }: {
  assignmentTargetId: string;
  released: boolean;
}) {
  const [appeals, setAppeals] = React.useState<ScoreAppealDto[]>([]);
  const [reason, setReason] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(() => {
    myAppeals()
      .then((rows) => setAppeals(rows.filter((row) => row.assignment_target_id === assignmentTargetId)))
      .catch(() => undefined);
  }, [assignmentTargetId]);

  React.useEffect(() => {
    if (released) load();
  }, [load, released]);

  if (!released) return null;
  const hasPending = appeals.some((row) => row.status === 'PENDING');

  const submit = async () => {
    setBusy(true);
    try {
      await createAppeal(assignmentTargetId, reason.trim());
      setReason('');
      setOpen(false);
      load();
      await alert.success('ยื่นคำร้องแล้ว', 'ผู้ดูแลงานประเมินจะได้รับแจ้งและพิจารณาคำร้องของคุณ');
    } catch (error) {
      await alert.error('ยื่นคำร้องไม่สำเร็จ', errorMessage(error, 'ยื่นคำร้องไม่สำเร็จ'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: { xs: 2, sm: 2.5 } })} data-testid="score-appeal-panel">
      <PageLoadingOverlay open={busy} title="กำลังส่งคำร้อง" description="กรุณารอสักครู่" />
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <GavelOutlinedIcon sx={{ color: ACCENT.violet }} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 600 }}>คำร้องขอทบทวนคะแนน</Typography>
          <Typography variant="body2" color="text.secondary">
            หากเห็นว่าคะแนนไม่ถูกต้อง ยื่นคำร้องพร้อมเหตุผลให้ผู้ดูแลงานประเมินพิจารณา
          </Typography>
        </Box>
        {!open && !hasPending && (
          <Button variant="soft" color={ACCENT.violet} onClick={() => setOpen(true)} data-testid="score-appeal-open-button">
            ยื่นคำร้อง
          </Button>
        )}
      </Stack>

      {open && (
        <Stack spacing={1.25} sx={{ mt: 2 }}>
          <TextField
            multiline
            minRows={3}
            placeholder="อธิบายเหตุผล เช่น หัวข้อไหนที่คิดว่าคะแนนไม่ถูกต้อง"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            helperText={`${reason.trim().length}/2000 ตัวอักษร (อย่างน้อย 5)`}
            slotProps={{ htmlInput: { maxLength: 2000, 'data-testid': 'score-appeal-reason-input' }, formHelperText: { 'data-testid': 'score-appeal-reason-helper' } as React.HTMLAttributes<HTMLParagraphElement> }}
          />
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
            <Button variant="outlined" color={ACCENT.slate} onClick={() => setOpen(false)} data-testid="score-appeal-cancel-button">ยกเลิก</Button>
            <Button color={ACCENT.violet} startIcon={SendOutlinedIcon} disabled={reason.trim().length < 5} onClick={submit} data-testid="score-appeal-submit-button">
              ส่งคำร้อง
            </Button>
          </Stack>
        </Stack>
      )}

      {appeals.length > 0 && (
        <Stack spacing={1.25} sx={{ mt: 2 }}>
          {appeals.map((appeal) => (
            <Box key={appeal.id} data-testid="score-appeal-item" sx={{ p: 1.5, borderRadius: 1.25, border: '1px solid', borderColor: 'divider' }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.75 }}>
                <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>
                  ยื่นเมื่อ {formatIsoDateTime(appeal.created_at)}
                </Typography>
                <Chip size="sm" variant="plain" color={STATUS[appeal.status].color} label={STATUS[appeal.status].label} testId="score-appeal-item-status" />
              </Stack>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }} data-testid="score-appeal-item-reason">{appeal.reason}</Typography>
              {appeal.response && (
                <Box sx={{ mt: 1, p: 1.25, borderRadius: 1, bgcolor: 'action.hover' }}>
                  <Typography variant="caption" color="text.secondary">
                    คำตอบเมื่อ {formatIsoDateTime(appeal.responded_at)}
                  </Typography>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>{appeal.response}</Typography>
                </Box>
              )}
            </Box>
          ))}
        </Stack>
      )}
    </Card>
  );
}

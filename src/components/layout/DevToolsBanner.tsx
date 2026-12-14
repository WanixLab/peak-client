'use client';

import * as React from 'react';
import Link from 'next/link';
import { Box, Stack, Typography } from '@mui/material';
import BugReportOutlinedIcon from '@mui/icons-material/BugReportOutlined';
import Button from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';
import {
  DEV_TOOLS_DEFAULTS,
  DEV_TOOLS_EVENT,
  isDevToolsActive,
  isDevToolsEnv,
  readDevTools,
  writeDevTools,
  type DevToolsSettings,
} from '@/lib/devTools';
import { appConfig } from '@/config';

function subscribe(onChange: () => void): () => void {
  window.addEventListener(DEV_TOOLS_EVENT, onChange);
  return () => window.removeEventListener(DEV_TOOLS_EVENT, onChange);
}

export function useDevToolsSettings(): DevToolsSettings {
  return React.useSyncExternalStore(subscribe, readDevTools, () => DEV_TOOLS_DEFAULTS);
}

function describe(s: DevToolsSettings): string {
  const parts: string[] = [];
  if (s.dataMode === 'empty') parts.push('ไม่มีข้อมูล');
  if (s.dataMode === 'error') parts.push('จำลอง error');
  if (s.latency === 'delay') parts.push(`หน่วง ${s.delayMs / 1000} วินาที`);
  if (s.latency === 'hang') parts.push('โหลดค้าง');
  const scope = s.pathFilter.trim() ? `เฉพาะ ${s.pathFilter.trim()}` : 'ทุก API';
  return `${parts.join(', ')} (${scope})`;
}

/** Sticky strip shown while any dev-tools switch is on, so nobody forgets it. */
export default function DevToolsBanner() {
  const settings = useDevToolsSettings();
  if (!isDevToolsEnv(appConfig.env) || !isDevToolsActive(settings)) return null;

  return (
    <Box
      data-testid="dev-tools-banner"
      sx={{ px: { xs: 2, md: 3 }, py: 0.75, bgcolor: ACCENT.amber, color: '#1F2937' }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
        <BugReportOutlinedIcon fontSize="small" />
        <Typography variant="body2" sx={{ fontWeight: 600, flexGrow: 1 }}>
          Dev Tools เปิดอยู่: {describe(settings)}
        </Typography>
        <Link href="/settings/dev-tools" style={{ color: 'inherit', fontSize: 'calc(13px * var(--app-font-scale, 1))', fontWeight: 600 }}>
          ตั้งค่า
        </Link>
        <Button
          size="sm"
          variant="white"
          color={ACCENT.amber}
          data-testid="dev-tools-banner-reset"
          onClick={() => {
            writeDevTools({ ...readDevTools(), dataMode: 'normal', latency: 'none' });
            window.location.reload();
          }}
        >
          ปิดทั้งหมด
        </Button>
      </Stack>
    </Box>
  );
}

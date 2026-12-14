'use client';

import Link from 'next/link';
import {
  AppBar,
  Box,
  Button,
  Container,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import LoginOutlinedIcon from '@mui/icons-material/LoginOutlined';
import ThemeToggle from '@/components/layout/ThemeToggle';
import { appConfig } from '@/config';
import { uiPx } from '@/lib/fontScale';

export default function HelpLayout({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="sticky" sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
        <Container maxWidth="xl" disableGutters>
          <Toolbar sx={{ px: { xs: 2, sm: 3 } }}>
            <Stack
              component={Link}
              href="/help"
              direction="row"
              spacing={1.25}
              sx={{ alignItems: 'center', color: 'inherit', textDecoration: 'none', minWidth: 0 }}
            >
              <Box component="img" src="/PEAK-icon.png" alt="" sx={{ width: uiPx(38), height: uiPx(38) }} />
              <Box sx={{ display: { xs: 'none', sm: 'block' }, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 800, lineHeight: 1.1 }}>{appConfig.shortName}</Typography>
                <Typography variant="caption" color="text.secondary">
                  ศูนย์ช่วยเหลือผู้ใช้งาน
                </Typography>
              </Box>
            </Stack>
            <Box sx={{ flexGrow: 1 }} />
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ display: { xs: 'none', md: 'block' }, mr: 1.5 }}
            >
              ต้องการใช้งานระบบ?
            </Typography>
            <Button component={Link} href="/login" variant="contained" startIcon={<LoginOutlinedIcon />}>
              เข้าสู่ระบบ
            </Button>
            <Box sx={{ ml: 0.5 }}>
              <ThemeToggle />
            </Box>
          </Toolbar>
        </Container>
      </AppBar>

      <Box component="main" sx={{ flexGrow: 1, width: '100%' }}>
        {children}
      </Box>

      <Box component="footer" sx={{ borderTop: '1px solid', borderColor: 'divider', py: 2.5 }}>
        <Container maxWidth="xl">
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
          >
            <Typography variant="caption" color="text.secondary">
              © 2026 {appConfig.shortName} ศูนย์ช่วยเหลือผู้ใช้งาน
            </Typography>
            <Typography variant="caption" color="text.secondary">
              เวลาทำการ จ.–ศ. 08:30–16:30 น.
            </Typography>
          </Stack>
        </Container>
      </Box>
    </Box>
  );
}

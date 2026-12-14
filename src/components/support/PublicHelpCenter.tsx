'use client';

import * as React from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import SearchIcon from '@mui/icons-material/Search';
import PasswordOutlinedIcon from '@mui/icons-material/PasswordOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import PersonSearchOutlinedIcon from '@mui/icons-material/PersonSearchOutlined';
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import { alert } from '@/components/alert/AlertProvider';
import { publicHelpTopics, supportChannels, type PublicHelpTopic } from '@/data/support';
import { ACCENT } from '@/theme/accents';
import { softCard, softCardHover } from '@/theme/surfaces';
import EmptyState from '@/components/common/EmptyState';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import { uiPx } from '@/lib/fontScale';

const topicIcons: Record<PublicHelpTopic['icon'], typeof PasswordOutlinedIcon> = {
  password: PasswordOutlinedIcon,
  locked: LockOutlinedIcon,
  permission: AdminPanelSettingsOutlinedIcon,
  username: PersonSearchOutlinedIcon,
};

const publicFaqs = [
  {
    id: 'password-data',
    question: 'ต้องแจ้งรหัสผ่านให้ทีม Support หรือไม่?',
    answer:
      'ไม่ต้อง และไม่ควรส่งรหัสผ่าน รหัส OTP หรือข้อมูลลับใด ๆ ให้ทีมงาน ทีม Support จะขอเฉพาะข้อมูลที่จำเป็นสำหรับค้นหาและยืนยันบัญชีเท่านั้น',
  },
  {
    id: 'response-time',
    question: 'หลังส่งคำขอแล้วจะได้รับการติดต่อเมื่อไร?',
    answer:
      'คำขอทั่วไปจะได้รับการตอบกลับภายใน 1 วันทำการ หากเป็นปัญหาเร่งด่วนที่ทำให้เข้าใช้งานไม่ได้ สามารถโทรติดต่อในเวลาทำการได้โดยตรง',
  },
  {
    id: 'permission-owner',
    question: 'ใครเป็นผู้อนุมัติสิทธิ์เมนูให้ฉัน?',
    answer:
      'ทีม Support จะตรวจสอบข้อมูลและประสานผู้ดูแลหน่วยงานหรือผู้ดูแลระบบที่มีอำนาจอนุมัติ สิทธิ์จะไม่ถูกเพิ่มโดยอัตโนมัติจากการส่งแบบฟอร์ม',
  },
];

function scrollToContact() {
  document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function PublicHelpCenter() {
  const [search, setSearch] = React.useState('');
  const [requestCount, setRequestCount] = React.useState(0);
  const normalizedSearch = search.trim().toLocaleLowerCase('th');
  const filteredTopics = publicHelpTopics.filter((topic) =>
    [topic.title, topic.description, ...topic.keywords]
      .join(' ')
      .toLocaleLowerCase('th')
      .includes(normalizedSearch),
  );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const nextCount = requestCount + 1;
    const requestId = `HELP-${String(nextCount).padStart(4, '0')}`;
    setRequestCount(nextCount);
    form.reset();
    await alert.success(
      'รับเรื่องขอความช่วยเหลือแล้ว',
      `หมายเลขคำขอ ${requestId} — ข้อมูลตัวอย่างนี้ยังไม่ได้ส่งไปยังฐานข้อมูลจริง`,
    );
  };

  return (
    <Stack spacing={0}>
      <Box
        sx={(theme) => ({
          color: '#fff',
          background: theme.palette.primary.dark,
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            width: 480,
            height: 480,
            borderRadius: '50%',
            top: -300,
            right: -80,
            bgcolor: 'rgba(255,255,255,.12)',
          },
        })}
      >
        <Container maxWidth="xl" sx={{ position: 'relative', py: { xs: 6, md: 8 } }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.35fr) minmax(300px, .65fr)' },
              gap: { xs: 4, md: 6 },
              alignItems: 'center',
            }}
          >
            <Stack spacing={2.5}>
              <Chip
                icon={<SupportAgentOutlinedIcon />}
                label="ติดต่อได้โดยไม่ต้องเข้าสู่ระบบ"
                sx={{
                  alignSelf: 'flex-start',
                  bgcolor: 'rgba(255,255,255,.15)',
                  color: '#fff',
                  '& .MuiChip-icon': { color: '#fff' },
                }}
              />
              <Box>
                <Typography variant="h2" data-testid="help-title" sx={{ fontWeight: 700, maxWidth: 760 }}>
                  เข้าสู่ระบบไม่ได้? เราพร้อมช่วยคุณ
                </Typography>
                <Typography sx={{ mt: 1.25, color: 'rgba(255,255,255,.82)', maxWidth: 720 }}>
                  ค้นหาวิธีแก้ไขเบื้องต้น แจ้งปัญหาบัญชี หรือส่งข้อมูลให้ทีม Support ติดต่อกลับ
                  โดยไม่จำเป็นต้องมีบัญชีหรือสิทธิ์เมนู
                </Typography>
              </Box>
              <TextField
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="ค้นหา เช่น ลืมรหัสผ่าน, บัญชีถูกล็อก, ไม่เห็นเมนู"
                aria-label="ค้นหาวิธีแก้ปัญหาการเข้าสู่ระบบ"
                slotProps={{
                  htmlInput: { 'data-testid': 'help-search-input' },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon color="action" />
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{
                  maxWidth: 720,
                  '& .MuiOutlinedInput-root': {
                    bgcolor: '#fff',
                    color: '#22223b',
                    borderRadius: 1.25,
                    boxShadow: '0 14px 30px rgba(17,24,39,.2)',
                    '& fieldset': { border: 0 },
                  },
                }}
              />
            </Stack>

            <Card sx={{ bgcolor: 'rgba(255,255,255,.12)', color: '#fff', borderColor: 'rgba(255,255,255,.2)', backdropFilter: 'blur(12px)' }}>
              <CardContent sx={{ p: 3, '&:last-child': { pb: 3 } }}>
                <Stack spacing={2}>
                  <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                    <AccessTimeOutlinedIcon />
                    <Box>
                      <Typography sx={{ fontWeight: 700 }}>เวลาทำการ</Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,.75)' }}>
                        จันทร์–ศุกร์ 08:30–16:30 น.
                      </Typography>
                    </Box>
                  </Stack>
                  <Divider sx={{ borderColor: 'rgba(255,255,255,.18)' }} />
                  <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                    <CheckCircleOutlineIcon />
                    <Box>
                      <Typography sx={{ fontWeight: 700 }}>ตอบกลับภายใน 1 วันทำการ</Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,.75)' }}>
                        กรุณาใช้อีเมลที่สามารถติดต่อได้
                      </Typography>
                    </Box>
                  </Stack>
                  <Button
                    variant="contained"
                    data-testid="help-contact-button"
                    onClick={scrollToContact}
                    sx={{ bgcolor: '#fff', color: 'primary.main', '&:hover': { bgcolor: 'rgba(255,255,255,.9)' } }}
                  >
                    ส่งคำขอให้ทีม Support
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ py: { xs: 4, md: 6 } }}>
        <Stack spacing={{ xs: 4, md: 6 }}>
          <Stack id="login-help" spacing={2} sx={{ scrollMarginTop: 88 }}>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 700 }} data-testid="help-troubleshooting-title">
                ลองแก้ไขเบื้องต้น
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                เลือกอาการที่พบและทำตามขั้นตอนก่อนส่งคำขอ
              </Typography>
            </Box>

            {normalizedSearch && filteredTopics.length === 0 && (
              <EmptyState
                  icon={SearchOffRoundedIcon}
                  testId="help-topics-empty"
                  title={`ยังไม่พบคำตอบที่ตรงกับ “${search.trim()}”`}
                  description="ส่งรายละเอียดให้ทีม Support ช่วยตรวจสอบได้จากแบบฟอร์มด้านล่าง"
                  actions={<Button onClick={scrollToContact}>ไปที่แบบฟอร์มติดต่อ</Button>}
                />
            )}

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
                gap: 2,
              }}
            >
              {filteredTopics.map((topic) => {
                const Icon = topicIcons[topic.icon];
                return (
                  <Card key={topic.id} sx={[softCardHover, { height: '100%' }]} data-testid="help-topic">
                    <CardContent sx={{ p: 3, '&:last-child': { pb: 3 } }}>
                      <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
                        <Box
                          sx={{
                            width: uiPx(48),
                            height: uiPx(48),
                            borderRadius: 2.25,
                            display: 'grid',
                            placeItems: 'center',
                            color: topic.color,
                            bgcolor: alpha(topic.color, 0.1),
                            flexShrink: 0,
                          }}
                        >
                          <Icon />
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="h6" sx={{ fontWeight: 700 }} data-testid="help-topic-title">
                            {topic.title}
                          </Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            {topic.description}
                          </Typography>
                        </Box>
                      </Stack>
                      <Stack component="ol" spacing={1} sx={{ pl: 2.5, mt: 2.5, mb: 0 }}>
                        {topic.steps.map((step) => (
                          <Typography component="li" variant="body2" key={step} color="text.secondary" data-testid="help-topic-step">
                            {step}
                          </Typography>
                        ))}
                      </Stack>
                    </CardContent>
                  </Card>
                );
              })}
            </Box>
          </Stack>

          <Box
            id="contact-form"
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.3fr) minmax(320px, .7fr)' },
              gap: 3,
              scrollMarginTop: 88,
              alignItems: 'start',
            }}
          >
            <Stack spacing={2}>
              <Box>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                  ส่งคำขอให้ทีม Support
                </Typography>
                <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                  ไม่ต้องเข้าสู่ระบบ กรุณากรอกช่องทางที่ติดต่อกลับได้
                </Typography>
              </Box>
              <Card sx={softCard}>
                <Box component="form" onSubmit={handleSubmit} sx={{ p: { xs: 2.5, md: 3 } }}>
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                      gap: 2,
                    }}
                  >
                    <TextField select required name="issueType" label="ประเภทปัญหา" defaultValue="เข้าสู่ระบบไม่ได้" slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'help-form-issue-type-select' } as React.HTMLAttributes<HTMLDivElement> } }}>
                      <MenuItem value="เข้าสู่ระบบไม่ได้">เข้าสู่ระบบไม่ได้</MenuItem>
                      <MenuItem value="บัญชีถูกล็อก">บัญชีถูกล็อกหรือระงับ</MenuItem>
                      <MenuItem value="ไม่มีสิทธิ์เมนู">ไม่มีสิทธิ์หรือไม่เห็นเมนู</MenuItem>
                      <MenuItem value="จำชื่อผู้ใช้ไม่ได้">จำชื่อผู้ใช้ไม่ได้</MenuItem>
                      <MenuItem value="อื่น ๆ">อื่น ๆ</MenuItem>
                    </TextField>
                    <TextField required name="name" label="ชื่อ–นามสกุล" autoComplete="name" slotProps={{ htmlInput: { 'data-testid': 'help-form-name-input' } }} />
                    <TextField required name="email" type="email" label="อีเมลสำหรับติดต่อกลับ" autoComplete="email" slotProps={{ htmlInput: { 'data-testid': 'help-form-email-input' } }} />
                    <TextField name="identifier" label="ชื่อผู้ใช้ (ถ้าจำได้)" autoComplete="username" slotProps={{ htmlInput: { 'data-testid': 'help-form-username-input' } }} />
                    <TextField
                      required
                      multiline
                      minRows={5}
                      name="details"
                      label="รายละเอียดปัญหา"
                      placeholder="ข้อความที่ระบบแจ้ง เวลาที่พบปัญหา และสิ่งที่ลองทำแล้ว"
                      slotProps={{ htmlInput: { 'data-testid': 'help-form-details-input' } }}
                      sx={{ gridColumn: { sm: '1 / -1' } }}
                    />
                  </Box>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={2}
                    sx={{ mt: 2.5, justifyContent: 'space-between', alignItems: { sm: 'center' } }}
                  >
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', color: 'text.secondary' }}>
                      <SecurityOutlinedIcon sx={{ fontSize: 18 }} />
                      <Typography variant="caption">
                        ห้ามกรอกรหัสผ่านหรือรหัส OTP ในแบบฟอร์มนี้
                      </Typography>
                    </Stack>
                    <Button type="submit" variant="contained" endIcon={<SendOutlinedIcon />} data-testid="help-form-submit-button">
                      ส่งคำขอ
                    </Button>
                  </Stack>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
                    ขณะนี้เป็น mock form ข้อมูลยังไม่ถูกส่งหรือบันทึกลงฐานข้อมูล
                  </Typography>
                </Box>
              </Card>
            </Stack>

            <Stack spacing={2}>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                ช่องทางติดต่อโดยตรง
              </Typography>
              {supportChannels.map((channel) => {
                const Icon = channel.icon === 'email' ? EmailOutlinedIcon : PhoneOutlinedIcon;
                return (
                  <Card key={channel.id} sx={softCard} data-testid="help-channel">
                    <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
                        <Box
                          sx={{
                            width: uiPx(42),
                            height: uiPx(42),
                            borderRadius: 2.25,
                            display: 'grid',
                            placeItems: 'center',
                            color: channel.color,
                            bgcolor: alpha(channel.color, 0.1),
                            flexShrink: 0,
                          }}
                        >
                          <Icon />
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 700 }} data-testid="help-channel-title">{channel.title}</Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            {channel.description}
                          </Typography>
                          <Typography variant="caption" sx={{ display: 'block', mt: 1, color: channel.color }}>
                            {channel.availability}
                          </Typography>
                          <Button component="a" href={channel.href} variant="outlined" size="small" sx={{ mt: 1.5 }} data-testid="help-channel-button">
                            {channel.actionLabel}
                          </Button>
                        </Box>
                      </Stack>
                    </CardContent>
                  </Card>
                );
              })}

              <Card sx={softCard}>
                {publicFaqs.map((faq, index) => (
                  <Accordion
                    key={faq.id}
                    data-testid="help-faq-item"
                    disableGutters
                    elevation={0}
                    sx={{
                      bgcolor: 'transparent',
                      '&::before': { display: 'none' },
                      borderBottom: index < publicFaqs.length - 1 ? '1px solid' : 0,
                      borderColor: 'divider',
                    }}
                  >
                    <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 2.5 }} data-testid="help-faq-item-question">
                      <Typography sx={{ fontWeight: 600 }}>{faq.question}</Typography>
                    </AccordionSummary>
                    <AccordionDetails sx={{ px: 2.5, pt: 0 }}>
                      <Typography variant="body2" color="text.secondary" data-testid="help-faq-item-answer">
                        {faq.answer}
                      </Typography>
                    </AccordionDetails>
                  </Accordion>
                ))}
              </Card>
            </Stack>
          </Box>
        </Stack>
      </Container>
    </Stack>
  );
}

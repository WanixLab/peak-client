'use client';

import * as React from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import SearchIcon from '@mui/icons-material/Search';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import BugReportOutlinedIcon from '@mui/icons-material/BugReportOutlined';
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import AttachFileOutlinedIcon from '@mui/icons-material/AttachFileOutlined';
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';
import PageHeader from '@/components/common/PageHeader';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import { softCard, softCardHover } from '@/theme/surfaces';
import {
  initialSupportTickets,
  popularSupportArticles,
  supportCategories,
  supportChannels,
  supportFaqs,
  systemServices,
  type SupportArticle,
  type SupportIconName,
  type SupportTicket,
  type TicketStatus,
} from '@/data/support';
import { STATUS_COLORS } from '@/config';
import { uiPx } from '@/lib/fontScale';

const iconByName: Record<SupportIconName, typeof MenuBookOutlinedIcon> = {
  guide: MenuBookOutlinedIcon,
  account: ManageAccountsOutlinedIcon,
  evaluation: FactCheckOutlinedIcon,
  report: BugReportOutlinedIcon,
  email: EmailOutlinedIcon,
  phone: PhoneOutlinedIcon,
};

const ticketStatusColor: Record<TicketStatus, { color: string; background: string }> = {
  'กำลังตรวจสอบ': { color: STATUS_COLORS.ticket.REVIEWING, background: alpha(STATUS_COLORS.ticket.REVIEWING, 0.1) },
  'รอข้อมูลเพิ่มเติม': { color: STATUS_COLORS.ticket.WAITING_INFO, background: alpha(STATUS_COLORS.ticket.WAITING_INFO, 0.1) },
  'แก้ไขแล้ว': { color: STATUS_COLORS.ticket.RESOLVED, background: alpha(STATUS_COLORS.ticket.RESOLVED, 0.1) },
};

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** `testId` prefix for Playwright: `<testId>-title` / `<testId>-description`. */
function SectionHeading({ title, description, testId }: { title: string; description?: string; testId?: string }) {
  return (
    <Box data-testid={testId}>
      <Typography variant="h5" sx={{ fontWeight: 700 }} data-testid={testId ? `${testId}-title` : undefined}>
        {title}
      </Typography>
      {description && (
        <Typography color="text.secondary" sx={{ mt: 0.5 }} data-testid={testId ? `${testId}-description` : undefined}>
          {description}
        </Typography>
      )}
    </Box>
  );
}

export default function SupportCenter() {
  const [search, setSearch] = React.useState('');
  const [selectedArticle, setSelectedArticle] = React.useState<SupportArticle | null>(null);
  const [tickets, setTickets] = React.useState<SupportTicket[]>(initialSupportTickets);

  React.useEffect(() => {
    const section = window.location.hash.slice(1);
    if (!section) return;
    window.requestAnimationFrame(() => scrollToSection(section));
  }, []);

  const normalizedSearch = search.trim().toLocaleLowerCase('th');
  const matchingArticles = popularSupportArticles.filter((article) =>
    [article.title, article.description, article.category]
      .join(' ')
      .toLocaleLowerCase('th')
      .includes(normalizedSearch),
  );
  const matchingFaqs = supportFaqs.filter((faq) =>
    [faq.question, faq.answer, ...faq.tags]
      .join(' ')
      .toLocaleLowerCase('th')
      .includes(normalizedSearch),
  );
  const hasSearchResults = matchingArticles.length > 0 || matchingFaqs.length > 0;

  const handleIssueSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const title = String(formData.get('title') || 'รายการแจ้งปัญหาใหม่');
    const category = String(formData.get('category') || 'ปัญหาการใช้งาน');
    const ticketNumber = `PEAK-${String(1050 + tickets.length).padStart(4, '0')}`;

    setTickets((current) => [
      {
        id: ticketNumber,
        title,
        category,
        updatedAt: 'เมื่อสักครู่',
        status: 'กำลังตรวจสอบ',
      },
      ...current,
    ]);
    form.reset();
    await alert.success(
      'ส่งเรื่องให้ทีม Support แล้ว',
      `หมายเลขคำขอ ${ticketNumber} — ข้อมูลตัวอย่างนี้ยังไม่ได้บันทึกลงฐานข้อมูล`,
    );
  };

  return (
    <Stack spacing={{ xs: 3, md: 4 }} sx={{ width: '100%', pb: 4 }}>
      <PageHeader
        testId="support-header"
        title="ศูนย์ช่วยเหลือ"
        description="ค้นหาคำตอบ แจ้งปัญหา และติดต่อทีม Support ของ PEAK ได้จากที่เดียว"
      />

      <Card
        sx={(theme) => ({
          ...softCard(theme),
          position: 'relative',
          overflow: 'hidden',
          color: '#fff',
          background: theme.palette.primary.dark,
          '&::before': {
            content: '""',
            position: 'absolute',
            width: 320,
            height: 320,
            borderRadius: '50%',
            right: -100,
            top: -180,
            background: 'rgba(255,255,255,0.12)',
          },
          '&::after': {
            content: '""',
            position: 'absolute',
            width: 180,
            height: 180,
            borderRadius: '50%',
            left: -80,
            bottom: -120,
            background: 'rgba(255,255,255,0.08)',
          },
        })}
      >
        <Box sx={{ position: 'relative', zIndex: 1, p: { xs: 3, sm: 4, md: 5 } }}>
          <Stack spacing={2.5} sx={{ maxWidth: 760 }}>
            <Box>
              <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                วันนี้ให้เราช่วยอะไรคุณได้บ้าง?
              </Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.82)' }}>
                ค้นหาจากคู่มือและคำถามที่พบบ่อย หรือส่งรายละเอียดให้ทีมงานช่วยตรวจสอบ
              </Typography>
            </Box>
            <TextField
              fullWidth
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="ค้นหา เช่น ลืมรหัสผ่าน, ส่งคะแนน, ดาวน์โหลดรายงาน"
              aria-label="ค้นหาข้อมูลช่วยเหลือ"
              slotProps={{
                htmlInput: { 'data-testid': 'support-search-input' },
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon color="action" />
                    </InputAdornment>
                  ),
                },
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  bgcolor: '#fff',
                  borderRadius: 1.25,
                  color: '#22223b',
                  boxShadow: '0 12px 30px rgba(17,24,39,0.18)',
                  '& fieldset': { border: 0 },
                },
              }}
            />
          </Stack>
        </Box>
      </Card>

      {normalizedSearch && (
        <Card sx={softCard}>
          <Box sx={{ p: { xs: 2.5, md: 3 } }}>
            <Stack
              direction="row"
              sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 2 }}
            >
              <SectionHeading
                testId="support-search-result"
                title={`ผลการค้นหา “${search.trim()}”`}
                description={
                  hasSearchResults
                    ? `พบบทความ ${matchingArticles.length} รายการ และคำถาม ${matchingFaqs.length} รายการ`
                    : 'ยังไม่พบคำตอบที่ตรงกับคำค้นนี้'
                }
              />
              <Button onClick={() => setSearch('')} sx={{ flexShrink: 0 }} data-testid="support-search-clear-button">
                ล้างคำค้น
              </Button>
            </Stack>
            {hasSearchResults && (
              <Stack spacing={1} sx={{ mt: 2 }}>
                {matchingArticles.map((article) => (
                  <Button
                    key={article.id}
                    color="inherit"
                    onClick={() => setSelectedArticle(article)}
                    data-testid="support-search-article-button"
                    sx={{ justifyContent: 'space-between', textAlign: 'left', px: 1.5, py: 1 }}
                    endIcon={<ArrowForwardIcon />}
                  >
                    {article.title}
                  </Button>
                ))}
                {matchingFaqs.map((faq) => (
                  <Box key={faq.id} sx={{ px: 1.5, py: 1 }} data-testid="support-search-faq">
                    <Typography sx={{ fontWeight: 600 }} data-testid="support-search-faq-question">{faq.question}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {faq.answer}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            )}
          </Box>
        </Card>
      )}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
          gap: 2,
        }}
      >
        {[
          {
            id: 'help-articles',
            title: 'ค้นหาวิธีใช้งาน',
            description: 'อ่านคู่มือและคำถามที่พบบ่อย',
            action: 'ดูบทความ',
            icon: MenuBookOutlinedIcon,
            color: ACCENT.violet,
          },
          {
            id: 'report-issue',
            title: 'แจ้งบั๊กหรือปัญหา',
            description: 'ส่งรายละเอียดให้ทีมงานตรวจสอบ',
            action: 'แจ้งปัญหา',
            icon: BugReportOutlinedIcon,
            color: ACCENT.red,
          },
          {
            id: 'contact-support',
            title: 'ติดต่อทีม Support',
            description: 'เลือกช่องทางที่สะดวกสำหรับคุณ',
            action: 'ดูช่องทางติดต่อ',
            icon: SupportAgentOutlinedIcon,
            color: ACCENT.cyan,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.id} sx={[softCardHover, { height: '100%' }]}>
              <CardActionArea
                onClick={() => scrollToSection(item.id)}
                data-testid={`support-shortcut-${item.id}-button`}
                sx={{ height: '100%', p: 2.5, textAlign: 'left' }}
              >
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                  <Box
                    sx={{
                      width: uiPx(48),
                      height: uiPx(48),
                      borderRadius: 2.25,
                      display: 'grid',
                      placeItems: 'center',
                      color: item.color,
                      bgcolor: alpha(item.color, 0.1),
                      flexShrink: 0,
                    }}
                  >
                    <Icon />
                  </Box>
                  <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                    <Typography sx={{ fontWeight: 700 }}>{item.title}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {item.description}
                    </Typography>
                    <Typography variant="body2" sx={{ color: item.color, fontWeight: 600, mt: 0.75 }}>
                      {item.action} →
                    </Typography>
                  </Box>
                </Stack>
              </CardActionArea>
            </Card>
          );
        })}
      </Box>

      <Card sx={softCard}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          sx={{ p: { xs: 2.5, md: 3 }, alignItems: { md: 'center' } }}
        >
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexGrow: 1 }}>
            <Box
              sx={{
                width: uiPx(42),
                height: uiPx(42),
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                color: ACCENT.green,
                bgcolor: alpha(ACCENT.green, 0.1),
              }}
            >
              <CheckCircleIcon />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 700 }} data-testid="support-system-status">ทุกระบบทำงานเป็นปกติ</Typography>
              <Typography variant="body2" color="text.secondary">
                อัปเดตล่าสุดวันนี้ เวลา 10:30 น. (ข้อมูลตัวอย่าง)
              </Typography>
            </Box>
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            {systemServices.map((service) => (
              <Chip
                key={service.id}
                icon={<CheckCircleIcon />}
                label={`${service.label}: ${service.status}`}
                sx={{
                  color: ACCENT.green,
                  bgcolor: alpha(ACCENT.green, 0.08),
                  '& .MuiChip-icon': { color: ACCENT.green },
                }}
              />
            ))}
          </Stack>
        </Stack>
      </Card>

      <Stack id="help-articles" spacing={2} sx={{ scrollMarginTop: 96 }}>
        <SectionHeading
          testId="support-categories"
          title="เลือกหัวข้อที่ต้องการความช่วยเหลือ"
          description="คู่มือถูกจัดหมวดหมู่ไว้เพื่อให้ค้นหาคำตอบได้เร็วขึ้น"
        />
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
            gap: 2,
          }}
        >
          {supportCategories.map((category) => {
            const Icon = iconByName[category.icon];
            return (
              <Card key={category.id} sx={[softCardHover, { height: '100%' }]} data-testid="support-category-card">
                <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                  <Box
                    sx={{
                      width: uiPx(44),
                      height: uiPx(44),
                      borderRadius: 2.25,
                      display: 'grid',
                      placeItems: 'center',
                      color: category.color,
                      bgcolor: alpha(category.color, 0.1),
                      mb: 2,
                    }}
                  >
                    <Icon />
                  </Box>
                  <Typography sx={{ fontWeight: 700 }} data-testid="support-category-card-title">{category.title}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, minHeight: uiPx(48) }}>
                    {category.description}
                  </Typography>
                  <Typography variant="caption" sx={{ display: 'block', color: category.color, mt: 2 }}>
                    {category.articleCount} บทความ
                  </Typography>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.45fr) minmax(320px, .75fr)' },
          gap: 3,
          alignItems: 'start',
        }}
      >
        <Stack spacing={2}>
          <SectionHeading testId="support-popular" title="บทความยอดนิยม" description="คำตอบที่ผู้ใช้งานเปิดอ่านมากที่สุด" />
          <Card sx={softCard}>
            <Stack divider={<Divider flexItem />}>
              {popularSupportArticles.map((article) => (
                <CardActionArea
                  key={article.id}
                  onClick={() => setSelectedArticle(article)}
                  sx={{ p: 2.5, textAlign: 'left' }}
                  data-testid="support-popular-article"
                >
                  <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
                    <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                      <Chip
                        size="small"
                        label={article.category}
                        sx={{ mb: 1, color: 'primary.main', bgcolor: (t) => alpha(t.palette.primary.main, 0.08) }}
                      />
                      <Typography sx={{ fontWeight: 700 }} data-testid="support-popular-article-title">{article.title}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        {article.description}
                      </Typography>
                      <Stack direction="row" spacing={2} sx={{ mt: 1.5, color: 'text.secondary' }}>
                        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                          <AccessTimeIcon sx={{ fontSize: 16 }} />
                          <Typography variant="caption">{article.readTime}</Typography>
                        </Stack>
                        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                          <VisibilityOutlinedIcon sx={{ fontSize: 16 }} />
                          <Typography variant="caption">{article.views}</Typography>
                        </Stack>
                      </Stack>
                    </Box>
                    <ArrowForwardIcon color="action" sx={{ mt: 0.5 }} />
                  </Stack>
                </CardActionArea>
              ))}
            </Stack>
          </Card>
        </Stack>

        <Stack spacing={2}>
          <SectionHeading testId="support-tickets" title="คำขอล่าสุดของฉัน" description="ติดตามสถานะเรื่องที่เคยแจ้งไว้" />
          <Card sx={softCard}>
            <Stack divider={<Divider flexItem />}>
              {tickets.slice(0, 4).map((ticket) => {
                const status = ticketStatusColor[ticket.status];
                return (
                  <Box key={ticket.id} sx={{ p: 2.25 }} data-testid="support-ticket">
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}
                    >
                      <Typography variant="caption" color="text.secondary" data-testid="support-ticket-number">
                        {ticket.id}
                      </Typography>
                      <Chip
                        size="small"
                        label={ticket.status}
                        sx={{ color: status.color, bgcolor: status.background, fontWeight: 600 }}
                        data-testid="support-ticket-status"
                      />
                    </Stack>
                    <Typography sx={{ fontWeight: 600, mt: 1 }} data-testid="support-ticket-title">{ticket.title}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {ticket.category} {ticket.updatedAt}
                    </Typography>
                  </Box>
                );
              })}
            </Stack>
          </Card>
        </Stack>
      </Box>

      <Stack id="report-issue" spacing={2} sx={{ scrollMarginTop: 96 }}>
        <SectionHeading
          testId="support-report"
          title="แจ้งบั๊กหรือปัญหาการใช้งาน"
          description="ยิ่งมีรายละเอียดครบ ทีมงานยิ่งตรวจสอบและช่วยเหลือได้เร็วขึ้น"
        />
        <Card sx={softCard}>
          <Box component="form" onSubmit={handleIssueSubmit} sx={{ p: { xs: 2.5, md: 3 } }} data-testid="support-report-form">
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
                gap: 2,
              }}
            >
              <TextField select required name="category" label="ประเภทปัญหา" defaultValue="แจ้งบั๊ก" slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'support-report-category-select' } as React.HTMLAttributes<HTMLDivElement> } }}>
                <MenuItem value="แจ้งบั๊ก" data-testid="select-option">แจ้งบั๊ก</MenuItem>
                <MenuItem value="ปัญหาการใช้งาน" data-testid="select-option">ปัญหาการใช้งาน</MenuItem>
                <MenuItem value="บัญชีและสิทธิ์" data-testid="select-option">บัญชีและสิทธิ์</MenuItem>
                <MenuItem value="ข้อเสนอแนะ" data-testid="select-option">ข้อเสนอแนะ</MenuItem>
              </TextField>
              <TextField select required name="priority" label="ระดับความเร่งด่วน" defaultValue="ปกติ" slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'support-report-priority-select' } as React.HTMLAttributes<HTMLDivElement> } }}>
                <MenuItem value="ปกติ" data-testid="select-option">ปกติ — ยังใช้งานส่วนอื่นได้</MenuItem>
                <MenuItem value="เร่งด่วน" data-testid="select-option">เร่งด่วน — กระทบงานที่ต้องส่ง</MenuItem>
                <MenuItem value="วิกฤต" data-testid="select-option">วิกฤต — ไม่สามารถใช้งานระบบได้</MenuItem>
              </TextField>
              <TextField
                required
                name="title"
                label="หัวข้อ"
                placeholder="สรุปปัญหาสั้น ๆ"
                slotProps={{ htmlInput: { 'data-testid': 'support-report-title-input' } }}
                sx={{ gridColumn: { md: '1 / -1' } }}
              />
              <TextField
                required
                multiline
                minRows={5}
                name="details"
                label="รายละเอียดและขั้นตอนที่ทำให้เกิดปัญหา"
                placeholder="บอกหน้าที่พบปัญหา สิ่งที่ทำก่อนเกิดปัญหา และผลลัพธ์ที่คาดหวัง"
                slotProps={{ htmlInput: { 'data-testid': 'support-report-details-input' } }}
                sx={{ gridColumn: { md: '1 / -1' } }}
              />
              <TextField
                name="contact"
                type="email"
                label="อีเมลสำหรับติดต่อกลับ"
                placeholder="name@example.com"
                slotProps={{ htmlInput: { 'data-testid': 'support-report-contact-input' } }}
              />
              <Button
                component="label"
                variant="outlined"
                startIcon={<AttachFileOutlinedIcon />}
                sx={{ justifyContent: 'flex-start', minHeight: uiPx(56) }}
              >
                แนบภาพหน้าจอ (ถ้ามี)
                <input hidden type="file" accept="image/*,.pdf" data-testid="support-report-attachment-input" />
              </Button>
            </Box>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              sx={{
                mt: 2.5,
                justifyContent: 'space-between',
                alignItems: { sm: 'center' },
              }}
            >
              <Typography variant="caption" color="text.secondary">
                ข้อมูลในแบบฟอร์มนี้เป็น mock data และยังไม่ส่งไปยังฐานข้อมูลจริง
              </Typography>
              <Button type="submit" variant="contained" endIcon={<SendOutlinedIcon />} data-testid="support-report-submit-button">
                ส่งเรื่องให้ทีม Support
              </Button>
            </Stack>
          </Box>
        </Card>
      </Stack>

      <Stack id="contact-support" spacing={2} sx={{ scrollMarginTop: 96 }}>
        <SectionHeading
          testId="support-contact"
          title="ติดต่อทีม Support"
          description="เลือกช่องทางที่เหมาะกับปัญหาของคุณ ทีมงานพร้อมช่วยเหลือในเวลาทำการ"
        />
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
            gap: 2,
          }}
        >
          {supportChannels.map((channel) => {
            const Icon = iconByName[channel.icon];
            return (
              <Card key={channel.id} sx={[softCardHover, { height: '100%' }]} data-testid="support-channel-card">
                <CardContent sx={{ p: 3, '&:last-child': { pb: 3 } }}>
                  <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
                    <Box
                      sx={{
                        width: uiPx(48),
                        height: uiPx(48),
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
                    <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                      <Typography sx={{ fontWeight: 700 }} data-testid="support-channel-card-title">{channel.title}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        {channel.description}
                      </Typography>
                      <Typography variant="caption" sx={{ display: 'block', mt: 1.5, color: channel.color }}>
                        {channel.availability}
                      </Typography>
                      <Button
                        component="a"
                        href={channel.href}
                        variant="outlined"
                        data-testid="support-channel-card-button"
                        sx={{ mt: 2 }}
                      >
                        {channel.actionLabel}
                      </Button>
                    </Box>
                  </Stack>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      </Stack>

      <Stack spacing={2}>
        <SectionHeading testId="support-faq" title="คำถามที่พบบ่อย" description="คำตอบสั้น ๆ สำหรับเรื่องที่ผู้ใช้งานถามเข้ามาบ่อย" />
        <Card sx={softCard}>
          {supportFaqs.map((faq, index) => (
            <Accordion
              key={faq.id}
              data-testid="support-faq-item"
              disableGutters
              elevation={0}
              sx={{
                bgcolor: 'transparent',
                '&::before': { display: 'none' },
                borderBottom: index < supportFaqs.length - 1 ? '1px solid' : 0,
                borderColor: 'divider',
              }}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 2.5, py: 0.5 }} data-testid="support-faq-item-question">
                <Typography sx={{ fontWeight: 600 }}>{faq.question}</Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ px: 2.5, pt: 0, pb: 2.5 }}>
                <Typography color="text.secondary" data-testid="support-faq-item-answer">{faq.answer}</Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap', gap: 1 }}>
                  {faq.tags.map((tag) => (
                    <Chip key={tag} size="small" label={tag} />
                  ))}
                </Stack>
              </AccordionDetails>
            </Accordion>
          ))}
        </Card>
      </Stack>

      <Dialog
        open={Boolean(selectedArticle)}
        onClose={() => setSelectedArticle(null)}
        fullWidth
        maxWidth="sm"
        data-testid="support-article-dialog"
      >
        {selectedArticle && (
          <>
            <DialogTitle component="div" sx={{ pr: 6 }}>
              <Typography variant="caption" color="primary" sx={{ fontWeight: 700 }}>
                {selectedArticle.category}
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, mt: 0.5 }} data-testid="support-article-dialog-title">
                {selectedArticle.title}
              </Typography>
            </DialogTitle>
            <DialogContent>
              <Typography color="text.secondary" sx={{ lineHeight: 1.8 }}>
                {selectedArticle.content}
              </Typography>
              <Stack direction="row" spacing={2} sx={{ mt: 2.5, color: 'text.secondary' }}>
                <Typography variant="caption">{selectedArticle.readTime}</Typography>
                <Typography variant="caption">เปิดอ่าน {selectedArticle.views}</Typography>
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
              <Button onClick={() => setSelectedArticle(null)} data-testid="support-article-dialog-close-button">ปิด</Button>
              <Button
                variant="contained"
                startIcon={<ConfirmationNumberOutlinedIcon />}
                data-testid="support-article-dialog-report-button"
                onClick={() => {
                  setSelectedArticle(null);
                  scrollToSection('report-issue');
                }}
              >
                ยังแก้ปัญหาไม่ได้
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Stack>
  );
}

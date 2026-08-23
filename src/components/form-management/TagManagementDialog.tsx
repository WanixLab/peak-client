'use client';

import * as React from 'react';
import { z } from 'zod';
import {
  Alert,
  Box,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import SellOutlinedIcon from '@mui/icons-material/SellOutlined';
import { alert } from '@/components/alert/AlertProvider';
import Button, { type ButtonVariant } from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import type { FormTagDto } from '@/models';
import { useAppDispatch } from '@/redux/hooks';
import { fetchFormBuilderLookups } from '@/redux/slices/formManagementSlice';
import {
  createTag,
  deleteTag,
  listTags,
  updateTag,
} from '@/services/formManagementService';
import { ACCENT } from '@/theme/accents';
import { zodFieldErrors, type FieldErrors } from './formValidation';

const tagInputSchema = z.object({
  name: z.string().trim().min(1, 'กรุณากรอกชื่อแท็ก').max(500, 'ชื่อแท็กต้องไม่เกิน 500 ตัวอักษร'),
  description: z.string(),
});

interface TagManagementDialogProps {
  color?: string;
  variant?: ButtonVariant;
  onChanged?: () => void;
}

interface TagEditorState {
  mode: 'create' | 'edit';
  tagId: string | null;
  name: string;
  description: string;
}

const EMPTY_EDITOR: TagEditorState = {
  mode: 'create',
  tagId: null,
  name: '',
  description: '',
};

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export default function TagManagementDialog({
  color = ACCENT.violet,
  variant = 'outlined',
  onChanged,
}: TagManagementDialogProps) {
  const dispatch = useAppDispatch();
  const [open, setOpen] = React.useState(false);
  const [tags, setTags] = React.useState<FormTagDto[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [editorError, setEditorError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({});
  const [search, setSearch] = React.useState('');
  const [editor, setEditor] = React.useState<TagEditorState | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setTags(await listTags());
    } catch (error) {
      setLoadError(messageOf(error));
    } finally {
      setLoading(false);
    }
  }, []);

  const handleOpen = () => {
    setOpen(true);
    setSearch('');
    setEditor(null);
    void load();
  };

  const handleClose = () => {
    if (saving || deletingId) return;
    setOpen(false);
    setEditor(null);
  };

  const beginCreate = () => {
    setEditorError(null);
    setFieldErrors({});
    setEditor({ ...EMPTY_EDITOR });
  };

  const beginEdit = (tag: FormTagDto) => {
    setEditorError(null);
    setFieldErrors({});
    setEditor({
      mode: 'edit',
      tagId: tag.id,
      name: tag.name,
      description: tag.description ?? '',
    });
  };

  const save = async () => {
    if (!editor) return;
    const result = tagInputSchema.safeParse(editor);
    if (!result.success) {
      setFieldErrors(zodFieldErrors(result.error));
      return;
    }
    const name = result.data.name.trim();
    setSaving(true);
    setEditorError(null);
    setFieldErrors({});
    try {
      const input = {
        name,
        description: editor.description.trim() || undefined,
      };
      if (editor.mode === 'edit' && editor.tagId) {
        await updateTag(editor.tagId, input);
      } else {
        await createTag(input);
      }
      setEditor(null);
      await load();
      void dispatch(fetchFormBuilderLookups());
      onChanged?.();
      await alert.success(
        editor.mode === 'edit' ? 'แก้ไขแท็กแล้ว' : 'เพิ่มแท็กแล้ว',
        `“${name}” พร้อมใช้กับแบบฟอร์มและแม่แบบ`,
      );
    } catch (error) {
      setEditorError(messageOf(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (tag: FormTagDto) => {
    const confirmed = await alert.confirm(
      'ลบแท็กนี้หรือไม่?',
      `แท็ก “${tag.name}” จะถูกนำออกจากแบบฟอร์มและแม่แบบที่เลือกใช้อยู่ โดยตัวแบบฟอร์มจะไม่ถูกลบ`,
      { confirmText: 'ลบแท็ก', cancelText: 'ยกเลิก', danger: true },
    );
    if (!confirmed) return;

    setDeletingId(tag.id);
    try {
      await deleteTag(tag.id);
      if (editor?.tagId === tag.id) setEditor(null);
      await load();
      void dispatch(fetchFormBuilderLookups());
      onChanged?.();
      await alert.success('ลบแท็กแล้ว', `นำ “${tag.name}” ออกจากระบบเรียบร้อย`);
    } catch (error) {
      await alert.error('ลบแท็กไม่สำเร็จ', messageOf(error));
    } finally {
      setDeletingId(null);
    }
  };

  const filteredTags = React.useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase('th-TH');
    if (!keyword) return tags;
    return tags.filter((tag) =>
      `${tag.name} ${tag.description ?? ''}`.toLocaleLowerCase('th-TH').includes(keyword),
    );
  }, [search, tags]);

  return (
    <>
      <Button
        variant={variant}
        color={color}
        startIcon={SellOutlinedIcon}
        onClick={handleOpen}
        fullWidth
      >
        จัดการแท็ก
      </Button>

      <Dialog open={open} onClose={handleClose} fullWidth maxWidth="md">
        <DialogTitle sx={{ p: 0 }}>
          <Box
            sx={(theme) => ({
              px: { xs: 2, sm: 3 },
              py: 2.25,
              background: `linear-gradient(135deg, ${alpha(ACCENT.violet, 0.11)}, ${alpha(ACCENT.blue, 0.05)})`,
              borderBottom: `1px solid ${theme.palette.divider}`,
            })}
          >
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Box sx={{ width: 44, height: 44, display: 'grid', placeItems: 'center', borderRadius: 2, color: ACCENT.violet, bgcolor: alpha(ACCENT.violet, 0.12) }}>
                <SellOutlinedIcon />
              </Box>
              <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>จัดการแท็กแบบฟอร์ม</Typography>
                <Typography variant="body2" color="text.secondary">
                  ใช้แท็กช่วยจัดกลุ่มและค้นหาแบบฟอร์มกับแม่แบบได้ง่ายขึ้น
                </Typography>
              </Box>
              <IconButton onClick={handleClose} disabled={saving || Boolean(deletingId)} aria-label="ปิด">
                <CloseRoundedIcon />
              </IconButton>
            </Stack>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ p: 0 }}>
          <Stack spacing={2.25} sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
              <TextField
                fullWidth
                size="small"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="ค้นหาชื่อหรือคำอธิบายแท็ก…"
                slotProps={{
                  input: {
                    startAdornment: <InputAdornment position="start"><SearchRoundedIcon color="action" /></InputAdornment>,
                  },
                }}
              />
              <Button variant="solid" color={ACCENT.green} startIcon={AddRoundedIcon} onClick={beginCreate} disabled={saving}>
                เพิ่มแท็ก
              </Button>
            </Stack>

            {editor && (
              <Box sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 2.5, bgcolor: alpha(editor.mode === 'create' ? ACCENT.green : ACCENT.blue, 0.055), border: '1px solid', borderColor: alpha(editor.mode === 'create' ? ACCENT.green : ACCENT.blue, 0.2) }}>
                <Stack spacing={2}>
                  <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                      {editor.mode === 'create' ? 'เพิ่มแท็กใหม่' : 'แก้ไขแท็ก'}
                    </Typography>
                    <Chip label={editor.mode === 'create' ? 'รายการใหม่' : 'กำลังแก้ไข'} color={editor.mode === 'create' ? ACCENT.green : ACCENT.blue} variant="soft" size="sm" />
                  </Stack>
                  {editorError && <Alert severity="error">{editorError}</Alert>}
                  <TextField
                    autoFocus
                    label="ชื่อแท็ก"
                    value={editor.name}
                    onChange={(event) => setEditor((current) => current ? { ...current, name: event.target.value } : current)}
                    placeholder="เช่น ประเมินประจำภาคเรียน"
                    required
                    fullWidth
                    error={Boolean(fieldErrors.name)}
                    helperText={fieldErrors.name}
                    slotProps={{ htmlInput: { maxLength: 500 } }}
                  />
                  <TextField
                    label="คำอธิบาย"
                    value={editor.description}
                    onChange={(event) => setEditor((current) => current ? { ...current, description: event.target.value } : current)}
                    multiline
                    minRows={2}
                    fullWidth
                    placeholder="อธิบายว่าแท็กนี้เหมาะกับแบบฟอร์มประเภทใด (ไม่บังคับ)"
                  />
                  <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                    <Button variant="solid" color={ACCENT.red} onClick={() => setEditor(null)} disabled={saving}>ยกเลิก</Button>
                    <Button variant="solid" color={ACCENT.green} onClick={() => void save()} loading={saving}>
                      {editor.mode === 'create' ? 'เพิ่มแท็ก' : 'บันทึกการแก้ไข'}
                    </Button>
                  </Stack>
                </Stack>
              </Box>
            )}

            <Divider />
            <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>แท็กที่ใช้งานอยู่</Typography>
              <Typography variant="body2" color="text.secondary">{filteredTags.length} จาก {tags.length} แท็ก</Typography>
            </Stack>

            {loadError ? (
              <Alert severity="error" action={<Button size="sm" variant="ghost" color={ACCENT.red} onClick={() => void load()}>ลองใหม่</Button>}>{loadError}</Alert>
            ) : loading && tags.length === 0 ? (
              <Stack spacing={1.5} sx={{ alignItems: 'center', py: 5 }}>
                <CircularProgress size={34} />
                <Typography variant="body2" color="text.secondary">กำลังโหลดแท็ก…</Typography>
              </Stack>
            ) : filteredTags.length === 0 ? (
              <Box sx={{ py: 5, textAlign: 'center', border: '1px dashed', borderColor: 'divider', borderRadius: 2.5 }}>
                <LocalOfferOutlinedIcon sx={{ fontSize: 38, color: 'text.disabled' }} />
                <Typography sx={{ mt: 1, fontWeight: 600 }}>{tags.length ? 'ไม่พบแท็กที่ค้นหา' : 'ยังไม่มีแท็กในระบบ'}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {tags.length ? 'ลองเปลี่ยนคำค้นแล้วค้นหาอีกครั้ง' : 'เพิ่มแท็กแรกเพื่อเริ่มจัดกลุ่มแบบฟอร์ม'}
                </Typography>
              </Box>
            ) : (
              <Stack spacing={1}>
                {filteredTags.map((tag) => {
                  const deleting = deletingId === tag.id;
                  return (
                    <Box key={tag.id} sx={(theme) => ({ px: { xs: 1.5, sm: 2 }, py: 1.5, borderRadius: 2, border: '1px solid', borderColor: theme.palette.divider, transition: 'border-color .15s ease, background-color .15s ease', '&:hover': { borderColor: alpha(ACCENT.violet, 0.35), bgcolor: alpha(ACCENT.violet, 0.025) } })}>
                      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                        <Box sx={{ width: 36, height: 36, flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: 1.75, color: ACCENT.violet, bgcolor: alpha(ACCENT.violet, 0.1) }}>
                          <LocalOfferOutlinedIcon sx={{ fontSize: 19 }} />
                        </Box>
                        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{tag.name}</Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25, overflowWrap: 'anywhere' }}>
                            {tag.description || 'ไม่มีคำอธิบาย'}
                          </Typography>
                        </Box>
                        {deleting ? <CircularProgress size={22} /> : (
                          <Stack direction="row" spacing={0.25}>
                            <Tooltip title="แก้ไขแท็ก"><IconButton size="small" onClick={() => beginEdit(tag)} disabled={saving || Boolean(deletingId)} aria-label={`แก้ไข ${tag.name}`}><EditOutlinedIcon fontSize="small" /></IconButton></Tooltip>
                            <Tooltip title="ลบแท็ก"><IconButton size="small" onClick={() => void remove(tag)} disabled={saving || Boolean(deletingId)} aria-label={`ลบ ${tag.name}`} sx={{ color: ACCENT.red }}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></Tooltip>
                          </Stack>
                        )}
                      </Stack>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: 2, borderTop: '1px solid', borderColor: 'divider' }}>
          <Button variant="soft" color={ACCENT.slate} onClick={handleClose} disabled={saving || Boolean(deletingId)}>ปิด</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

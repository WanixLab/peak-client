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
import TagLabel from './TagLabel';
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
        editor.mode === 'edit' ? 'บันทึกการแก้ไขแล้ว' : 'สร้างแท็กเรียบร้อย',
        `แท็ก “${name}” พร้อมใช้งานกับแบบฟอร์มและแม่แบบแล้ว`,
      );
    } catch (error) {
      setEditorError(messageOf(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (tag: FormTagDto) => {
    const confirmed = await alert.confirm(
      'ต้องการลบแท็กนี้ใช่ไหม?',
      `แท็ก “${tag.name}” จะถูกถอดออกจากทุกแบบฟอร์มและแม่แบบที่ใช้อยู่ ตัวแบบฟอร์มยังอยู่ครบ`,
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
      await alert.success('ลบแท็กเรียบร้อย', `ถอดแท็ก “${tag.name}” ออกจากระบบแล้ว`);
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
        data-testid="tags-manage-button"
        fullWidth
      >
        จัดการแท็ก
      </Button>

      <Dialog open={open} onClose={handleClose} fullWidth maxWidth="md" data-testid="tags-dialog">
        <DialogTitle sx={{ px: { xs: 2, sm: 3 }, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 40, height: 40, display: 'grid', placeItems: 'center', borderRadius: 2.25, color: ACCENT.violet, bgcolor: alpha(ACCENT.violet, 0.1) }}>
              <SellOutlinedIcon />
            </Box>
            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, lineHeight: 1.3 }}>จัดการแท็กแบบฟอร์ม</Typography>
              <Typography variant="body2" color="text.secondary">
                ติดแท็กให้แบบฟอร์มและแม่แบบ เพื่อจัดหมวดหมู่และค้นหาได้รวดเร็วขึ้น
              </Typography>
            </Box>
            <Button
              variant="quiet"
              color={ACCENT.slate}
              iconOnly
              startIcon={CloseRoundedIcon}
              onClick={handleClose}
              disabled={saving || Boolean(deletingId)}
              aria-label="ปิด"
              data-testid="tags-close-icon-button"
            />
          </Stack>
        </DialogTitle>

        <DialogContent sx={{ p: 0 }}>
          <Stack spacing={2} sx={{ p: { xs: 2, sm: 3 } }}>
              <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                <TextField
                  fullWidth
                  size="small"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="ค้นหาจากชื่อหรือคำอธิบายแท็ก"
                  slotProps={{
                    htmlInput: { 'data-testid': 'tags-search-input' },
                    input: {
                      startAdornment: <InputAdornment position="start"><SearchRoundedIcon color="action" /></InputAdornment>,
                    },
                  }}
                />
                <Button variant="solid" color={ACCENT.green} startIcon={AddRoundedIcon} data-testid="tags-add-button" onClick={beginCreate} disabled={saving} style={{ flexShrink: 0 }}>
                  แท็กใหม่
                </Button>
              </Stack>
              {editor && (
                <Box sx={{ p: { xs: 2, sm: 2.5 }, border: '1px solid', borderColor: alpha(ACCENT.violet, 0.35), borderRadius: 1.25 }}>
                  <Stack spacing={2}>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                      {editor.mode === 'create' ? 'สร้างแท็กใหม่' : 'แก้ไขแท็ก'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {editor.mode === 'create'
                        ? 'ตั้งชื่อสั้น กระชับ และสื่อความหมายชัดเจน'
                        : 'การแก้ไขจะมีผลกับทุกแบบฟอร์มที่ใช้แท็กนี้'}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      display: 'grid',
                      gap: 2.5,
                      gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) minmax(0, 1fr)' },
                      alignItems: 'start',
                    }}
                  >
                    <Stack spacing={2}>
                  {editorError && <Alert severity="error" data-testid="tags-editor-error">{editorError}</Alert>}
                  <TextField
                    autoFocus
                    label="ชื่อแท็ก"
                    value={editor.name}
                    onChange={(event) => setEditor((current) => current ? { ...current, name: event.target.value } : current)}
                    placeholder="เช่น ประเมินปลายภาค"
                    required
                    fullWidth
                    error={Boolean(fieldErrors.name)}
                    helperText={fieldErrors.name}
                    slotProps={{ htmlInput: { maxLength: 500, 'data-testid': 'tags-name-input' } }}
                  />
                  <TextField
                    label="คำอธิบาย (ไม่บังคับ)"
                    value={editor.description}
                    onChange={(event) => setEditor((current) => current ? { ...current, description: event.target.value } : current)}
                    multiline
                    minRows={2}
                    fullWidth
                    placeholder="แท็กนี้ใช้กับแบบฟอร์มลักษณะใด"
                    slotProps={{ htmlInput: { 'data-testid': 'tags-description-input' } }}
                  />

                    </Stack>
                  {/* Live preview on a mini form card. */}
                  <Box>
                    <Typography variant="caption" color="text.secondary">ตัวอย่างเมื่อแสดงบนการ์ดแบบฟอร์ม</Typography>
                    <Box
                      sx={{
                        mt: 0.75,
                        p: 1.75,
                        bgcolor: 'background.paper',
                        border: '1px solid',
                        borderColor: 'divider',
                        borderTop: `4px solid ${ACCENT.violet}`,
                        borderRadius: 1,
                      }}
                    >
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>แบบประเมินโครงงานกลุ่ม</Typography>
                      <Typography variant="caption" color="text.disabled" sx={{ fontFamily: 'monospace' }}>FORM-0001</Typography>
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ mt: 1.25, pt: 1.25, alignItems: 'center', borderTop: '1px solid', borderColor: 'divider' }}
                      >
                        <SellOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                        {editor.name.trim() ? (
                          <TagLabel name={editor.name.trim()} />
                        ) : (
                          <Typography variant="caption" color="text.disabled">พิมพ์ชื่อแท็กเพื่อดูตัวอย่าง</Typography>
                        )}
                      </Stack>
                    </Box>
                  </Box>

                  </Box>
                  <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                    <Button variant="solid" color={ACCENT.red} data-testid="tags-editor-cancel-button" onClick={() => setEditor(null)} disabled={saving}>ยกเลิก</Button>
                    <Button variant="solid" color={ACCENT.green} data-testid="tags-editor-save-button" onClick={() => void save()} loading={saving}>
                      {editor.mode === 'create' ? 'สร้างแท็ก' : 'บันทึกการแก้ไข'}
                    </Button>
                  </Stack>
                  </Stack>
                </Box>
              )}

              <Typography variant="caption" color="text.secondary">
                {search.trim()
                  ? `พบ ${filteredTags.length} จากทั้งหมด ${tags.length} แท็ก`
                  : `ทั้งหมด ${tags.length} แท็ก`}
              </Typography>

              {loadError ? (
                <Alert severity="error" action={<Button size="sm" variant="ghost" color={ACCENT.red} data-testid="tags-retry-button" onClick={() => void load()}>ลองอีกครั้ง</Button>}>{loadError}</Alert>
              ) : loading && tags.length === 0 ? (
                <Stack spacing={1.5} sx={{ alignItems: 'center', py: 6 }}>
                  <CircularProgress size={30} />
                  <Typography variant="body2" color="text.secondary">กำลังโหลดรายการแท็ก…</Typography>
                </Stack>
              ) : filteredTags.length === 0 ? (
                <Box sx={{ py: 6, textAlign: 'center', border: '1px dashed', borderColor: 'divider', borderRadius: 1.25 }}>
                  <LocalOfferOutlinedIcon sx={{ fontSize: 36, color: 'text.disabled' }} />
                  <Typography sx={{ mt: 1, fontWeight: 600 }}>{tags.length ? 'ไม่พบแท็กที่ตรงกับคำค้น' : 'ยังไม่มีแท็ก'}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {tags.length ? 'ลองใช้คำค้นอื่น หรือสร้างแท็กใหม่' : 'สร้างแท็กแรกเพื่อเริ่มจัดหมวดหมู่แบบฟอร์ม'}
                  </Typography>
                </Box>
              ) : (
                <Stack spacing={1} sx={{ maxHeight: { md: 380 }, overflowY: 'auto', m: -0.5, p: 0.5, '& > *': { flexShrink: 0 } }}>
                  {filteredTags.map((tag) => {
                    const deleting = deletingId === tag.id;
                    const editing = editor?.tagId === tag.id;
                    return (
                      <Box
                        key={tag.id}
                        data-testid="tags-row"
                        sx={{
                          px: 1.75,
                          py: 1.25,
                          borderRadius: 1.5,
                          border: '1px solid',
                          borderColor: editing ? ACCENT.violet : 'divider',
                          boxShadow: editing ? `0 0 0 1px ${ACCENT.violet}` : 'none',
                          transition: 'border-color .15s ease',
                          '&:hover': { borderColor: editing ? ACCENT.violet : alpha(ACCENT.violet, 0.35) },
                        }}
                      >
                        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                            <TagLabel name={tag.name} maxWidth="100%" testId="tags-row-name" />
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, overflowWrap: 'anywhere' }}>
                              {tag.description || 'ไม่มีคำอธิบาย'}
                            </Typography>
                          </Box>
                          {deleting ? <CircularProgress size={20} /> : (
                            <Stack direction="row">
                              <Tooltip title="แก้ไขแท็ก">
                                <Button variant="quiet" iconOnly color={ACCENT.amber} startIcon={EditOutlinedIcon} data-testid="tags-row-edit-button" onClick={() => beginEdit(tag)} disabled={saving || Boolean(deletingId)} aria-label={`แก้ไขแท็ก ${tag.name}`} />
                              </Tooltip>
                              <Tooltip title="ลบแท็ก">
                                <Button variant="ghost" iconOnly color={ACCENT.red} startIcon={DeleteOutlineRoundedIcon} data-testid="tags-row-delete-button" onClick={() => void remove(tag)} disabled={saving || Boolean(deletingId)} aria-label={`ลบแท็ก ${tag.name}`} />
                              </Tooltip>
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
        <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
          <Button variant="solid" color={ACCENT.slate} data-testid="tags-close-button" onClick={handleClose} disabled={saving || Boolean(deletingId)}>ปิดหน้าต่าง</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

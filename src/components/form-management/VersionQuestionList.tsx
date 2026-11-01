'use client';

import { Box, Card, CardContent, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import Chip from '@/components/common/Chip';
import SectionHeader from '@/components/common/SectionHeader';
import { FIELD_COLORS, FIELD_ICONS } from '@/components/form-management/builder/builderFieldMeta';
import { FIELD_TYPE_META } from '@/components/form-management/builder/formBuilder';
import type { FormVersionSectionDto } from '@/models/formManagement.model';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';

/** Read-only outline of a version's questions, grouped by section. */
export default function VersionQuestionList({ sections }: { sections: FormVersionSectionDto[] }) {
  if (!sections.length) {
    return (
      <Typography variant="body2" color="text.secondary">
        เวอร์ชันนี้ยังไม่มีคำถาม
      </Typography>
    );
  }

  // Running question number across sections.
  const offsets = sections.map((_, i) =>
    sections.slice(0, i).reduce((sum, item) => sum + item.form_fields.length, 0),
  );
  return (
    <Stack spacing={2}>
      {sections.map((section, sectionIndex) => (
        <Card key={section.id} sx={softCard}>
          <CardContent sx={{ p: { xs: 2.25, sm: 3 } }}>
            <SectionHeader title={section.label} meta={`${section.form_fields.length} ข้อ`} />
            {section.description && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {section.description}
              </Typography>
            )}
            <Stack spacing={0.5} sx={{ mt: 1.5 }}>
              {section.form_fields.map((field, fieldIndex) => {
                const Icon = FIELD_ICONS[field.field_type];
                const color = FIELD_COLORS[field.field_type];
                return (
                  <Stack
                    key={field.id}
                    direction="row"
                    spacing={1.5}
                    sx={{ alignItems: 'center', py: 1, borderTop: '1px solid', borderColor: 'divider' }}
                  >
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ width: 24, textAlign: 'right', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}
                    >
                      {offsets[sectionIndex] + fieldIndex + 1}
                    </Typography>
                    <Box
                      sx={{
                        display: 'grid',
                        placeItems: 'center',
                        width: 30,
                        height: 30,
                        borderRadius: 1.5,
                        flexShrink: 0,
                        bgcolor: alpha(color, 0.12),
                        color,
                      }}
                    >
                      <Icon sx={{ fontSize: 17 }} />
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {field.label}
                        {field.is_required && (
                          <Box component="span" sx={{ color: 'error.main', ml: 0.5 }}>
                            *
                          </Box>
                        )}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {FIELD_TYPE_META[field.field_type].label}
                      </Typography>
                    </Box>
                    {field.form_field_scoring && (
                      <Chip label="ให้คะแนน" size="sm" color={ACCENT.violet} variant="plain" />
                    )}
                  </Stack>
                );
              })}
            </Stack>
          </CardContent>
        </Card>
      ))}
    </Stack>
  );
}

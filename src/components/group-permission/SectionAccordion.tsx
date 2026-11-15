'use client';

import * as React from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Stack, Typography } from '@mui/material';
import type { SvgIconComponent } from '@mui/icons-material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { softCard } from '@/theme/surfaces';

/**
 * Collapsible section shell — a MUI Accordion styled to match the app's soft
 * "home style" surface. Expansion is controlled by the parent (via `expanded` /
 * `onToggle`) so each page can decide which panels start open.
 */
export default function SectionAccordion({
  icon: Icon,
  title,
  hint,
  expanded,
  onToggle,
  children,
  testId,
}: {
  icon: SvgIconComponent;
  title: string;
  hint?: string;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  /** `data-testid` of the panel; the header gets `<testId>-toggle`. */
  testId?: string;
}) {
  return (
    <Accordion
      expanded={expanded}
      onChange={onToggle}
      data-testid={testId}
      disableGutters
      elevation={0}
      sx={(theme) => ({
        ...softCard(theme),
        borderRadius: 1,
        overflow: 'hidden',
        '&:before': { display: 'none' },
      })}
    >
      <AccordionSummary
        expandIcon={<ExpandMoreIcon />}
        data-testid={testId ? `${testId}-toggle` : undefined}
        sx={{ '& .MuiAccordionSummary-content': { alignItems: 'center' }, px: 2, minHeight: 56 }}
      >
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <Icon fontSize="small" sx={{ color: 'primary.main' }} />
          <Typography variant="subtitle1">
            {title}
          </Typography>
        </Stack>
      </AccordionSummary>
      <AccordionDetails sx={{ px: 2, pt: 0, pb: 2.5 }}>
        <Stack spacing={2}>
          {hint && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              {hint}
            </Typography>
          )}
          {children}
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}

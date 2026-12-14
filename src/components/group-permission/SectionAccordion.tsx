'use client';

import * as React from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Stack } from '@mui/material';
import type { SvgIconComponent } from '@mui/icons-material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { softCard } from '@/theme/surfaces';
import SectionHeader from '@/components/common/SectionHeader';
import { uiPx } from '@/lib/fontScale';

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
        sx={{ '& .MuiAccordionSummary-content': { alignItems: 'center' }, px: { xs: 2, sm: 3 }, minHeight: uiPx(56), py: 1 }}
      >
        <SectionHeader icon={Icon} title={title} description={hint} />
      </AccordionSummary>
      <AccordionDetails sx={{ px: { xs: 2, sm: 3 }, pt: 0, pb: { xs: 2, sm: 3 } }}>
        <Stack spacing={2}>
          {children}
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}

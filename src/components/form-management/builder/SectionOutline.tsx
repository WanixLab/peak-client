"use client";

import * as React from "react";
import { Box, ButtonBase, Card, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import KeyboardArrowUpRoundedIcon from "@mui/icons-material/KeyboardArrowUpRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import ListAltRoundedIcon from "@mui/icons-material/ListAltRounded";
import SectionHeader from "@/components/common/SectionHeader";
import type { BuilderSectionDraft } from "@/models";
import { ACCENT } from "@/theme/accents";

/** id ของการ์ดส่วนในหน้า builder — ใช้เลื่อนไปหาเมื่อกดในสารบัญ */
export const sectionAnchorId = (sectionId: string) => `builder-section-${sectionId}`;

/**
 * สารบัญส่วนด้านซ้ายของ builder: ดูว่ามีกี่ส่วน ส่วนละกี่คำถาม กดเพื่อเลื่อนไปที่ส่วน
 * และเลื่อนลำดับส่วนขึ้น/ลงได้ทันทีโดยไม่ต้องลากการ์ดใหญ่
 */
export default function SectionOutline({
  sections,
  activeSectionId,
  onMove,
}: {
  sections: BuilderSectionDraft[];
  /** ส่วนที่มีคำถามกำลังแก้อยู่ */
  activeSectionId?: string | null;
  onMove: (from: number, to: number) => void;
}) {
  const questionCount = sections.reduce((sum, section) => sum + section.fields.length, 0);
  const jump = (sectionId: string) =>
    document.getElementById(sectionAnchorId(sectionId))?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <Card variant="outlined" sx={{ borderRadius: 1.5 }} data-testid="builder-section-outline">
      <Stack spacing={1.5} sx={{ p: 2 }}>
        <SectionHeader icon={ListAltRoundedIcon} title="โครงสร้างแบบฟอร์ม" description={`${sections.length} ส่วน ${questionCount} คำถาม`} />
        <Stack component="ol" spacing={0.5} sx={{ listStyle: "none", m: 0, p: 0 }}>
          {sections.map((section, index) => {
            const active = section.id === activeSectionId;
            return (
              <Box
                component="li"
                key={section.id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  borderRadius: 1.25,
                  bgcolor: active ? alpha(ACCENT.violet, 0.1) : "transparent",
                  "&:hover": { bgcolor: active ? alpha(ACCENT.violet, 0.14) : "action.hover" },
                  "&:hover .outline-move": { opacity: 1 },
                }}
              >
                <ButtonBase
                  onClick={() => jump(section.id)}
                  data-testid="builder-section-outline-item"
                  sx={{ flex: 1, minWidth: 0, justifyContent: "flex-start", gap: 1, px: 1, py: 0.75, borderRadius: 1.25, textAlign: "left" }}
                >
                  <Box sx={{ display: "grid", placeItems: "center", width: 22, height: 22, flexShrink: 0, borderRadius: 99, typography: "caption", fontWeight: 700, color: active ? "#fff" : ACCENT.violet, bgcolor: active ? ACCENT.violet : alpha(ACCENT.violet, 0.12) }}>
                    {index + 1}
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" noWrap sx={{ fontWeight: active ? 600 : 500 }}>
                      {section.label || `ส่วนที่ ${index + 1}`}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", lineHeight: 1.3 }}>
                      {section.fields.length} คำถาม
                    </Typography>
                  </Box>
                </ButtonBase>
                <Stack className="outline-move" sx={{ opacity: { xs: 1, md: active ? 1 : 0.35 }, transition: "opacity .15s ease", pr: 0.25 }}>
                  <Tooltip title="เลื่อนขึ้น" placement="right">
                    <span>
                      <IconButton size="small" aria-label="เลื่อนส่วนขึ้น" data-testid="builder-section-outline-up" disabled={index === 0} onClick={() => onMove(index, index - 1)} sx={{ p: 0.125 }}>
                        <KeyboardArrowUpRoundedIcon sx={{ fontSize: 18 }} />
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title="เลื่อนลง" placement="right">
                    <span>
                      <IconButton size="small" aria-label="เลื่อนส่วนลง" data-testid="builder-section-outline-down" disabled={index === sections.length - 1} onClick={() => onMove(index, index + 1)} sx={{ p: 0.125 }}>
                        <KeyboardArrowDownRoundedIcon sx={{ fontSize: 18 }} />
                      </IconButton>
                    </span>
                  </Tooltip>
                </Stack>
              </Box>
            );
          })}
        </Stack>
      </Stack>
    </Card>
  );
}

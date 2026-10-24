"use client";

import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import { Alert, Box, Card, Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";

export interface BuilderWorkflowStep {
  title: string;
  description: string;
  done: boolean;
}

const BEFORE_SAVE_NOTES = [
  "รหัสคำถามสร้างอัตโนมัติ",
  "ความคิดเห็นไม่ต้องเปิดคะแนน",
  "น้ำหนักคำถามที่ให้คะแนนรวม 100%",
  "Rubric (ไม่บังคับ): สูตรคะแนน คะแนนผ่าน หรือระดับเกณฑ์พิเศษ",
];

const AFTER_SAVE_STEPS = [
  "ตรวจรายละเอียดและตัวอย่าง",
  "ตั้ง Rubric (ถ้ามี)",
  "ตรวจและเผยแพร่",
  "เชื่อม Assign",
];

/** Compact progress row, the next thing to do, and the two always-visible notes. */
export default function BuilderWorkflowGuide({
  steps,
  activeStep,
}: {
  steps: BuilderWorkflowStep[];
  activeStep: number;
}) {
  const currentStep = steps[activeStep];

  return (
    <Card variant="outlined" sx={{ borderRadius: 3 }}>
      <Stack spacing={2.25} sx={{ p: { xs: 2, md: 3 } }}>
        <Box
          component="ol"
          aria-label="ขั้นตอนสร้างแบบฟอร์ม"
          sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexWrap: "wrap", columnGap: 3, rowGap: 1.25 }}
        >
          {steps.map((step, index) => {
            const current = index === activeStep;
            return (
              <Box
                key={step.title}
                component="li"
                aria-current={current ? "step" : undefined}
                sx={{ display: "flex", alignItems: "center", gap: 1 }}
              >
                <Box
                  sx={(theme) => ({
                    width: 22,
                    height: 22,
                    flexShrink: 0,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: "50%",
                    fontSize: 12,
                    fontWeight: 600,
                    color: step.done ? "#fff" : current ? "primary.main" : "text.disabled",
                    bgcolor: step.done ? "success.main" : "transparent",
                    border: step.done ? 0 : "1.5px solid",
                    borderColor: current ? "primary.main" : alpha(theme.palette.text.primary, 0.18),
                  })}
                >
                  {step.done ? <CheckRoundedIcon sx={{ fontSize: 15 }} titleAccess="เสร็จแล้ว" /> : index + 1}
                </Box>
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: current ? 600 : 400,
                    color: current ? "text.primary" : step.done ? "text.secondary" : "text.disabled",
                  }}
                >
                  {step.title}
                </Typography>
              </Box>
            );
          })}
        </Box>

        {currentStep && (
          <Box sx={{ pl: 1.5, borderLeft: "2px solid", borderColor: "primary.main" }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              ขั้นต่อไป: {currentStep.title}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {currentStep.description}
            </Typography>
          </Box>
        )}

        <Stack spacing={1.25}>
          <Alert severity="warning" role="note">
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
              สิ่งที่ควรรู้ก่อนบันทึก
            </Typography>
            <Typography variant="caption" component="div" sx={{ lineHeight: 1.7 }}>
              {BEFORE_SAVE_NOTES.join(" · ")}
            </Typography>
          </Alert>

          <Box sx={{ px: 0.5 }}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { sm: "baseline" } }}>
              <Typography variant="body2" sx={{ fontWeight: 600, flexShrink: 0 }}>
                หลังบันทึกฉบับร่าง
              </Typography>
              <Box component="ol" sx={{
                display: "flex", flexWrap: "wrap", alignItems: "center", gap: 0.75,
                listStyle: "none", m: 0, p: 0, color: "text.secondary",
                fontSize: 13, lineHeight: 1.7,
              }}>
                {AFTER_SAVE_STEPS.map((label, index) => (
                  <Box component="li" key={label} sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                    {index > 0 && <Box component="span" aria-hidden="true" sx={{ color: "text.disabled" }}>→</Box>}
                    {label}
                  </Box>
                ))}
              </Box>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
              แก้โครงสร้างหลังเผยแพร่ ต้องสร้างเวอร์ชันใหม่
            </Typography>
          </Box>
        </Stack>
      </Stack>
    </Card>
  );
}

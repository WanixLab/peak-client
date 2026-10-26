"use client";

import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import { Alert, Box, Card, Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";

export interface BuilderWorkflowStep {
  title: string;
  description: string;
  done: boolean;
}

const BEFORE_SAVE_NOTE =
  "ระบบสร้างรหัสคำถามให้เอง คำถามแบบแสดงความคิดเห็นไม่ต้องเปิดคะแนน หน้านี้แค่เลือกว่าข้อไหนให้คะแนน ส่วนตัวเลขคะแนนตั้งที่หน้า Rubric";

const AFTER_SAVE_NOTE =
  "ไปหน้า Rubric เพื่อตั้งคะแนนเต็ม น้ำหนัก และคะแนนของตัวเลือก แล้วเผยแพร่และนำไปมอบหมายงาน";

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
              ถัดไป: {currentStep.title}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {currentStep.description}
            </Typography>
          </Box>
        )}

        <Stack spacing={1.25}>
          <Alert severity="warning" role="note">
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
              ก่อนบันทึก
            </Typography>
            <Typography variant="body2" component="div" sx={{ lineHeight: 1.7 }}>
              {BEFORE_SAVE_NOTE}
            </Typography>
          </Alert>

          <Box sx={{ px: 0.5 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              หลังบันทึกแล้ว
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {AFTER_SAVE_NOTE}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
              ถ้าเผยแพร่แล้วอยากแก้คำถาม ต้องสร้างเวอร์ชันใหม่
            </Typography>
          </Box>
        </Stack>
      </Stack>
    </Card>
  );
}

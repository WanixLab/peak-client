"use client";

import { useState } from "react";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import LightbulbOutlinedIcon from "@mui/icons-material/LightbulbOutlined";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { ACCENT } from "@/theme/accents";
import { Box, ButtonBase, Card, Collapse, Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";

export interface BuilderWorkflowStep {
  title: string;
  description: string;
  done: boolean;
}

const TIPS = [
  "ระบบสร้างรหัสคำถามให้อัตโนมัติ",
  "หน้านี้แค่เลือกว่าข้อไหนให้คะแนน ตัวเลขคะแนนและน้ำหนักไปตั้งที่หน้า Rubric หลังบันทึก",
  "คำถามแบบแสดงความคิดเห็นไม่ต้องเปิดคะแนน",
  "เผยแพร่แล้วแก้คำถามไม่ได้ ต้องสร้างเวอร์ชันใหม่",
];

/** Connected stepper, the next thing to do, and short tips tucked behind a toggle. */
export default function BuilderWorkflowGuide({
  steps,
  activeStep,
}: {
  steps: BuilderWorkflowStep[];
  activeStep: number;
}) {
  const [showTips, setShowTips] = useState(false);
  const currentStep = steps[activeStep];

  return (
    <Card variant="outlined" sx={{ borderRadius: 1.5 }}>
      <Stack spacing={2.5} sx={{ p: { xs: 2, md: 3 } }}>
        <Box
          component="ol"
          aria-label="ขั้นตอนสร้างแบบฟอร์ม"
          sx={{
            listStyle: "none",
            m: 0,
            p: 0,
            display: "grid",
            gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`,
          }}
        >
          {steps.map((step, index) => {
            const current = index === activeStep;
            const last = index === steps.length - 1;
            return (
              <Box
                key={step.title}
                component="li"
                aria-current={current ? "step" : undefined}
                sx={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 0.75 }}
              >
                {!last && (
                  <Box
                    aria-hidden
                    sx={(theme) => ({
                      position: "absolute",
                      top: 14,
                      left: "calc(50% + 18px)",
                      right: "calc(-50% + 18px)",
                      height: 2,
                      borderRadius: 1,
                      bgcolor: step.done ? "success.main" : alpha(theme.palette.text.primary, 0.1),
                    })}
                  />
                )}
                <Box
                  sx={(theme) => ({
                    width: 30,
                    height: 30,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: "50%",
                    fontSize: 13,
                    fontWeight: 600,
                    color: step.done || current ? "#fff" : "text.disabled",
                    bgcolor: step.done ? "success.main" : current ? "primary.main" : "transparent",
                    border: step.done || current ? 0 : "1.5px solid",
                    borderColor: alpha(theme.palette.text.primary, 0.15),
                    boxShadow: current ? `0 0 0 4px ${alpha(theme.palette.primary.main, 0.15)}` : "none",
                  })}
                >
                  {step.done ? <CheckRoundedIcon sx={{ fontSize: 17 }} titleAccess="เสร็จแล้ว" /> : index + 1}
                </Box>
                <Typography
                  variant="caption"
                  sx={{
                    textAlign: "center",
                    lineHeight: 1.35,
                    px: 0.5,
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

        {/* ขั้นต่อไป (ฟ้า) + ข้อควรรู้ (เหลืองอ่อน) แยกโทนกันชัดเจน */}
        <Box sx={(theme) => ({ borderRadius: 1.5, border: "1px solid", borderColor: alpha(theme.palette.text.primary, 0.08), overflow: "hidden" })}>
          <Stack direction="row" sx={{ alignItems: "center", gap: 1.75, px: 2, py: 1.5, flexWrap: "wrap" }}>
            {currentStep && (
              <Stack direction="row" spacing={1.5} sx={{ flex: 1, minWidth: 220, alignItems: "center" }}>
                <Box sx={{ width: 36, height: 36, flexShrink: 0, display: "grid", placeItems: "center", borderRadius: 1.25, bgcolor: alpha(ACCENT.blue, 0.1), color: ACCENT.blue }}>
                  <ArrowForwardRoundedIcon sx={{ fontSize: 20 }} />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" sx={{ display: "block", color: ACCENT.blue, fontWeight: 600, lineHeight: 1.4 }}>
                    ขั้นต่อไป: {currentStep.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">{currentStep.description}</Typography>
                </Box>
              </Stack>
            )}
            <ButtonBase
              onClick={() => setShowTips((open) => !open)}
              aria-expanded={showTips}
              data-testid="builder-guide-tips-toggle"
              sx={{
                gap: 0.75, px: 1.25, py: 0.75, borderRadius: 1.25, typography: "body2", fontWeight: 600,
                color: "#a16207", bgcolor: alpha(ACCENT.amber, showTips ? 0.16 : 0.1),
                "&:hover": { bgcolor: alpha(ACCENT.amber, 0.18) },
              }}
            >
              <LightbulbOutlinedIcon sx={{ fontSize: 18 }} />
              ข้อควรรู้
              <ExpandMoreRoundedIcon sx={{ fontSize: 18, transition: "transform .2s", transform: showTips ? "rotate(180deg)" : "none" }} />
            </ButtonBase>
          </Stack>

          <Collapse in={showTips} unmountOnExit>
            <Box
              sx={(theme) => ({
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" },
                gap: 1,
                px: 2,
                py: 1.5,
                borderTop: "1px solid",
                borderColor: alpha(theme.palette.text.primary, 0.08),
                bgcolor: alpha(ACCENT.amber, 0.04),
              })}
            >
              {TIPS.map((tip) => (
                <Stack key={tip} direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
                  <InfoOutlinedIcon sx={{ fontSize: 17, mt: "2px", color: ACCENT.amber, flexShrink: 0 }} />
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>{tip}</Typography>
                </Stack>
              ))}
            </Box>
          </Collapse>
        </Box>
      </Stack>
    </Card>
  );
}

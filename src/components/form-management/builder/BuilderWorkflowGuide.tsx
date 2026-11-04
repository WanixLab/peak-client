"use client";

import { useState } from "react";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import LightbulbOutlinedIcon from "@mui/icons-material/LightbulbOutlined";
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

        <Box
          sx={(theme) => ({
            borderRadius: 1.5,
            bgcolor: alpha(theme.palette.primary.main, 0.06),
            px: 2,
            py: 1.5,
          })}
        >
          <Stack direction="row" sx={{ alignItems: "center", gap: 2, flexWrap: "wrap" }}>
            {currentStep && (
              <Box sx={{ flex: 1, minWidth: 220 }}>
                <Typography variant="caption" sx={{ color: "primary.main", fontWeight: 600 }}>
                  ขั้นต่อไป
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {currentStep.title}
                  <Box component="span" sx={{ fontWeight: 400, color: "text.secondary" }}>
                    {" — "}
                    {currentStep.description}
                  </Box>
                </Typography>
              </Box>
            )}
            <ButtonBase
              onClick={() => setShowTips((open) => !open)}
              aria-expanded={showTips}
              sx={{ gap: 0.5, px: 1, py: 0.5, borderRadius: 1.25, color: "text.secondary", typography: "body2" }}
            >
              <LightbulbOutlinedIcon sx={{ fontSize: 18, color: "warning.main" }} />
              ข้อควรรู้
              <ExpandMoreRoundedIcon
                sx={{ fontSize: 18, transition: "transform .2s", transform: showTips ? "rotate(180deg)" : "none" }}
              />
            </ButtonBase>
          </Stack>

          <Collapse in={showTips} unmountOnExit>
            <Box component="ul" sx={{ m: 0, mt: 1.25, pl: 2.5, color: "text.secondary" }}>
              {TIPS.map((tip) => (
                <Typography key={tip} component="li" variant="body2" sx={{ lineHeight: 1.8 }}>
                  {tip}
                </Typography>
              ))}
            </Box>
          </Collapse>
        </Box>
      </Stack>
    </Card>
  );
}

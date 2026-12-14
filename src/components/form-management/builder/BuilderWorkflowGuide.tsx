"use client";

import * as React from "react";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import { Box, ButtonBase, Card, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { uiPx } from '@/lib/fontScale';

export interface BuilderWorkflowStep {
  title: string;
  description: string;
  done: boolean;
  /** ปิดการกดเลือกขั้นนี้ (เช่น ขั้นก่อนหน้ายังไม่ครบ) ใช้เมื่อส่ง `onSelect` */
  disabled?: boolean;
}

/** Connected stepper — ตรึงไว้ใต้แถบหัวเว็บตอนเลื่อน ให้เห็นความคืบหน้าตลอด */
export default function BuilderWorkflowGuide({
  steps,
  activeStep,
  onSelect,
  ariaLabel = "ขั้นตอนสร้างแบบฟอร์ม",
}: {
  steps: BuilderWorkflowStep[];
  activeStep: number;
  /** ส่งมาเมื่ออยากให้กดที่ขั้นเพื่อกระโดดไปขั้นนั้นได้ */
  onSelect?: (index: number) => void;
  ariaLabel?: string;
}) {
  // บอกความสูงของ stepper ผ่าน CSS variable ให้ส่วนที่ติดอยู่ใต้มัน (คลังคำถาม) เลื่อนลงไม่ให้ทับกัน
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty("--builder-guide-bottom", `${parseFloat(getComputedStyle(el).top) + el.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--builder-guide-bottom");
    };
  }, []);
  return (
    <Card ref={ref} variant="outlined" sx={{ borderRadius: 1.5, position: "sticky", top: `calc(${uiPx(64)} + 8px)`, zIndex: 6, overflow: "visible",
      // ปิดช่องว่างระหว่างหัวเว็บกับการ์ด ไม่ให้เนื้อหาที่เลื่อนผ่านโผล่ให้เห็น
      "&::before": { content: "\"\"", position: "absolute", left: -1, right: -1, bottom: "100%", height: 8, bgcolor: "background.default" }, boxShadow: (theme) => `0 4px 12px ${alpha(theme.palette.common.black, 0.04)}` }}>
      <Box
        component="ol"
        aria-label={ariaLabel}
        sx={{ listStyle: "none", m: 0, px: { xs: 1.5, md: 2.5 }, py: 1.25, display: "flex", alignItems: "flex-start", gap: 0.5 }}
      >
        {steps.map((step, index) => {
          const current = index === activeStep;
          const last = index === steps.length - 1;
          return (
            <React.Fragment key={step.title}>
              <Box
                component="li"
                aria-current={current ? "step" : undefined}
                title={step.title}
                sx={{ display: "flex", flexDirection: "column", alignItems: "center", flex: "0 1 auto", minWidth: 0, maxWidth: { xs: 140, md: uiPx(170) } }}
              >
                <ButtonBase
                  disabled={!onSelect || step.disabled}
                  onClick={() => onSelect?.(index)}
                  sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 0.5, maxWidth: "100%", px: 0.5, borderRadius: 1, opacity: onSelect && step.disabled ? 0.5 : 1,
                    "&.Mui-disabled": { cursor: onSelect ? "not-allowed" : "default", pointerEvents: onSelect ? "auto" : "none" } }}
                >
                <Box
                  sx={(theme) => ({
                    width: uiPx(22),
                    height: uiPx(22),
                    flexShrink: 0,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: "50%",
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: step.done || current ? "#fff" : "text.disabled",
                    bgcolor: step.done ? "success.main" : current ? "primary.main" : "transparent",
                    border: step.done || current ? 0 : "1.5px solid",
                    borderColor: theme.palette.divider,
                    boxShadow: current ? `0 0 0 3px ${alpha(theme.palette.primary.main, 0.16)}` : "none",
                  })}
                >
                  {step.done ? <CheckRoundedIcon sx={{ fontSize: 14 }} titleAccess="เสร็จแล้ว" /> : index + 1}
                </Box>
                <Typography
                  variant="caption"
                  noWrap
                  sx={{
                    maxWidth: "100%",
                    lineHeight: 1.3,
                    // จอเล็กแสดงชื่อเฉพาะขั้นปัจจุบัน
                    display: { xs: current ? "block" : "none", md: "block" },
                    fontWeight: current ? 600 : 400,
                    color: current ? "text.primary" : step.done ? "text.secondary" : "text.disabled",
                  }}
                >
                  {step.title}
                </Typography>
                </ButtonBase>
              </Box>
              {!last && (
                <Box
                  component="li"
                  aria-hidden
                  sx={(theme) => ({
                    flex: "1 1 16px",
                    minWidth: 12,
                    mt: uiPx(10), // กึ่งกลางวงกลม (22px)
                    height: 2,
                    borderRadius: 1,
                    bgcolor: step.done ? alpha(theme.palette.success.main, 0.6) : theme.palette.divider,
                  })}
                />
              )}
            </React.Fragment>
          );
        })}
      </Box>
    </Card>
  );
}

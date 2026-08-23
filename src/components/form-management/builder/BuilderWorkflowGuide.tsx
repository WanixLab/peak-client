"use client";

import * as React from "react";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import CheckBoxOutlinedIcon from "@mui/icons-material/CheckBoxOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import { Alert, Avatar, Box, Card, Chip, Collapse, Divider, IconButton, Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";

export interface BuilderWorkflowStep {
  title: string;
  description: string;
  done: boolean;
}

/**
 * The collapsible "ขั้นตอนสร้างแบบฟอร์มและนำไปใช้" panel — a six-step checklist
 * that marks off what the draft already satisfies and highlights the step the
 * author is on. Purely a read of the steps it is handed; the open/closed state
 * is its own business.
 */
export default function BuilderWorkflowGuide({
  steps,
  activeStep,
}: {
  steps: BuilderWorkflowStep[];
  activeStep: number;
}) {
  const [guideOpen, setGuideOpen] = React.useState(true);
  const workflowSteps = steps;
  const activeWorkflowStep = activeStep;

  return (
    <Card sx={(theme) => ({ ...softCard(theme), overflow: "hidden" })}>
      <Box sx={{ height: 4, bgcolor: ACCENT.blue }} />
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ alignItems: "center", px: { xs: 2, md: 2.5 }, py: 2 }}
      >
        <Avatar
          sx={{
            width: 38,
            height: 38,
            bgcolor: alpha(ACCENT.blue, 0.11),
            color: ACCENT.blue,
          }}
        >
          <FormatListBulletedIcon fontSize="small" />
        </Avatar>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            ขั้นตอนสร้างแบบฟอร์มและนำไปใช้
          </Typography>
          <Typography variant="body2" color="text.secondary">
            ทำตามลำดับนี้เพื่อให้ Form Version พร้อมตรวจสอบและเผยแพร่
          </Typography>
        </Box>
        <Chip
          size="small"
          label={`ขั้นตอนปัจจุบัน ${activeWorkflowStep + 1} จาก ${workflowSteps.length}`}
          sx={{
            display: { xs: "none", sm: "inline-flex" },
            bgcolor: alpha(ACCENT.blue, 0.09),
            color: ACCENT.blue,
            fontWeight: 500,
          }}
        />
        <IconButton
          aria-label={guideOpen ? "ซ่อนคำแนะนำ" : "แสดงคำแนะนำ"}
          onClick={() => setGuideOpen((current) => !current)}
        >
          <ExpandMoreIcon
            sx={{
              transform: guideOpen ? "rotate(180deg)" : "none",
              transition: "transform .2s",
            }}
          />
        </IconButton>
      </Stack>
      <Collapse in={guideOpen}>
        <Divider />
        <Stack spacing={2} sx={{ p: { xs: 2, md: 2.5 }, pt: 2 }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2, 1fr)",
                xl: "repeat(3, 1fr)",
              },
              gap: 1.25,
            }}
          >
            {workflowSteps.map((step, index) => {
              const current = index === activeWorkflowStep;
              const color = step.done
                ? ACCENT.green
                : current
                  ? ACCENT.blue
                  : ACCENT.slate;
              return (
                <Box
                  key={step.title}
                  sx={{
                    display: "flex",
                    gap: 1.25,
                    p: 1.5,
                    borderRadius: 2.25,
                    border: "1px solid",
                    borderColor: alpha(color, current ? 0.38 : 0.18),
                    bgcolor: alpha(color, current ? 0.065 : 0.025),
                  }}
                >
                  <Avatar
                    sx={{
                      width: 32,
                      height: 32,
                      bgcolor: alpha(color, 0.13),
                      color,
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    {step.done ? (
                      <CheckBoxOutlinedIcon sx={{ fontSize: 18 }} />
                    ) : (
                      index + 1
                    )}
                  </Avatar>
                  <Box sx={{ minWidth: 0 }}>
                    <Stack
                      direction="row"
                      sx={{
                        alignItems: "center",
                        gap: 0.6,
                        flexWrap: "wrap",
                      }}
                    >
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {step.title}
                      </Typography>
                      {current && (
                        <Chip
                          label="ทำขั้นตอนนี้"
                          size="small"
                          sx={{
                            height: 20,
                            bgcolor: alpha(color, 0.1),
                            color,
                            fontSize: 10,
                          }}
                        />
                      )}
                    </Stack>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: "block", mt: 0.35, lineHeight: 1.55 }}
                    >
                      {step.description}
                    </Typography>
                  </Box>
                </Box>
              );
            })}
          </Box>

          <Alert severity="info">
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
              สิ่งที่ควรรู้ก่อนบันทึก
            </Typography>
            <Typography
              variant="caption"
              component="div"
              sx={{ lineHeight: 1.7 }}
            >
              รหัสคำถามระบบสร้างให้เอง ไม่ต้องกรอก ·
              ช่องความคิดเห็นไม่ต้องเปิดใช้คะแนน · ถ้ามีคำถามให้คะแนน
              น้ำหนักต้องรวม 100% · Rubric เป็นตัวเลือก
              ใช้เมื่ออยากเปลี่ยนสูตร กำหนดคะแนนผ่าน
              หรือให้ผู้ประเมินเลือกระดับเกณฑ์
            </Typography>
          </Alert>

          <Box
            sx={{
              p: 1.75,
              borderRadius: 2.25,
              bgcolor: alpha(ACCENT.violet, 0.055),
              border: "1px solid",
              borderColor: alpha(ACCENT.violet, 0.16),
            }}
          >
            <Typography
              variant="body2"
              sx={{ fontWeight: 600, color: ACCENT.violet }}
            >
              หลังจากบันทึกฉบับร่างแล้วต้องทำอะไรต่อ
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mt: 0.5, lineHeight: 1.7 }}
            >
              1. เปิดหน้ารายละเอียดเพื่อตรวจข้อมูลและ Preview อีกครั้ง&nbsp;
              2. ถ้าต้องการสูตรหรือเกณฑ์พิเศษ ให้ไปตั้งค่า Rubric&nbsp; 3.
              ตรวจความพร้อมและเผยแพร่ Version&nbsp; 4. Version
              ที่เผยแพร่แล้วจะแก้โครงสร้างเดิมไม่ได้ หากต้องแก้ให้สร้าง
              Version ใหม่&nbsp; 5. เมื่อเผยแพร่แล้วจึงพร้อมนำไปเชื่อมกับ
              Assign
            </Typography>
          </Box>
        </Stack>
      </Collapse>
    </Card>

  );
}

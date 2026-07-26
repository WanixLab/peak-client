"use client";
import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { Box, Card, CardContent, Stack, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import PageHeader from "@/components/common/PageHeader";
import Button from "@/components/common/Button";
import MemberForm from "@/components/members/MemberForm";
import { alert } from "@/components/alert/AlertProvider";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import { getMember, updateMember, type MemberInput } from "@/data/members";
export default function EditMemberPage() {
  const router = useRouter();
  const params = useParams<{
    id: string;
  }>();
  const existing = getMember(params.id);
  const [member, setMember] = React.useState<MemberInput | null>(
    existing
      ? {
          name: existing.name,
          email: existing.email,
          username: existing.username,
          role: existing.role,
          department: existing.department,
          groups: existing.groups,
          status: existing.status,
        }
      : null,
  );
  const [valid, setValid] = React.useState(Boolean(existing));
  const back = () => router.push("/users/members");
  if (!existing || !member) {
    return (
      <Stack spacing={3}>
        <PageHeader title="แก้ไขสมาชิก" />
        <Card sx={softCard}>
          <CardContent sx={{ textAlign: "center", py: 6 }}>
            <InfoOutlinedIcon sx={{ fontSize: 40, color: "text.disabled" }} />
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              ไม่พบสมาชิกที่ต้องการแก้ไข
            </Typography>
            <Box sx={{ mt: 2 }}>
              <Button
                variant="soft"
                color={ACCENT.violet}
                startIcon={ArrowBackIcon}
                onClick={back}
              >
                กลับไปหน้ารายการ
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Stack>
    );
  }
  const leave = async () => {
    const stay = await alert.confirm(
      "ออกจากหน้านี้?",
      "การเปลี่ยนแปลงที่ยังไม่บันทึกจะหายไป",
      { confirmText: "อยู่ต่อ", cancelText: "ออก", dismissible: false },
    );
    if (!stay) back();
  };
  const save = async () => {
    if (!valid) {
      await alert.error(
        "ข้อมูลไม่ครบถ้วน",
        "กรุณาระบุชื่อ อีเมล และชื่อผู้ใช้ให้ถูกต้อง",
      );
      return;
    }
    const confirmed = await alert.confirm(
      "ยืนยันการบันทึก?",
      `บันทึกการแก้ไขสมาชิก “${member.name}” ใช่หรือไม่`,
      { confirmText: "บันทึก", cancelText: "ยกเลิก", icon: "success" },
    );
    if (!confirmed) return;
    updateMember(params.id, member);
    await alert.success(
      "บันทึกการแก้ไขแล้ว",
      `ปรับปรุงสมาชิก “${member.name}” เรียบร้อย`,
    );
    back();
  };
  return (
    <Stack spacing={3}>
      <PageHeader
        title="แก้ไขสมาชิก"
        description={existing.name}
        actions={
          <Button
            variant="ghost"
            color={ACCENT.violet}
            startIcon={ArrowBackIcon}
            onClick={leave}
          >
            กลับ
          </Button>
        }
      />
      <MemberForm
        initial={member}
        onChange={(value, isValid) => {
          setMember(value);
          setValid(isValid);
        }}
      />
      <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
        <Button variant="solid" color={ACCENT.red} onClick={leave}>
          ยกเลิก
        </Button>
        <Button variant="solid" color={ACCENT.green} onClick={save}>
          บันทึกการแก้ไข
        </Button>
      </Stack>
    </Stack>
  );
}

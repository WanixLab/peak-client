"use client";

import * as React from "react";
import {
  Alert,
  Avatar,
  AvatarGroup,
  Box,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormHelperText,
  FormLabel,
  Grid,
  IconButton,
  OutlinedInput,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/EditOutlined";
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import GroupsIcon from "@mui/icons-material/Groups";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import PeopleIcon from "@mui/icons-material/People";
import BarChartIcon from "@mui/icons-material/BarChart";
import PageHeader from "@/components/common/PageHeader";
import KpiCard from "@/components/common/KpiCard";
import Button from "@/components/common/Button";
import Chip from "@/components/common/Chip";
import StudentMembersPicker, {
  STUDENT_GROUP_ROLES,
  type StudentGroupMembership,
} from "@/components/academic-data/StudentMembersPicker";
import { alert } from "@/components/alert/AlertProvider";
import { ACCENT } from "@/theme/accents";
import { softCard, softCardHover } from "@/theme/surfaces";
import {
  GROUPS as SEED_GROUPS,
  STUDENTS,
  SUBJECTS,
  membersOf,
  type Group,
  type Subject,
} from "@/data/academicData";

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

// groups ไม่ผูก course โดยตรง; ความสัมพันธ์อยู่ใน group_members.course_id
// หน้านี้เลือกวิชาเพื่อจัดการสมาชิกของกลุ่มในบริบทของรายวิชานั้น
const GROUPABLE_SUBJECTS = SUBJECTS;

interface GroupInput {
  name: string;
  memberships: StudentGroupMembership[];
}
const emptyInput = (): GroupInput => ({ name: "", memberships: [] });

const labelSx = {
  mb: 0.75,
  color: "text.primary",
  "&.Mui-focused": { color: "text.primary" },
  "& .MuiFormLabel-asterisk": { color: "error.main" },
} as const;
const helperSx = { mx: 0, mt: 0.75, minHeight: 20 } as const;

/** กล่องเพิ่ม/แก้ไขกลุ่ม — remount ใหม่ทุกครั้งที่เปิด (ผ่าน `key`) เพื่อ seed จาก `initial` */
function GroupFormDialog({
  open,
  subject,
  initial,
  onClose,
  onSubmit,
}: {
  open: boolean;
  subject: Subject | null;
  initial?: GroupInput;
  onClose: () => void;
  onSubmit: (input: GroupInput) => void;
}) {
  const initialForm = initial ?? emptyInput();
  const [form, setForm] = React.useState<GroupInput>(initialForm);
  const [touched, setTouched] = React.useState(false);

  const nameError = touched && !form.name.trim();
  const isDirty =
    form.name !== initialForm.name ||
    JSON.stringify(form.memberships) !==
      JSON.stringify(initialForm.memberships);

  const submit = () => {
    setTouched(true);
    if (form.name.trim()) {
      onSubmit({ ...form, name: form.name.trim() });
    }
  };

  const close = async () => {
    const stay = await alert.confirm(
      "ออกจากหน้าต่างนี้?",
      isDirty
        ? "การเปลี่ยนแปลงที่ยังไม่บันทึกจะหายไป"
        : "ต้องการปิดหน้าต่างนี้ใช่หรือไม่",
      { confirmText: "อยู่ต่อ", cancelText: "ออก", dismissible: false },
    );
    if (!stay) onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      fullWidth
      maxWidth="md"
      sx={{ "& .MuiDialog-paper": { borderRadius: 3 } }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
          <Avatar
            variant="rounded"
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              bgcolor: alpha(ACCENT.violet, 0.12),
              color: ACCENT.violet,
            }}
          >
            <GroupsIcon />
          </Avatar>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {initial ? "แก้ไขกลุ่ม" : "เพิ่มกลุ่ม"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {subject
                ? `วิชา ${subject.code} — ${subject.name}`
                : "กำหนดชื่อและสมาชิกของกลุ่ม"}
            </Typography>
          </Box>
        </Stack>
      </DialogTitle>
      <DialogContent dividers sx={{ py: 2.5 }}>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <FormControl fullWidth required error={nameError}>
            <FormLabel sx={labelSx}>ชื่อกลุ่ม / หัวข้อโปรเจกต์</FormLabel>
            <OutlinedInput
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="เช่น ทีมพัฒนาเว็บแอปพลิเคชัน"
              autoFocus
            />
            <FormHelperText sx={helperSx}>
              {nameError ? "กรุณากรอกชื่อกลุ่ม" : "ชื่อที่จะแสดงบนการ์ดกลุ่ม"}
            </FormHelperText>
          </FormControl>
          <Box>
            <FormLabel sx={labelSx}>สมาชิกและบทบาทในกลุ่ม</FormLabel>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mb: 1.25 }}
            >
              Role ควบคุมสิทธิ์ในกลุ่ม
              ส่วนตำแหน่งเป็นชื่อเรียกอิสระและไม่มีผลต่อสิทธิ์
            </Typography>
            <StudentMembersPicker
              students={STUDENTS}
              memberships={form.memberships}
              onChange={(memberships) =>
                setForm((previous) => ({ ...previous, memberships }))
              }
            />
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2.25 }}>
        <Button variant="solid" color={ACCENT.red} onClick={close}>
          ยกเลิก
        </Button>
        <Button variant="solid" color={ACCENT.green} onClick={submit}>
          บันทึก
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function GroupCard({
  group,
  onEdit,
  onDelete,
}: {
  group: Group;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const members = membersOf(group);
  const roleCounts = (
    group.memberDetails ??
    members.map((member, index) => ({
      studentId: member.id,
      roleId: index === 0 ? "LEADER" : "MEMBER",
      position: "",
    }))
  ).reduce<Record<string, number>>(
    (counts, member) => ({
      ...counts,
      [member.roleId]: (counts[member.roleId] ?? 0) + 1,
    }),
    {},
  );
  return (
    <Card
      sx={[
        softCardHover,
        {
          height: "100%",
          position: "relative",
          overflow: "hidden",
          "@keyframes groupCardSheen": {
            "0%": { backgroundPosition: "0% 50%" },
            "100%": { backgroundPosition: "200% 50%" },
          },
          "&::before": {
            content: '""',
            position: "absolute",
            inset: "0 0 auto 0",
            height: 4,
            backgroundImage: `linear-gradient(90deg, ${alpha(
              ACCENT.violet,
              0.35,
            )}, ${ACCENT.violet}, ${alpha(ACCENT.violet, 0.35)}, ${
              ACCENT.violet
            }, ${alpha(ACCENT.violet, 0.35)})`,
            backgroundSize: "200% 100%",
            backgroundPosition: "0% 50%",
          },
          "&:hover::before": {
            animation: "groupCardSheen 2.5s linear infinite",
            "@media (prefers-reduced-motion: reduce)": {
              animation: "none",
            },
          },
        },
      ]}
    >
      <CardContent sx={{ p: 2.25, pt: 2.5, "&:last-child": { pb: 2.25 } }}>
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ alignItems: "flex-start", mb: 2 }}
        >
          <Avatar
            variant="rounded"
            sx={{
              background: `linear-gradient(135deg, ${alpha(
                ACCENT.violet,
                0.18,
              )}, ${alpha(ACCENT.violet, 0.08)})`,
              color: ACCENT.violet,
              width: 44,
              height: 44,
              borderRadius: 2.5,
              boxShadow: `inset 0 0 0 1px ${alpha(ACCENT.violet, 0.15)}`,
            }}
          >
            <GroupsIcon />
          </Avatar>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 700,
                lineHeight: 1.35,
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: 2,
                overflow: "hidden",
              }}
            >
              {group.name}
            </Typography>
          </Box>
          <Stack direction="row" spacing={0.25}>
            <Tooltip title="แก้ไข">
              <IconButton
                size="small"
                onClick={onEdit}
                sx={{
                  "&:hover": {
                    bgcolor: alpha(ACCENT.blue, 0.1),
                    color: ACCENT.blue,
                  },
                }}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="ลบ">
              <IconButton
                size="small"
                sx={{
                  color: "text.secondary",
                  "&:hover": {
                    color: "error.main",
                    bgcolor: alpha(ACCENT.red, 0.08),
                  },
                }}
                onClick={onDelete}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>

        <Box
          sx={{
            p: 1.5,
            borderRadius: 2.5,
            bgcolor: alpha(ACCENT.violet, 0.05),
            border: "1px solid",
            borderColor: alpha(ACCENT.violet, 0.12),
          }}
        >
          <Stack
            direction="row"
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
              mb: 1.25,
            }}
          >
            <Typography
              variant="caption"
              sx={{ fontWeight: 700, color: "text.secondary" }}
            >
              สมาชิกในทีม
            </Typography>
            <Chip
              size="sm"
              variant="plain"
              icon={PeopleIcon}
              color={ACCENT.violet}
              label={`${members.length} คน`}
            />
          </Stack>
          <AvatarGroup
            max={5}
            sx={{
              justifyContent: "flex-start",
              mb: 1.5,
              "& .MuiAvatar-root": {
                width: 34,
                height: 34,
                fontSize: 12,
                fontWeight: 700,
                border: "3px solid",
                borderColor: "background.paper",
                boxShadow: "0 0 0 1px rgba(109, 40, 217, 0.08)",
              },
            }}
          >
            {members.map((member, index) => {
              const palette = [
                { bg: "#ede9fe", color: ACCENT.violet },
                { bg: "#dbeafe", color: ACCENT.blue },
                { bg: "#cffafe", color: ACCENT.cyan },
                { bg: "#dcfce7", color: ACCENT.green },
              ];
              const color = palette[index % palette.length];
              return (
                <Tooltip
                  key={member.id}
                  title={`${member.name} (${member.code})`}
                >
                  <Avatar sx={{ bgcolor: color.bg, color: color.color }}>
                    {initials(member.name)}
                  </Avatar>
                </Tooltip>
              );
            })}
          </AvatarGroup>
          <Stack
            direction="row"
            spacing={0.75}
            sx={{ flexWrap: "wrap", gap: 0.75 }}
          >
            {Object.entries(roleCounts).map(([role, count]) => {
              const meta =
                STUDENT_GROUP_ROLES[role as keyof typeof STUDENT_GROUP_ROLES];
              return meta ? (
                <Chip
                  key={role}
                  size="sm"
                  variant="plain"
                  color={meta.color}
                  label={`${meta.label} ${count}`}
                />
              ) : null;
            })}
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
}

export default function GroupsPage() {
  const [groups, setGroups] = React.useState<Group[]>(SEED_GROUPS);
  const [subjectId, setSubjectId] = React.useState<string>(
    GROUPABLE_SUBJECTS[0]?.id ?? "",
  );
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Group | null>(null);
  const [formKey, setFormKey] = React.useState(0);

  const subject = SUBJECTS.find((s) => s.id === subjectId) ?? null;
  const subjectGroups = React.useMemo(
    () => groups.filter((g) => g.subjectId === subjectId),
    [groups, subjectId],
  );

  const summary = React.useMemo(() => {
    const groupedStudentIds = new Set(groups.flatMap((g) => g.memberIds));
    const sizes = groups.map((g) => g.memberIds.length);
    return {
      totalGroups: groups.length,
      groupableSubjects: GROUPABLE_SUBJECTS.length,
      studentsGrouped: groupedStudentIds.size,
      avgSize:
        sizes.length === 0
          ? 0
          : Math.round((sizes.reduce((a, b) => a + b, 0) / sizes.length) * 10) /
            10,
    };
  }, [groups]);

  const openAdd = () => {
    setEditing(null);
    setFormKey((k) => k + 1);
    setDialogOpen(true);
  };
  const openEdit = (group: Group) => {
    setEditing(group);
    setFormKey((k) => k + 1);
    setDialogOpen(true);
  };

  const handleSubmit = (input: GroupInput) => {
    const memberIds = input.memberships.map(
      (membership) => membership.studentId,
    );
    setGroups((prev) =>
      editing
        ? prev.map((g) =>
            g.id === editing.id
              ? {
                  ...g,
                  name: input.name,
                  memberIds,
                  memberDetails: input.memberships,
                }
              : g,
          )
        : [
            ...prev,
            {
              id: `grp-${Date.now()}`,
              code: `G${String(prev.length + 1).padStart(2, "0")}`,
              name: input.name,
              memberIds,
              memberDetails: input.memberships,
              subjectId,
            },
          ],
    );
    setDialogOpen(false);
  };

  const handleDelete = async (group: Group) => {
    if (
      !(await alert.confirm(
        "ลบกลุ่ม?",
        `ลบ “${group.code} — ${group.name}” ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
        {
          confirmText: "ลบ",
          cancelText: "ยกเลิก",
          danger: true,
          icon: "warning",
        },
      ))
    )
      return;
    setGroups((previous) => previous.filter((item) => item.id !== group.id));
    await alert.success("ลบแล้ว", `ลบกลุ่ม “${group.code}” เรียบร้อย`);
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        title="กลุ่ม / ทีม"
        description="ข้อมูลจาก groups และ group_members — ความสัมพันธ์ของกลุ่มกับรายวิชาถูกกำหนดที่สมาชิกกลุ่ม"
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="กลุ่มทั้งหมด"
            value={summary.totalGroups}
            icon={GroupsIcon}
            color={ACCENT.violet}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="วิชาที่ใช้กลุ่ม"
            value={summary.groupableSubjects}
            icon={MenuBookIcon}
            color={ACCENT.cyan}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="นักศึกษาที่อยู่ในกลุ่ม"
            value={summary.studentsGrouped}
            icon={PeopleIcon}
            color={ACCENT.green}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="ขนาดกลุ่มเฉลี่ย"
            value={summary.avgSize}
            icon={BarChartIcon}
            color={ACCENT.amber}
            caption="คน / กลุ่ม"
          />
        </Grid>
      </Grid>

      <Card sx={(theme) => ({ ...softCard(theme), overflow: "hidden" })}>
        <CardContent
          sx={{
            p: { xs: 2, sm: 2.5 },
            "&:last-child": { pb: { xs: 2, sm: 2.5 } },
          }}
        >
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: "center", mb: 1.5 }}
          >
            <Avatar
              variant="rounded"
              sx={{
                width: 32,
                height: 32,
                borderRadius: 1.5,
                bgcolor: alpha(ACCENT.cyan, 0.12),
                color: ACCENT.cyan,
              }}
            >
              <MenuBookIcon fontSize="small" />
            </Avatar>
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                เลือกวิชา
              </Typography>
              <Typography variant="caption" color="text.secondary">
                เลือกวิชาเพื่อดูและจัดการทีม
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", gap: 1 }}>
            {GROUPABLE_SUBJECTS.map((s) => (
              <Chip
                key={s.id}
                label={`${s.code} — ${s.name}`}
                color={ACCENT.violet}
                variant={s.id === subjectId ? "solid" : "outlined"}
                selected={s.id === subjectId}
                onClick={() => setSubjectId(s.id)}
              />
            ))}
          </Stack>
        </CardContent>
      </Card>

      {subject && (
        <>
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}
          >
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {subject.code} — {subject.name}
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            <Button variant="solid" startIcon={AddIcon} onClick={openAdd}>
              เพิ่มกลุ่ม
            </Button>
          </Stack>

          {subjectGroups.length === 0 ? (
            <Alert severity="info" icon={<GroupsIcon fontSize="inherit" />}>
              วิชานี้ยังไม่มีสมาชิกกลุ่ม — กด “เพิ่มกลุ่ม”
              เพื่อเริ่มจัดนักศึกษาเป็นทีม
            </Alert>
          ) : (
            <Grid container spacing={2}>
              {subjectGroups.map((g) => (
                <Grid key={g.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                  <GroupCard
                    group={g}
                    onEdit={() => openEdit(g)}
                    onDelete={() => handleDelete(g)}
                  />
                </Grid>
              ))}
            </Grid>
          )}
        </>
      )}

      <GroupFormDialog
        key={formKey}
        open={dialogOpen}
        subject={subject}
        initial={
          editing
            ? {
                name: editing.name,
                memberships:
                  editing.memberDetails ??
                  editing.memberIds.map((studentId, index) => ({
                    studentId,
                    roleId: index === 0 ? "LEADER" : "MEMBER",
                    position: "",
                  })),
              }
            : undefined
        }
        onClose={() => setDialogOpen(false)}
        onSubmit={handleSubmit}
      />
    </Stack>
  );
}

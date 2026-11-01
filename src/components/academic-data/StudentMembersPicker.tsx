"use client";

import * as React from "react";
import {
  Avatar,
  Box,
  Checkbox,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import PeopleIcon from "@mui/icons-material/People";
import FilterBar from "@/components/common/FilterBar";
import Chip from "@/components/common/Chip";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import type { Student } from "@/data/academicData";

export type GroupMemberRole = "ADVISOR" | "LEADER" | "MEMBER";
export interface StudentGroupMembership {
  studentId: string;
  roleId: GroupMemberRole;
  position: string;
}

export const STUDENT_GROUP_ROLES: Record<
  GroupMemberRole,
  { label: string; color: string }
> = {
  ADVISOR: { label: "ที่ปรึกษากลุ่ม", color: ACCENT.amber },
  LEADER: { label: "หัวหน้ากลุ่ม", color: ACCENT.violet },
  MEMBER: { label: "สมาชิก", color: ACCENT.blue },
};

const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

export default function StudentMembersPicker({
  students,
  memberships,
  onChange,
  ineligibleIds,
  emptyText = "ยังไม่มีนักศึกษาให้เลือก",
}: {
  students: Student[];
  memberships: StudentGroupMembership[];
  onChange: (memberships: StudentGroupMembership[]) => void;
  /** สมาชิกเดิมที่ไม่อยู่ในสาขาของรายวิชาแล้ว — แสดงไว้ให้นำออก แต่เลือกกลับเข้าไม่ได้ */
  ineligibleIds?: ReadonlySet<string>;
  /** ข้อความเมื่อไม่มีนักศึกษาให้เลือกเลย */
  emptyText?: string;
}) {
  const [search, setSearch] = React.useState("");
  const selected = new Map(
    memberships.map((member) => [member.studentId, member]),
  );
  const rows = students.filter((student) => {
    const query = search.trim().toLowerCase();
    return (
      !query ||
      student.name.toLowerCase().includes(query) ||
      student.code.toLowerCase().includes(query)
    );
  });
  const toggle = (studentId: string) =>
    onChange(
      selected.has(studentId)
        ? memberships.filter((member) => member.studentId !== studentId)
        : [...memberships, { studentId, roleId: "MEMBER", position: "" }],
    );
  const update = (studentId: string, patch: Partial<StudentGroupMembership>) =>
    onChange(
      memberships.map((member) =>
        member.studentId === studentId ? { ...member, ...patch } : member,
      ),
    );

  return (
    <Box
      sx={(theme) => ({
        ...softCard(theme),
        p: { xs: 1.5, sm: 2 },
        minWidth: 0,
      })}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{
          alignItems: { sm: "center" },
          justifyContent: "space-between",
          mb: 2,
        }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Avatar
            variant="rounded"
            sx={{
              width: 32,
              height: 32,
              borderRadius: 2.25,
              bgcolor: alpha(ACCENT.violet, 0.12),
              color: ACCENT.violet,
            }}
          >
            <PeopleIcon fontSize="small" />
          </Avatar>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              เลือกนักศึกษา
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {memberships.length} คนในกลุ่มนี้
            </Typography>
          </Box>
        </Stack>
        <FilterBar
          disableCard
          search={{
            value: search,
            onChange: setSearch,
            placeholder: "ค้นหาชื่อหรือรหัส…",
            minWidth: 220,
          }}
          active={Boolean(search)}
          onReset={() => setSearch("")}
        />
      </Stack>
      <Stack spacing={1} sx={{ maxHeight: 360, overflowY: "auto", pr: 0.5 }}>
        {students.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: "center" }}>
            {emptyText}
          </Typography>
        )}
        {rows.map((student) => {
          const member = selected.get(student.id);
          const ineligible = ineligibleIds?.has(student.id) ?? false;
          const selectable = !member && !ineligible;
          return (
            <Box
              key={student.id}
              onClick={() => selectable && toggle(student.id)}
              sx={{
                display: "flex",
                alignItems: { xs: "flex-start", sm: "center" },
                gap: 1.25,
                p: 1.25,
                borderRadius: 1.25,
                border: "1px solid",
                cursor: selectable ? "pointer" : "default",
                opacity: ineligible && !member ? 0.55 : 1,
                borderColor: ineligible ? alpha(ACCENT.red, 0.45) : member ? alpha(ACCENT.violet, 0.45) : "divider",
                bgcolor: ineligible ? alpha(ACCENT.red, 0.04) : member ? alpha(ACCENT.violet, 0.045) : "transparent",
              }}
            >
              <Checkbox
                size="small"
                checked={Boolean(member)}
                disabled={ineligible && !member}
                onClick={(event) => event.stopPropagation()}
                onChange={() => toggle(student.id)}
                sx={{ p: 0.25, mt: { xs: 0.25, sm: 0 } }}
              />
              <Avatar
                sx={{
                  width: 34,
                  height: 34,
                  fontSize: 12,
                  flexShrink: 0,
                  bgcolor: alpha(ACCENT.blue, 0.14),
                  color: ACCENT.blue,
                }}
              >
                {initials(student.name)}
              </Avatar>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                  {student.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {student.code}
                </Typography>
                {ineligible && (
                  <Typography variant="caption" color="error.main" sx={{ display: "block" }}>
                    ไม่ได้อยู่ในสาขาของรายวิชาแล้ว — กรุณานำออกก่อนบันทึก
                  </Typography>
                )}
              </Box>
              {member ? (
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1}
                  sx={{ width: { xs: 150, sm: 310 }, flexShrink: 0 }}
                  onClick={(event) => event.stopPropagation()}
                >
                  <Select
                    size="small"
                    value={member.roleId}
                    onChange={(event) =>
                      update(student.id, {
                        roleId: event.target.value as GroupMemberRole,
                      })
                    }
                    sx={{ minWidth: 145 }}
                  >
                    {(
                      Object.keys(STUDENT_GROUP_ROLES) as GroupMemberRole[]
                    ).map((role) => (
                      <MenuItem key={role} value={role}>
                        {STUDENT_GROUP_ROLES[role].label}
                      </MenuItem>
                    ))}
                  </Select>
                  <TextField
                    size="small"
                    value={member.position}
                    onChange={(event) =>
                      update(student.id, { position: event.target.value })
                    }
                    placeholder="เช่น Developer"
                  />
                </Stack>
              ) : (
                <Chip
                  size="sm"
                  variant="plain"
                  color={ACCENT.gray}
                  label="ยังไม่เลือก"
                />
              )}
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}

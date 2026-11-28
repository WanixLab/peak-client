"use client";

import * as React from "react";
import {
  Avatar,
  Box,
  ButtonBase,
  Checkbox,
  IconButton,
  MenuItem,
  Select,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import PeopleIcon from "@mui/icons-material/People";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import FilterBar from "@/components/common/FilterBar";
import { useFormTestId } from "./formKit";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import { userTypeColor } from "@/theme/userTypeColors";
import { groupRoleIcon, groupRolesConfig } from "@/config";
import type { SvgIconComponent } from "@mui/icons-material";
import EmptyState from '@/components/common/EmptyState';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';

export type GroupMemberRole = "ADVISOR" | "LEADER" | "MEMBER";
export interface StudentGroupMembership {
  userId: string;
  roleId: GroupMemberRole;
  position: string;
}

/** ชื่อ/สีบทบาทมาจาก src/config/domain/groupRoles.config.json */
export const STUDENT_GROUP_ROLES: Record<
  GroupMemberRole,
  { label: string; color: string }
> = groupRolesConfig;

/** ผู้ใช้ที่เลือกเป็นสมาชิกกลุ่มได้ (ทุกประเภทผู้ใช้) */
export interface MemberCandidate {
  /** users.id */
  id: string;
  name: string;
  /** รหัสนิสิตหรือ username */
  code: string;
  /** ประเภทผู้ใช้ เช่น นักศึกษา / อาจารย์ */
  typeLabel?: string;
  /** user_types.code — ใช้เลือกสีประจำประเภท */
  typeCode?: string;
  /** user_types.kind — ตัวกรองแสดงเฉพาะ USER (ประเภทผู้ใช้หลัก) */
  typeKind?: string;
}

const ALL = "__all__";
const SELECTED = "__selected__";
const OTHER_TYPE = "ไม่ระบุประเภท";

const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

const typeKey = (person: MemberCandidate) => person.typeLabel ?? OTHER_TYPE;
const colorOf = (person?: MemberCandidate) =>
  userTypeColor(person?.typeCode ?? person?.typeLabel);

/** ปุ่มกรองแบบชิป — สีตามประเภทผู้ใช้ */
function FilterPill({
  label,
  count,
  color,
  icon: Icon,
  active,
  onClick,
  testId,
}: {
  label: string;
  count: number;
  color: string;
  icon?: SvgIconComponent;
  active: boolean;
  onClick: () => void;
  testId?: string;
}) {
  return (
    <ButtonBase
      onClick={onClick}
      data-testid={testId}
      aria-pressed={active}
      sx={{
        gap: 0.75,
        px: 1.25,
        py: 0.5,
        borderRadius: 999,
        fontSize: 13,
        fontWeight: 600,
        border: "1px solid",
        borderColor: active ? color : alpha(color, 0.3),
        bgcolor: active ? color : alpha(color, 0.06),
        color: active ? "#fff" : color,
        transition: "all .15s",
        "&:hover": { bgcolor: active ? color : alpha(color, 0.14) },
      }}
    >
      {Icon && <Icon sx={{ fontSize: 16 }} />}
      {label}
      <Box
        component="span"
        sx={{
          px: 0.75,
          borderRadius: 999,
          fontSize: 11,
          bgcolor: active ? alpha("#fff", 0.25) : alpha(color, 0.14),
        }}
      >
        {count}
      </Box>
    </ButtonBase>
  );
}

export default function StudentMembersPicker({
  students,
  memberships,
  onChange,
  emptyText = "ยังไม่มีผู้ใช้ให้เลือก",
}: {
  students: MemberCandidate[];
  memberships: StudentGroupMembership[];
  onChange: (memberships: StudentGroupMembership[]) => void;
  /** ข้อความเมื่อไม่มีผู้ใช้ให้เลือกเลย */
  emptyText?: string;
}) {
  // test-id prefix: `<form prefix>-members` (e.g. group-form-members), or `members` outside a form
  const tid = useFormTestId()("members") ?? "members";
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState<string>(ALL);
  const selected = new Map(memberships.map((member) => [member.userId, member]));
  const byId = new Map(students.map((person) => [person.id, person]));

  // ประเภทผู้ใช้ที่มีจริง + จำนวน (มากไปน้อย)
  const types = React.useMemo(() => {
    const map = new Map<string, { label: string; count: number; color: string }>();
    for (const person of students) {
      // แสดงเฉพาะประเภทผู้ใช้หลัก (user_types.kind = USER)
      if (person.typeKind !== "USER") continue;
      const key = typeKey(person);
      const entry = map.get(key) ?? { label: key, count: 0, color: colorOf(person) };
      entry.count += 1;
      map.set(key, entry);
    }
    return [...map.values()].sort((a, b) => b.count - a.count);
  }, [students]);

  const query = search.trim().toLowerCase();
  const rows = students
    .filter((person) =>
      filter === ALL
        ? true
        : filter === SELECTED
          ? selected.has(person.id)
          : typeKey(person) === filter,
    )
    .filter(
      (person) =>
        !query ||
        person.name.toLowerCase().includes(query) ||
        person.code.toLowerCase().includes(query),
    )
    // คนที่เลือกแล้วขึ้นก่อน
    .sort((a, b) => Number(selected.has(b.id)) - Number(selected.has(a.id)));

  const toggle = (userId: string) =>
    onChange(
      selected.has(userId)
        ? memberships.filter((member) => member.userId !== userId)
        : [...memberships, { userId, roleId: "MEMBER", position: "" }],
    );
  const update = (userId: string, patch: Partial<StudentGroupMembership>) =>
    onChange(
      memberships.map((member) =>
        member.userId === userId ? { ...member, ...patch } : member,
      ),
    );

  return (
    <Box sx={(theme) => ({ ...softCard(theme), p: { xs: 1.5, sm: 2 }, minWidth: 0 })}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{ alignItems: { sm: "center" }, justifyContent: "space-between", mb: 1.5 }}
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
              เลือกสมาชิก
            </Typography>
            <Typography variant="caption" color="text.secondary" data-testid={`${tid}-selected-count`}>
              เลือกแล้ว {memberships.length} คน จาก {students.length} คน
            </Typography>
          </Box>
        </Stack>
        <FilterBar
          disableCard
          testId={tid}
          search={{
            value: search,
            onChange: setSearch,
            placeholder: "ค้นหาชื่อหรือรหัส…",
            minWidth: 220,
          }}
          active={Boolean(search) || filter !== ALL}
          onReset={() => {
            setSearch("");
            setFilter(ALL);
          }}
        />
      </Stack>

      {/* สมาชิกที่เลือกแล้ว — กดกากบาทเพื่อนำออกได้ทันที */}
      {memberships.length > 0 && (
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: 0.75,
            p: 1.25,
            mb: 1.5,
            borderRadius: 1.5,
            bgcolor: alpha(ACCENT.violet, 0.04),
            border: "1px dashed",
            borderColor: alpha(ACCENT.violet, 0.3),
          }}
        >
          {memberships.map((member) => {
            const person = byId.get(member.userId);
            const color = colorOf(person);
            const role = STUDENT_GROUP_ROLES[member.roleId];
            const RoleIcon = groupRoleIcon(member.roleId);
            return (
              <Box
                key={member.userId}
                data-testid={`${tid}-selected-chip`}
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 0.75,
                  pl: 0.5,
                  pr: 0.25,
                  py: 0.25,
                  borderRadius: 999,
                  bgcolor: "background.paper",
                  border: "1px solid",
                  borderColor: alpha(color, 0.4),
                }}
              >
                <Avatar sx={{ width: 22, height: 22, fontSize: 10, bgcolor: alpha(color, 0.16), color }}>
                  {initials(person?.name ?? "?")}
                </Avatar>
                <Typography variant="caption" sx={{ fontWeight: 600 }}>
                  {person?.name ?? member.userId}
                </Typography>
                <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.25, fontSize: 11, fontWeight: 600, color: role.color }}>
                  <RoleIcon sx={{ fontSize: 13 }} />
                 {role.label}
                </Box>
                <Tooltip title="นำออก">
                  <IconButton size="small" aria-label={`นำ ${person?.name ?? member.userId} ออก`} data-testid={`${tid}-selected-remove-button`} onClick={() => toggle(member.userId)} sx={{ p: 0.25 }}>
                    <CloseRoundedIcon sx={{ fontSize: 14 }} />
                  </IconButton>
                </Tooltip>
              </Box>
            );
          })}
        </Box>
      )}

      {/* กรองตามประเภทผู้ใช้ */}
      {students.length > 0 && (
        <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.75, mb: 1.5 }}>
          <FilterPill
            label="ทั้งหมด"
            count={students.length}
            color={ACCENT.gray}
            active={filter === ALL}
            testId={`${tid}-filter-all-button`}
            onClick={() => setFilter(ALL)}
          />
          {types.map((type) => (
            <FilterPill
              key={type.label}
              label={type.label}
              count={type.count}
              color={type.color}
              active={filter === type.label}
              testId={`${tid}-filter-type-button`}
              onClick={() => setFilter(type.label)}
            />
          ))}
          <FilterPill
            label="เลือกแล้ว"
            count={memberships.length}
            color={ACCENT.green}
            active={filter === SELECTED}
            testId={`${tid}-filter-selected-button`}
            onClick={() => setFilter(SELECTED)}
          />
        </Stack>
      )}

      <Stack spacing={0.75} sx={{ maxHeight: 420, overflowY: "auto", pr: 0.5 }}>
        {(students.length === 0 || rows.length === 0) && (
          <EmptyState
            size="sm"
            icon={students.length === 0 ? PeopleOutlinedIcon : SearchOffRoundedIcon}
            title={students.length === 0 ? emptyText : "ไม่พบผู้ใช้ที่ตรงกับเงื่อนไข"}
          />
        )}
        {rows.map((person) => {
          const member = selected.get(person.id);
          const color = colorOf(person);
          return (
            <Box
              key={person.id}
              // หาแถวด้วยชื่อหรือรหัส: getByTestId('…-option-row').filter({ hasText })
              data-testid={`${tid}-option-row`}
              onClick={() => !member && toggle(person.id)}
              sx={{
                display: "flex",
                alignItems: { xs: "flex-start", sm: "center" },
                gap: 1.25,
                p: 1,
                pl: 1.25,
                borderRadius: 1.25,
                border: "1px solid",
                borderColor: member ? alpha(color, 0.5) : "divider",
                cursor: member ? "default" : "pointer",
                bgcolor: member ? alpha(color, 0.06) : "transparent",
                transition: "background-color .15s",
                "&:hover": { bgcolor: alpha(color, member ? 0.08 : 0.04) },
              }}
            >
              <Checkbox
                size="small"
                checked={Boolean(member)}
                onClick={(event) => event.stopPropagation()}
                onChange={() => toggle(person.id)}
                slotProps={{ input: { 'data-testid': `${tid}-option-checkbox` } as React.InputHTMLAttributes<HTMLInputElement> }}
                sx={{ p: 0.25, mt: { xs: 0.25, sm: 0 }, color, "&.Mui-checked": { color } }}
              />
              <Avatar
                sx={{ width: 34, height: 34, fontSize: 12, flexShrink: 0, bgcolor: alpha(color, 0.14), color }}
              >
                {initials(person.name)}
              </Avatar>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                  {person.name}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block" }}>
                  {person.code}
                </Typography>
              </Box>
              {member && (
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1}
                  sx={{ width: { xs: 150, sm: 310 }, flexShrink: 0 }}
                  onClick={(event) => event.stopPropagation()}
                >
                  <Select
                    size="small"
                    value={member.roleId}
                    SelectDisplayProps={{ 'data-testid': `${tid}-option-role-select` } as React.HTMLAttributes<HTMLDivElement>}
                    onChange={(event) =>
                      update(person.id, { roleId: event.target.value as GroupMemberRole })
                    }
                    sx={{ minWidth: 145, fontWeight: 600, color: STUDENT_GROUP_ROLES[member.roleId].color }}
                  >
                    {(Object.keys(STUDENT_GROUP_ROLES) as GroupMemberRole[]).map((role) => {
                      const RoleIcon = groupRoleIcon(role);
                      return (
                        <MenuItem key={role} value={role} sx={{ gap: 1, color: STUDENT_GROUP_ROLES[role].color }}>
                          <RoleIcon sx={{ fontSize: 18 }} />
                          {STUDENT_GROUP_ROLES[role].label}
                        </MenuItem>
                      );
                    })}
                  </Select>
                  <TextField
                    size="small"
                    value={member.position}
                    onChange={(event) => update(person.id, { position: event.target.value })}
                    slotProps={{ htmlInput: { 'data-testid': `${tid}-option-position-input` } }}
                    placeholder="ตำแหน่ง เช่น Developer"
                  />
                </Stack>
              )}
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}

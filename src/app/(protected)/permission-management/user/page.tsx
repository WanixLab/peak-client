"use client";

import { ToastMessage } from '@/components/common/AppToast';
import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Avatar,
  Box,
  Card,
  IconButton,
  Stack,
  Switch,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import {
  type GridColDef,
  type GridPaginationModel,
  type GridRenderCellParams,
  type GridSortModel,
} from "@mui/x-data-grid";
import DatePickerField from "@/components/common/DatePickerField";
import AddIcon from "@mui/icons-material/Add";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PauseCircleOutlineRoundedIcon from "@mui/icons-material/PauseCircleOutlineRounded";
import ManageAccountsOutlinedIcon from "@mui/icons-material/ManageAccountsOutlined";
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import EditIcon from "@mui/icons-material/EditOutlined";
import LockIcon from "@mui/icons-material/LockOutlined";
import LockOpenIcon from "@mui/icons-material/LockOpenOutlined";
import PasswordIcon from "@mui/icons-material/PasswordOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import PageHeader from "@/components/common/PageHeader";
import PageSkeleton from "@/components/common/PageSkeleton";
import FilterBar from "@/components/common/FilterBar";
import Button from "@/components/common/Button";
import Chip from "@/components/common/Chip";
import DataTable, { orderColumn } from "@/components/common/DataTable";
import { alert } from "@/components/alert/AlertProvider";
import { usePagePermission } from "@/components/layout/PagePermission";
import {
  allowedUserStatuses,
  allowedUserTypes,
} from "@/components/user/UserForm";
import * as groupPermissionService from "@/services/groupPermissionService";
import * as statusService from "@/services/statusService";
import * as userService from "@/services/userService";
import type {
  GroupPermissionListItemDto,
  RefDto,
  StatusDto,
  SystemUserDto,
} from "@/models";
import { ACCENT } from "@/theme/accents";
import { userTypeColor } from "@/theme/userTypeColors";
import { softCard } from "@/theme/surfaces";
import { errorMessage } from "@/utils/errorMessage";
import ImportReviewDialog from "@/components/common/ImportReviewDialog";
import { activeColor } from "@/config";
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function isLocked(user: SystemUserDto): boolean {
  if (!user.locked_until) return false;
  const databaseLocal = user.locked_until.match(
    /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2}(?:\.\d+)?)/,
  );
  const lockedUntil = databaseLocal
    ? new Date(`${databaseLocal[1]}T${databaseLocal[2]}+07:00`)
    : new Date(user.locked_until);
  return (
    !Number.isNaN(lockedUntil.getTime()) && lockedUntil.getTime() > Date.now()
  );
}

function formatSuspensionDateTime(value: Date): string {
  return new Intl.DateTimeFormat("th-TH-u-ca-gregory", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(value);
}

function SuspensionUntilPicker({
  userName,
  onChange,
}: {
  userName: string;
  onChange: (value: Date | null) => void;
}) {
  const [value, setValue] = React.useState<Date | null>(null);
  const [minimumDateTime] = React.useState(() => new Date(Date.now() + 60_000));

  return (
    <Stack spacing={1.25} sx={{ width: "100%", mt: 0.5, textAlign: "left" }}>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ textAlign: "center" }}
      >
        “{userName}” จะไม่สามารถเข้าสู่ระบบได้ในช่วงเวลาที่กำหนด
      </Typography>
      <Box>
        <Typography variant="body2" sx={{ mb: 0.75 }}>
          ระงับถึงวันและเวลา
        </Typography>
        <DatePickerField
          withTime
          inline
          size="small"
          value={value}
          minDate={minimumDateTime}
          testId="users-suspend-until"
          onChange={(nextValue) => {
            setValue(nextValue);
            onChange(nextValue);
          }}
        />
      </Box>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ textAlign: "center" }}
      >
        ไม่กรอกวันเวลา = ระงับไปจนกว่าผู้ดูแลระบบจะปลดระงับ
      </Typography>
    </Stack>
  );
}

async function downloadTemplate(
  groups: GroupPermissionListItemDto[],
): Promise<void> {
  if (!groups.length)
    throw new Error("ยังโหลดกลุ่มสิทธิ์จากระบบไม่สำเร็จ กรุณาลองใหม่");
  const response = await fetch("/templates/user-import-template.xlsx");
  if (!response.ok) throw new Error("ดาวน์โหลดเทมเพลตไม่สำเร็จ");
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(await response.arrayBuffer());
  const parser = new DOMParser();
  const workbookFile = zip.file("xl/workbook.xml");
  const relationshipsFile = zip.file("xl/_rels/workbook.xml.rels");
  if (!workbookFile || !relationshipsFile)
    throw new Error("รูปแบบเทมเพลตไม่ถูกต้อง");
  const workbook = parser.parseFromString(
    await workbookFile.async("text"),
    "application/xml",
  );
  const relationId = Array.from(workbook.getElementsByTagNameNS("*", "sheet"))
    .find((sheet) => sheet.getAttribute("name") === "กรอกข้อมูล")
    ?.getAttribute("r:id");
  const relationships = parser.parseFromString(
    await relationshipsFile.async("text"),
    "application/xml",
  );
  const target = Array.from(
    relationships.getElementsByTagNameNS("*", "Relationship"),
  )
    .find((item) => item.getAttribute("Id") === relationId)
    ?.getAttribute("Target");
  const path = target?.startsWith("/")
    ? target.slice(1)
    : target
      ? `xl/${target.replace(/^\.\//, "")}`
      : "";
  const sheetFile = path ? zip.file(path) : null;
  if (!sheetFile) throw new Error("ไม่พบชีตกรอกข้อมูลในเทมเพลต");
  const namespace = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const sheet = parser.parseFromString(
    await sheetFile.async("text"),
    "application/xml",
  );
  const sheetData = sheet.getElementsByTagNameNS(namespace, "sheetData")[0];
  const cols = sheet.getElementsByTagNameNS(namespace, "cols")[0];
  if (!sheetData || !cols) throw new Error("โครงสร้างชีตกรอกข้อมูลไม่ถูกต้อง");
  const groupColumn = document.createElementNS(namespace, "col");
  groupColumn.setAttribute("min", "7");
  groupColumn.setAttribute("max", "7");
  groupColumn.setAttribute("hidden", "1");
  groupColumn.setAttribute("width", "0");
  groupColumn.setAttribute("customWidth", "1");
  cols.appendChild(groupColumn);
  Array.from(cols.children)
    .sort(
      (left, right) =>
        Number(left.getAttribute("min")) - Number(right.getAttribute("min")),
    )
    .forEach((column) => cols.appendChild(column));
  groups.forEach((group, index) => {
    const rowNumber = index + 1;
    let row = Array.from(sheetData.children).find(
      (item) => item.getAttribute("r") === String(rowNumber),
    );
    if (!row) {
      row = document.createElementNS(namespace, "row");
      row.setAttribute("r", String(rowNumber));
      sheetData.appendChild(row);
    }
    const cell = document.createElementNS(namespace, "c");
    cell.setAttribute("r", `G${rowNumber}`);
    cell.setAttribute("t", "inlineStr");
    const inline = document.createElementNS(namespace, "is");
    const text = document.createElementNS(namespace, "t");
    text.textContent = group.name;
    inline.appendChild(text);
    cell.appendChild(inline);
    row.appendChild(cell);
  });
  const dimension = sheet.getElementsByTagNameNS(namespace, "dimension")[0];
  if (dimension) dimension.setAttribute("ref", "A1:G205");
  const validations = sheet.getElementsByTagNameNS(
    namespace,
    "dataValidations",
  )[0];
  if (!validations) throw new Error("ไม่พบรายการตรวจสอบข้อมูลในเทมเพลต");
  const validation = document.createElementNS(namespace, "dataValidation");
  validation.setAttribute("type", "list");
  validation.setAttribute("allowBlank", "0");
  validation.setAttribute("showErrorMessage", "1");
  validation.setAttribute("errorTitle", "เลือกกลุ่มสิทธิ์");
  validation.setAttribute("error", "กรุณาเลือกกลุ่มสิทธิ์จากรายการในระบบ");
  validation.setAttribute("sqref", "E6:E205");
  const formula = document.createElementNS(namespace, "formula1");
  formula.textContent = `$G$1:$G$${groups.length}`;
  validation.appendChild(formula);
  validations.appendChild(validation);
  validations.setAttribute("count", String(validations.children.length));
  const serialized = new XMLSerializer().serializeToString(sheet);
  zip.file(path, serialized);
  const blob = await zip.generateAsync({
    type: "blob",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement("a");
  anchor.href = url;
  anchor.download = "user-import-template.xlsx";
  anchor.click();
  URL.revokeObjectURL(url);
}

function generateTemporaryPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return `P${Array.from(bytes, (value) => alphabet[value % alphabet.length]).join("")}a1!`;
}

interface ImportResultRow {
  name: string;
  email: string;
  username: string;
  groups: string;
  password: string;
  status: "สำเร็จ" | "ไม่สำเร็จ";
  detail: string;
}

interface UserImportReviewRow extends ImportResultRow {
  rowNumber: number;
  typeId?: string;
  groupIds?: string[];
}

async function downloadImportResult(rows: ImportResultRow[]): Promise<void> {
  const response = await fetch("/templates/user-import-result-template.xlsx");
  if (!response.ok) throw new Error("โหลดแม่แบบผลการนำเข้าไม่สำเร็จ");
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(await response.arrayBuffer());
  const parser = new DOMParser();
  const workbookFile = zip.file("xl/workbook.xml");
  const relationshipsFile = zip.file("xl/_rels/workbook.xml.rels");
  if (!workbookFile || !relationshipsFile)
    throw new Error("รูปแบบแม่แบบผลการนำเข้าไม่ถูกต้อง");

  const workbookDocument = parser.parseFromString(
    await workbookFile.async("text"),
    "application/xml",
  );
  const resultSheet = Array.from(
    workbookDocument.getElementsByTagNameNS("*", "sheet"),
  ).find((sheet) => sheet.getAttribute("name") === "ผลการนำเข้า");
  const relationshipId =
    resultSheet?.getAttribute("r:id") ??
    resultSheet?.getAttributeNS(
      "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
      "id",
    );
  const relationshipsDocument = parser.parseFromString(
    await relationshipsFile.async("text"),
    "application/xml",
  );
  const relationship = Array.from(
    relationshipsDocument.getElementsByTagNameNS("*", "Relationship"),
  ).find((item) => item.getAttribute("Id") === relationshipId);
  const target = relationship?.getAttribute("Target")?.replaceAll("\\", "/");
  const worksheetPath = target?.startsWith("/")
    ? target.slice(1)
    : target
      ? `xl/${target.replace(/^\.\//, "")}`
      : null;
  const worksheetFile = worksheetPath ? zip.file(worksheetPath) : null;
  if (!worksheetFile || !worksheetPath)
    throw new Error("ไม่พบ sheet “ผลการนำเข้า” ในแม่แบบ");

  const xml = await worksheetFile.async("text");
  const document = parser.parseFromString(xml, "application/xml");
  if (document.querySelector("parsererror"))
    throw new Error("อ่านแม่แบบผลการนำเข้าไม่สำเร็จ");
  const namespace = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const sheetData = document.getElementsByTagNameNS(namespace, "sheetData")[0];
  if (!sheetData) throw new Error("ไม่พบตารางผลการนำเข้าในแม่แบบ");

  const findRow = (rowNumber: number): Element | undefined =>
    Array.from(sheetData.children).find(
      (element) =>
        element.localName === "row" &&
        element.getAttribute("r") === String(rowNumber),
    );
  const findCell = (reference: string): Element | undefined => {
    const rowNumber = Number(reference.match(/\d+$/)?.[0]);
    return Array.from(findRow(rowNumber)?.children ?? []).find(
      (element) =>
        element.localName === "c" && element.getAttribute("r") === reference,
    );
  };
  const setCellValue = (reference: string, value: string | number): void => {
    const rowNumber = Number(reference.match(/\d+$/)?.[0]);
    let row = findRow(rowNumber);
    if (!row) {
      row = document.createElementNS(namespace, "row");
      row.setAttribute("r", String(rowNumber));
      sheetData.appendChild(row);
    }
    let cell = findCell(reference);
    if (!cell) {
      cell = document.createElementNS(namespace, "c");
      cell.setAttribute("r", reference);
      row.appendChild(cell);
    }
    cell.replaceChildren();
    if (typeof value === "number") {
      cell.removeAttribute("t");
      const cellValue = document.createElementNS(namespace, "v");
      cellValue.textContent = String(value);
      cell.appendChild(cellValue);
      return;
    }
    if (!value) {
      cell.removeAttribute("t");
      return;
    }
    cell.setAttribute("t", "inlineStr");
    const inlineString = document.createElementNS(namespace, "is");
    const text = document.createElementNS(namespace, "t");
    text.setAttributeNS(
      "http://www.w3.org/XML/1998/namespace",
      "xml:space",
      "preserve",
    );
    text.textContent = value;
    inlineString.appendChild(text);
    cell.appendChild(inlineString);
  };
  const setFormulaResult = (reference: string, value: number): void => {
    const cell = findCell(reference);
    if (!cell) return;
    Array.from(cell.children)
      .filter((child) => child.localName === "v")
      .forEach((child) => child.remove());
    const result = document.createElementNS(namespace, "v");
    result.textContent = String(value);
    cell.appendChild(result);
  };

  rows.forEach((row, index) => {
    const rowNumber = index + 9;
    const values: Array<string | number> = [
      index + 1,
      row.name,
      row.email,
      row.username,
      row.groups,
      row.password,
      row.status,
      row.detail,
    ];
    "ABCDEFGH".split("").forEach((column, columnIndex) => {
      setCellValue(`${column}${rowNumber}`, values[columnIndex]);
    });
  });
  setFormulaResult("A5", rows.length);
  setFormulaResult("D5", rows.filter((row) => row.status === "สำเร็จ").length);
  setFormulaResult(
    "G5",
    rows.filter((row) => row.status === "ไม่สำเร็จ").length,
  );

  zip.file(worksheetPath, new XMLSerializer().serializeToString(document));
  const blob = await zip.generateAsync({
    type: "blob",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement("a");
  anchor.href = url;
  anchor.download = "user-import-result.xlsx";
  anchor.click();
  URL.revokeObjectURL(url);
}

function formatDatabaseDate(value: string | null): string {
  if (!value) return "ยังไม่เคยเข้าสู่ระบบ";
  const match = value.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})/);
  return match ? `${match[1]} ${match[2]}` : value;
}

/** จัดการแถวนี้ได้ตามลำดับอำนาจ SYSTEM_MANAGER > ADMIN > อื่นๆ (server ตอบ can_manage) */
const rowManageable = (user: SystemUserDto) => user.can_manage !== false;

export default function UserPage() {
  const router = useRouter();
  const { canManage, isViewOnly, canAssignUserType } = usePagePermission();
  const importReviewRowsRef = React.useRef<UserImportReviewRow[]>([]);
  const [users, setUsers] = React.useState<SystemUserDto[]>([]);
  const [statuses, setStatuses] = React.useState<StatusDto[]>([]);
  const [userTypes, setUserTypes] = React.useState<RefDto[]>([]);
  const [groups, setGroups] = React.useState<GroupPermissionListItemDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [importing, setImporting] = React.useState(false);
  const [importDialogOpen, setImportDialogOpen] = React.useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = React.useState(false);
  const [busyIds, setBusyIds] = React.useState<Set<string>>(() => new Set());
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [userType, setUserType] = React.useState("all");
  const [status, setStatus] = React.useState("all");

  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [pagination, setPagination] = React.useState<GridPaginationModel>({
    page: 0,
    pageSize: 10,
  });
  // เรียงที่ server ตามหัวคอลัมน์ที่กด
  const [sortModel, setSortModel] = React.useState<GridSortModel>([]);
  const [totalCount, setTotalCount] = React.useState(0);
  const [reloadKey, setReloadKey] = React.useState(0);
  // The full-page overlay covers the first load only; later pages use the grid's own spinner.
  const [loadedOnce, setLoadedOnce] = React.useState(false);

  const resetPage = React.useCallback(() => {
    setPagination((current) =>
      current.page === 0 ? current : { ...current, page: 0 },
    );
  }, []);

  /** Re-fetch the current page (after an import, a delete, or a retry). */
  const loadUsers = React.useCallback(() => setReloadKey((key) => key + 1), []);

  React.useEffect(() => {
    // A new search starts again from the first page.
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPagination((current) =>
        current.page === 0 ? current : { ...current, page: 0 },
      );
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [search]);

  // Lookups for the filters and the import template — loaded once.
  React.useEffect(() => {
    let current = true;
    void Promise.all([
      statusService.list(),
      userService.types(),
      groupPermissionService.list({ page_size: 200 }),
    ])
      .then(([statusRows, typeRows, groupRows]) => {
        if (!current) return;
        setStatuses(allowedUserStatuses(statusRows));
        setUserTypes(allowedUserTypes(typeRows, canAssignUserType));
        setGroups(groupRows.items);
      })
      .catch((error: unknown) => {
        if (current) setLoadError(errorMessage(error));
      });
    return () => {
      current = false;
    };
  }, [canAssignUserType]);

  // The current page of users, filtered on the server.
  React.useEffect(() => {
    let current = true;
    void Promise.resolve()
      .then(() => {
        if (!current) return null;
        setLoading(true);
        setLoadError(null);
        return userService.list({
          page: pagination.page,
          page_size: pagination.pageSize,
          sort_field: sortModel[0]?.field,
          sort_dir: sortModel[0]?.sort ?? undefined,
          keyword: debouncedSearch || undefined,
          user_type_id: userType === "all" ? undefined : userType,
          status_code: status === "all" ? undefined : status,
        });
      })
      .then((result) => {
        if (!current || !result) return;
        setUsers(result.items);
        setTotalCount(result.total_count);
      })
      .catch((error: unknown) => {
        if (current) setLoadError(errorMessage(error));
      })
      .finally(() => {
        if (!current) return;
        setLoading(false);
        setLoadedOnce(true);
      });
    return () => {
      current = false;
    };
  }, [debouncedSearch, pagination, reloadKey, sortModel, status, userType]);

  const setBusy = React.useCallback((id: string, busy: boolean) => {
    setBusyIds((current) => {
      const next = new Set(current);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const handleDownloadTemplate = React.useCallback(async () => {
    setDownloadingTemplate(true);
    try {
      await downloadTemplate(groups);
    } catch (error) {
      await alert.error("ดาวน์โหลดเทมเพลตไม่สำเร็จ", errorMessage(error));
    } finally {
      setDownloadingTemplate(false);
    }
  }, [groups]);

  const replaceUser = React.useCallback((updated: SystemUserDto) => {
    setUsers((current) =>
      current.map((item) => (item.id === updated.id ? updated : item)),
    );
  }, []);

  const removeUser = React.useCallback(
    async (user: SystemUserDto) => {
      const confirmed = await alert.confirm(
        "ลบผู้ใช้งาน",
        `ต้องการลบ “${user.name}” ใช่หรือไม่? ผู้ใช้งานจะไม่สามารถเข้าสู่ระบบได้`,
        { confirmText: "ลบ", cancelText: "ยกเลิก", danger: true },
      );
      if (!confirmed) return;
      setBusy(user.id, true);
      try {
        await pageLoading.run(() => userService.remove(user.id), PAGE_LOADING.remove);
        loadUsers();
        await alert.success("ลบแล้ว", `ลบผู้ใช้งาน “${user.name}” เรียบร้อย`);
      } catch (error) {
        await alert.error("ลบไม่สำเร็จ", errorMessage(error));
      } finally {
        setBusy(user.id, false);
      }
    },
    [loadUsers, setBusy],
  );

  const toggleStatus = React.useCallback(
    async (user: SystemUserDto, active: boolean) => {
      const code = active ? "ACTIVE" : "INACTIVE";
      setBusy(user.id, true);
      try {
        replaceUser(await pageLoading.run(() => userService.update(user.id, { status_code: code }), PAGE_LOADING.status));
      } catch (error) {
        await alert.error("เปลี่ยนสถานะไม่สำเร็จ", errorMessage(error));
      } finally {
        setBusy(user.id, false);
      }
    },
    [replaceUser, setBusy],
  );

  const toggleLock = React.useCallback(
    async (user: SystemUserDto) => {
      const locked = isLocked(user);
      const suspensionSelection: { current: Date | null } = { current: null };
      const confirmed = await alert.confirm(
        locked ? "ปลดล็อกบัญชี?" : "ระงับบัญชี?",
        locked ? (
          `อนุญาตให้ “${user.name}” เข้าสู่ระบบอีกครั้ง`
        ) : (
          <SuspensionUntilPicker
            userName={user.name}
            onChange={(value) => {
              suspensionSelection.current = value;
            }}
          />
        ),
        {
          confirmText: locked ? "ปลดล็อก" : "ระงับบัญชี",
          cancelText: "ยกเลิก",
          danger: !locked,
        },
      );
      if (!confirmed) return;
      const suspendUntil = suspensionSelection.current;
      if (
        !locked &&
        suspendUntil &&
        (Number.isNaN(suspendUntil.getTime()) ||
          suspendUntil.getTime() <= Date.now())
      ) {
        await alert.error(
          "วันเวลาสิ้นสุดไม่ถูกต้อง",
          "กรุณาเลือกวันและเวลาในอนาคต",
        );
        return;
      }
      setBusy(user.id, true);
      try {
        const result = locked
          ? await pageLoading.run(() => userService.unlock(user.id), PAGE_LOADING.status)
          : await pageLoading.run(() => userService.lock(user.id, suspendUntil?.toISOString()), PAGE_LOADING.status);
        setUsers((current) =>
          current.map((item) =>
            item.id === user.id
              ? { ...item, locked_until: result.lockedUntil }
              : item,
          ),
        );
        await alert.success(
          locked ? "ปลดล็อกแล้ว" : "ระงับบัญชีแล้ว",
          locked
            ? `บัญชี “${user.name}” สามารถเข้าสู่ระบบได้แล้ว`
            : suspendUntil
              ? `ระงับบัญชี “${user.name}” ถึงวันที่ ${formatSuspensionDateTime(suspendUntil)}`
              : `ระงับบัญชี “${user.name}” แบบไม่มีกำหนด`,
        );
      } catch (error) {
        await alert.error("อัปเดตการล็อกไม่สำเร็จ", errorMessage(error));
      } finally {
        setBusy(user.id, false);
      }
    },
    [setBusy],
  );

  const resetPassword = React.useCallback(
    async (user: SystemUserDto) => {
      const confirmed = await alert.confirm(
        "รีเซ็ตรหัสผ่าน?",
        `ระบบจะสร้างรหัสผ่านชั่วคราวใหม่ให้ “${user.name}” และออกจากระบบทุกอุปกรณ์`,
        { confirmText: "รีเซ็ต", cancelText: "ยกเลิก", danger: true },
      );
      if (!confirmed) return;
      setBusy(user.id, true);
      try {
        const result = await pageLoading.run(() => userService.resetPassword(user.id), PAGE_LOADING.save);
        setUsers((current) =>
          current.map((item) =>
            item.id === user.id
              ? { ...item, must_change_password: true }
              : item,
          ),
        );
        await alert.success(
          "รีเซ็ตรหัสผ่านแล้ว",
          <Stack spacing={0.75} sx={{ alignItems: "center" }}>
            <span>รหัสผ่านชั่วคราว (กรุณาคัดลอกและส่งให้ผู้ใช้งาน)</span>
            <Box
              component="code"
              data-testid="users-temporary-password"
              sx={{
                px: 1.5,
                py: 0.75,
                borderRadius: 1,
                bgcolor: "action.hover",
                fontSize: 16,
              }}
            >
              {result.temporary_password}
            </Box>
          </Stack>,
        );
      } catch (error) {
        await alert.error("รีเซ็ตรหัสผ่านไม่สำเร็จ", errorMessage(error));
      } finally {
        setBusy(user.id, false);
      }
    },
    [setBusy],
  );

  const parseUserImport = React.useCallback(
    async (file: File): Promise<UserImportReviewRow[]> => {
      const { default: readXlsxFile, readSheetNames } =
        await import("read-excel-file");
      const sheetNames = await readSheetNames(file);
      if (!sheetNames.includes("กรอกข้อมูล"))
        throw new Error("ไม่พบ sheet “กรอกข้อมูล” กรุณาใช้ไฟล์เทมเพลตจากระบบ");
      const workbookRows = await readXlsxFile(file, { sheet: "กรอกข้อมูล" });
      const expectedHeaders = [
        "ชื่อ-นามสกุล *",
        "อีเมล *",
        "ชื่อผู้ใช้ *",
        "บทบาท *",
        "กลุ่มสิทธิ์ *",
      ];
      const actualHeaders = expectedHeaders.map((_header, index) =>
        String(workbookRows[3]?.[index] ?? "").trim(),
      );
      if (
        actualHeaders.some((header, index) => header !== expectedHeaders[index])
      ) {
        throw new Error(
          "ชื่อหัวคอลัมน์ไม่ตรงกับเทมเพลต กรุณาดาวน์โหลดไฟล์ใหม่แล้วกรอกอีกครั้ง",
        );
      }

      const typeByCode = new Map(
        userTypes.map((item) => [item.code?.toUpperCase(), item.id]),
      );
      const groupByName = new Map(
        groups.map((group) => [
          group.name.trim().toLocaleLowerCase("th"),
          group,
        ]),
      );
      const parsed: UserImportReviewRow[] = [];
      for (let rowIndex = 5; rowIndex < workbookRows.length; rowIndex += 1) {
        const rowNumber = rowIndex + 1;
        const [name, email, username, role, groupNamesText] = [
          0, 1, 2, 3, 4,
        ].map((column) =>
          String(workbookRows[rowIndex]?.[column] ?? "").trim(),
        );
        if (![name, email, username, role, groupNamesText].some(Boolean))
          continue;
        const resultBase = {
          rowNumber,
          name,
          email,
          username,
          groups: groupNamesText,
          password: "",
        };
        try {
          if (!name || !email || !username || !role || !groupNamesText)
            throw new Error("กรอกข้อมูลที่มีเครื่องหมาย * ไม่ครบ");
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
            throw new Error("รูปแบบอีเมลไม่ถูกต้อง");
          const typeId = typeByCode.get(role.toUpperCase());
          if (!typeId) throw new Error(`บทบาท “${role}” ไม่ถูกต้อง`);
          const groupNames = groupNamesText
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean);
          const selectedGroups = groupNames.map((groupName) => {
            const group = groupByName.get(groupName.toLocaleLowerCase("th"));
            if (!group) throw new Error(`ไม่พบกลุ่มสิทธิ์ “${groupName}”`);
            return group;
          });
          parsed.push({
            ...resultBase,
            status: "สำเร็จ",
            detail: "ข้อมูลพร้อมเพิ่มเข้าระบบ",
            typeId,
            groupIds: selectedGroups.map((group) => group.id),
          });
        } catch (error) {
          parsed.push({
            ...resultBase,
            status: "ไม่สำเร็จ",
            detail: errorMessage(error),
          });
        }
      }
      if (!parsed.length)
        throw new Error(
          "ไม่พบข้อมูล กรุณากรอกข้อมูลจริงตั้งแต่แถวที่ 6 เป็นต้นไป",
        );
      importReviewRowsRef.current = parsed;
      return parsed;
    },
    [groups, userTypes],
  );

  const canSelectUserImport = React.useCallback(
    (row: UserImportReviewRow) => Boolean(row.typeId && row.groupIds),
    [],
  );
  const confirmUserImport = React.useCallback(
    async (selectedRows: UserImportReviewRow[]) => {
      setImporting(true);
      const selectedRowNumbers = new Set(
        selectedRows.map((row) => row.rowNumber),
      );
      const results: ImportResultRow[] = [];
      const failures: string[] = [];
      const stopImportLoading = pageLoading.start(PAGE_LOADING.import);
      try {
        for (const candidate of importReviewRowsRef.current) {
          if (!canSelectUserImport(candidate)) {
            results.push(candidate);
            failures.push(`แถว ${candidate.rowNumber}: ${candidate.detail}`);
            continue;
          }
          if (!selectedRowNumbers.has(candidate.rowNumber)) {
            results.push({
              ...candidate,
              password: "",
              status: "ไม่สำเร็จ",
              detail: "ผู้ใช้เลือกไม่เพิ่มรายการนี้",
            });
            continue;
          }
          let createdUser: SystemUserDto | null = null;
          const temporaryPassword = generateTemporaryPassword();
          try {
            createdUser = await userService.create({
              name: candidate.name,
              email: candidate.email,
              username: candidate.username,
              password: temporaryPassword,
              user_type_id: candidate.typeId!,
              status_code: "ACTIVE",
              must_change_password: true,
            });
            for (const groupId of candidate.groupIds ?? [])
              await groupPermissionService.addUsers(groupId, [createdUser.id]);
            results.push({
              ...candidate,
              password: temporaryPassword,
              status: "สำเร็จ",
              detail: "สร้างบัญชีและเพิ่มเข้ากลุ่มสิทธิ์แล้ว",
            });
          } catch (error) {
            if (createdUser)
              await userService.remove(createdUser.id).catch(() => undefined);
            const detail = errorMessage(error);
            failures.push(`แถว ${candidate.rowNumber}: ${detail}`);
            results.push({
              ...candidate,
              password: "",
              status: "ไม่สำเร็จ",
              detail,
            });
          }
        }
        stopImportLoading();
        loadUsers();
        const importedCount = results.filter(
          (row) => row.status === "สำเร็จ",
        ).length;
        try {
          await downloadImportResult(results);
        } catch (error) {
          await alert.warning(
            "เพิ่มข้อมูลแล้ว แต่ดาวน์โหลดผลลัพธ์ไม่สำเร็จ",
            `${errorMessage(error)} (สำเร็จ ${importedCount}, ไม่สำเร็จ ${results.length - importedCount})`,
          );
          return;
        }
        if (
          failures.length ||
          results.some((row) => row.detail.includes("เลือกไม่เพิ่ม"))
        ) {
          await alert.warning(
            `เพิ่มผู้ใช้สำเร็จ ${importedCount} รายการ`,
            `${failures.slice(0, 5).join("\n") || "มีบางรายการที่ยกเลิก"}\nดาวน์โหลดไฟล์ผลการนำเข้าแล้ว`,
          );
        } else {
          await alert.success(
            "เพิ่มผู้ใช้สำเร็จ",
            `เพิ่มผู้ใช้งาน ${importedCount} รายการ และดาวน์โหลดไฟล์ผลการนำเข้าแล้ว`,
          );
        }
        importReviewRowsRef.current = [];
      } finally {
        stopImportLoading();
        setImporting(false);
      }
    },
    [canSelectUserImport, loadUsers],
  );

  const typeOptions = React.useMemo(
    () =>
      [...userTypes].sort((left, right) =>
        left.name.localeCompare(right.name, "th"),
      ),
    [userTypes],
  );
  const statusOptions = React.useMemo(
    () =>
      [...statuses].sort((left, right) =>
        left.name.localeCompare(right.name, "th"),
      ),
    [statuses],
  );

  const columns = React.useMemo<GridColDef<SystemUserDto>[]>(() => {
    const base: GridColDef<SystemUserDto>[] = [
      orderColumn<SystemUserDto>(pagination.page * pagination.pageSize),
      {
        field: "name",
        headerName: "ผู้ใช้งาน",
        flex: 1.5,
        minWidth: 250,
        renderCell: (params: GridRenderCellParams<SystemUserDto>) => {
          const avatarColor = userTypeColor(params.row.user_type.code);
          const hasProfile = Boolean(params.row.profile_url);
          return (
            <Stack
              direction="row"
              spacing={1.5}
              sx={{
                alignItems: "center",
                width: "100%",
                minWidth: 0,
                overflow: "hidden",
              }}
            >
              <Avatar
                src={params.row.profile_url ?? undefined}
                alt={params.row.name}
                sx={{
                  width: 40,
                  height: 40,
                  flexShrink: 0,
                  fontSize: 13,
                  fontWeight: 700,
                  letterSpacing: 0.4,
                  ...(hasProfile
                    ? {
                        bgcolor: "action.hover",
                        border: "2px solid",
                        borderColor: "background.paper",
                        boxShadow: (theme) =>
                          `0 0 0 1px ${alpha(theme.palette.divider, 0.8)}`,
                      }
                    : {
                        color: avatarColor,
                        background: alpha(avatarColor, 0.12),
                        border: `1px solid ${alpha(avatarColor, 0.24)}`,
                        boxShadow: `0 3px 10px ${alpha(avatarColor, 0.14)}`,
                      }),
                }}
              >
                {initials(params.row.name)}
              </Avatar>
              <Box
                sx={{
                  display: "flex",
                  minWidth: 0,
                  flex: 1,
                  flexDirection: "column",
                  justifyContent: "center",
                }}
              >
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 600, lineHeight: 1.35 }}
                  noWrap
                >
                  {params.row.name}
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block", lineHeight: 1.35 }}
                  noWrap
                >
                  {params.row.email}
                </Typography>
              </Box>
            </Stack>
          );
        },
      },
      { field: "username", headerName: "ชื่อผู้ใช้", flex: 0.8, minWidth: 140 },
      {
        field: "user_type",
        headerName: "ประเภทผู้ใช้งาน",
        width: 165,
        valueGetter: (_value, row) => row.user_type.name,
        renderCell: (params: GridRenderCellParams<SystemUserDto>) => (
          <Chip
            size="sm"
            variant="plain"
            testId="users-row-type-chip"
            label={params.row.user_type.name}
            color={userTypeColor(params.row.user_type.code)}
          />
        ),
      },
      {
        field: "status",
        headerName: "สถานะ",
        width: 175,
        valueGetter: (_value, row) =>
          isLocked(row) ? "ถูกระงับ" : row.status.name,
        renderCell: (params: GridRenderCellParams<SystemUserDto>) => {
          const locked = isLocked(params.row);
          if (locked)
            return (
              <Chip
                size="sm"
                variant="plain"
                testId="users-row-status-chip"
                label="ถูกระงับ"
                color={ACCENT.amber}
                icon={LockOutlinedIcon}
              />
            );
          const active = params.row.status.code?.toUpperCase() === "ACTIVE";
          return (
            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
              <Switch
                size="small"
                checked={active}
                disabled={!canManage || !rowManageable(params.row) || busyIds.has(params.row.id)}
                slotProps={{
                  input: {
                    "aria-label": `เปลี่ยนสถานะ ${params.row.name}`,
                    "data-testid": "users-row-status-switch",
                  } as React.InputHTMLAttributes<HTMLInputElement>,
                }}
                onChange={(_event, checked) =>
                  void toggleStatus(params.row, checked)
                }
              />
              <Chip
                size="sm"
                variant="plain"
                testId="users-row-status-chip"
                label={params.row.status.name}
                color={activeColor(active)}
                icon={
                  active
                    ? CheckCircleRoundedIcon
                    : PauseCircleOutlineRoundedIcon
                }
              />
            </Stack>
          );
        },
      },
      {
        field: "last_login_at",
        headerName: "เข้าสู่ระบบล่าสุด",
        minWidth: 205,
        flex: 0.9,
        valueFormatter: (value: string | null) => formatDatabaseDate(value),
      },
    ];
    if (canManage) {
      base.push({
        field: "actions",
        headerName: "จัดการ",
        width: 180,
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        align: "center",
        headerAlign: "center",
        renderCell: (params: GridRenderCellParams<SystemUserDto>) => {
          const locked = isLocked(params.row);
          const disabled = busyIds.has(params.row.id) || !rowManageable(params.row);
          const editDisabled = disabled || !canManage;
          const deleteDisabled = disabled || !canManage;
          return (
            <Stack
              direction="row"
              spacing={0.25}
              sx={{
                height: "100%",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Tooltip title="แก้ไข">
                <span>
                  <IconButton
                    disabled={editDisabled}
                    size="small"
                    data-testid="users-row-edit-button"
                    onClick={() =>
                      router.push(
                        `/permission-management/user/edit/${params.row.id}`,
                      )
                    }
                    sx={{
                      color: "text.secondary",
                      "&:hover": {
                        color: ACCENT.amber,
                        bgcolor: alpha(ACCENT.amber, 0.08),
                      },
                    }}
                  >
                    <EditIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="รีเซ็ตรหัสผ่าน">
                <span>
                  <IconButton
                    disabled={editDisabled}
                    size="small"
                    data-testid="users-row-reset-password-button"
                    onClick={() => void resetPassword(params.row)}
                    sx={{
                      color: "text.secondary",
                      "&:hover": {
                        color: ACCENT.violet,
                        bgcolor: alpha(ACCENT.violet, 0.08),
                      },
                    }}
                  >
                    <PasswordIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title={locked ? "ปลดล็อกบัญชี" : "ระงับบัญชี"}>
                <span>
                  <IconButton
                    disabled={editDisabled}
                    size="small"
                    data-testid={
                      locked
                        ? "users-row-unlock-button"
                        : "users-row-lock-button"
                    }
                    onClick={() => void toggleLock(params.row)}
                    sx={{
                      color: "text.secondary",
                      "&:hover": {
                        color: locked ? ACCENT.green : ACCENT.blue,
                        bgcolor: alpha(
                          locked ? ACCENT.green : ACCENT.blue,
                          0.08,
                        ),
                      },
                    }}
                  >
                    {locked ? (
                      <LockOpenIcon fontSize="small" />
                    ) : (
                      <LockIcon fontSize="small" />
                    )}
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="ลบ">
                <span>
                  <IconButton
                    disabled={deleteDisabled}
                    size="small"
                    data-testid="users-row-delete-button"
                    onClick={() => void removeUser(params.row)}
                    sx={{
                      color: "error.main",
                      "&:hover": {
                        color: "error.main",
                        bgcolor: alpha(ACCENT.red, 0.08),
                      },
                    }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          );
        },
      });
    }
    return base;
  }, [busyIds, canManage, pagination.page, pagination.pageSize, removeUser, resetPassword, router, toggleLock, toggleStatus]);

  if (loading && !loadedOnce) return <PageSkeleton filter={{ fields: 2 }} variant="list" />;

  return (
    <>
      <ImportReviewDialog<UserImportReviewRow>
        open={importDialogOpen}
        title="นำเข้าผู้ใช้งาน"
        description="เลือกไฟล์ Excel เพื่อตรวจข้อมูลก่อน จากนั้นเลือกผู้ใช้ที่ต้องการเพิ่มเข้าระบบ"
        parseFile={parseUserImport}
        getRowKey={(row) => String(row.rowNumber)}
        canSelect={canSelectUserImport}
        renderRow={(row) => (
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={0.5}
            sx={{
              alignItems: { sm: "center" },
              justifyContent: "space-between",
              py: 0.5,
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }} data-testid="users-import-row-name">
                {row.name || "ไม่มีชื่อ"} {row.username || "ไม่มีชื่อผู้ใช้"}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                แถว {row.rowNumber} {row.email || "ไม่มีอีเมล"} กลุ่มสิทธิ์:{" "}
                {row.groups || "-"}
              </Typography>
              {!canSelectUserImport(row) && (
                <Typography
                  variant="caption"
                  sx={{ display: "block" }}
                  color="error.main"
                  data-testid="users-import-row-detail"
                >
                  {row.detail}
                </Typography>
              )}
            </Box>
            <Chip
              size="sm"
              color={canSelectUserImport(row) ? ACCENT.green : ACCENT.red}
              variant="plain"
              icon={
                canSelectUserImport(row)
                  ? CheckCircleRoundedIcon
                  : ErrorOutlineRoundedIcon
              }
              label={canSelectUserImport(row) ? "พร้อมเพิ่ม" : "ตรวจไม่ผ่าน"}
              testId="users-import-row-status"
            />
          </Stack>
        )}
        onConfirm={confirmUserImport}
        onClose={() => {
          setImportDialogOpen(false);
          importReviewRowsRef.current = [];
        }}
        testId="users-import"
      />
      <Stack spacing={3} sx={{ minWidth: 0 }}>
        <PageHeader
          testId="users-header"
          eyebrow="จัดการผู้ใช้"
          title="ผู้ใช้งาน"
          icon={ManageAccountsOutlinedIcon}
          description={
            isViewOnly
              ? "ดูบัญชีและประเภทผู้ใช้งาน (สิทธิ์ดูอย่างเดียว)"
              : "จัดการบัญชี ประเภท และสถานะผู้ใช้งาน"
          }
          actions={
            canManage ? (
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1}
                sx={{ width: { xs: "100%", sm: "auto" } }}
              >
                <Button
                  variant="outlined"
                  color="#ffffff"
                  startIcon={FileDownloadOutlinedIcon}
                  loading={downloadingTemplate}
                  disabled={loading}
                  data-testid="users-download-template-button"
                  onClick={() => void handleDownloadTemplate()}
                >
                  ดาวน์โหลดเทมเพลต
                </Button>
                <Button
                  variant="outlined"
                  color="#ffffff"
                  startIcon={UploadFileOutlinedIcon}
                  loading={importing}
                  data-testid="users-import-button"
                  onClick={() => setImportDialogOpen(true)}
                >
                  นำเข้าผู้ใช้งาน
                </Button>
                <Button
                  variant="solid"
                  color="#ffffff"
                  startIcon={AddIcon}
                  data-testid="users-add-button"
                  onClick={() => router.push("/permission-management/user/add")}
                >
                  เพิ่มผู้ใช้งาน
                </Button>
              </Stack>
            ) : undefined
          }
        />

        {loadError && (
          <ToastMessage message={loadError} testId="users-error" onRetry={() => void loadUsers()} />
        )}

        <FilterBar
          filters={[
            {
              key: "userType",
              label: "ประเภทผู้ใช้งาน",
              value: userType,
              onChange: (value) => {
                setUserType(value);
                resetPage();
              },
              minWidth: 170,
              options: [
                { value: "all", label: "ทุกประเภท" },
                ...typeOptions.map((type) => ({
                  value: type.id,
                  label: type.name,
                })),
              ],
            },
            {
              key: "status",
              label: "สถานะ",
              value: status,
              onChange: (value) => {
                setStatus(value);
                resetPage();
              },
              minWidth: 140,
              options: [
                { value: "all", label: "ทุกสถานะ" },
                ...statusOptions.map((item) => ({
                  value: item.code,
                  label: item.name,
                })),
                { value: "SUSPENDED", label: "ถูกระงับ" },
              ],
            },
          ]}
          search={{
            value: search,
            onChange: setSearch,
            placeholder: "ค้นหาชื่อ อีเมล หรือชื่อผู้ใช้…",
            minWidth: 280,
          }}
          active={search !== "" || userType !== "all" || status !== "all"}
          onReset={() => {
            setSearch("");
            setUserType("all");
            setStatus("all");
            resetPage();
          }}
          testId="users"
        />

        <Card
          sx={(theme) => ({
            ...softCard(theme),
            minWidth: 0,
            overflow: "hidden",
            p: { xs: 2, sm: 3 },
          })}
        >
          <Box sx={{ width: "100%", minWidth: 0 }}>
            <DataTable<SystemUserDto>
              rows={users}
              columns={columns}
              loading={loading}
              rowCount={totalCount}
              paginationMode="server"
              paginationModel={pagination}
              sortingMode="server"
              sortModel={sortModel}
              onSortModelChange={(model) => {
                setSortModel(model);
                setPagination((current) => ({ ...current, page: 0 }));
              }}
              onPaginationModelChange={setPagination}
              getRowId={(row) => row.id}
              rowHeight={76}
              noRowsLabel="ไม่พบผู้ใช้งาน"
              noRowsActions={canManage ? <Button variant="solid" color={ACCENT.violet} startIcon={AddIcon} data-testid="users-empty-add-button" onClick={() => router.push("/permission-management/user/add")}>เพิ่มผู้ใช้งาน</Button> : undefined}
              testId="users-table"
              sx={{ minHeight: 440 }}
            />
          </Box>
        </Card>
      </Stack>
    </>
  );
}

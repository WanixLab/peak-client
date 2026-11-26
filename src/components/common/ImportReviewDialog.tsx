"use client";

import * as React from "react";
import {
  Alert,
  Box,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import Button from "@/components/common/Button";
import { alert } from "@/components/alert/AlertProvider";
import { ACCENT } from "@/theme/accents";
import { errorMessage } from "@/utils/errorMessage";

export interface ImportReviewDialogProps<T> {
  open: boolean;
  title: string;
  description: string;
  accept?: string;
  parseFile: (file: File) => Promise<T[]>;
  getRowKey: (row: T) => string;
  canSelect: (row: T) => boolean;
  renderRow: (row: T) => React.ReactNode;
  footer?: React.ReactNode;
  onConfirm: (selectedRows: T[]) => Promise<void>;
  onClose: () => void;
  /**
   * `data-testid` prefix for Playwright (e.g. `students-import`): `-dialog`,
   * `-file-input` (use `setInputFiles`), `-choose-file-button`,
   * `-select-all-checkbox`, `-row`, `-row-checkbox`, `-change-file-button`,
   * `-cancel-button`, `-confirm-button`.
   */
  testId?: string;
}

export default function ImportReviewDialog<T>({
  open,
  title,
  description,
  accept = ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  parseFile,
  getRowKey,
  canSelect,
  renderRow,
  footer,
  onConfirm,
  onClose,
  testId,
}: ImportReviewDialogProps<T>) {
  const tid = (suffix: string) => (testId ? `${testId}-${suffix}` : undefined);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [rows, setRows] = React.useState<T[]>([]);
  const [selected, setSelected] = React.useState<Set<string>>(() => new Set());
  const [fileName, setFileName] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const eligibleRows = React.useMemo(
    () => rows.filter(canSelect),
    [canSelect, rows],
  );
  const selectedRows = React.useMemo(
    () => eligibleRows.filter((row) => selected.has(getRowKey(row))),
    [eligibleRows, getRowKey, selected],
  );

  const reset = React.useCallback(() => {
    setRows([]);
    setSelected(new Set());
    setFileName("");
    setError("");
  }, []);

  const close = async () => {
    if (busy) return;
    const shouldClose = await alert.confirm(
      "ออกจากการนำเข้าหรือไม่?",
      fileName
        ? `การนำเข้าจากไฟล์ “${fileName}” และรายการที่เลือกจะถูกยกเลิก`
        : "ต้องการปิดหน้าต่างนำเข้าหรือไม่?",
      {
        confirmText: "ออกจากหน้าต่าง",
        cancelText: "ทำต่อ",
        icon: "warning",
        dismissible: false,
      },
    );
    if (!shouldClose) return;
    reset();
    onClose();
  };

  const readFile = async (file: File) => {
    setBusy(true);
    setError("");
    setRows([]);
    setSelected(new Set());
    setFileName(file.name);
    try {
      const parsed = await parseFile(file);
      setRows(parsed);
      setSelected(new Set(parsed.filter(canSelect).map(getRowKey)));
      if (!parsed.length)
        setError("ไม่พบข้อมูลในไฟล์ กรุณาตรวจสอบแล้วเลือกไฟล์อีกครั้ง");
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    if (!selectedRows.length || busy) return;
    const shouldImport = await alert.confirm(
      "ยืนยันการนำเข้าหรือไม่?",
      `เพิ่มข้อมูล ${selectedRows.length} รายการเข้าสู่ระบบใช่หรือไม่?`,
      {
        confirmText: `ยืนยันเพิ่ม ${selectedRows.length} รายการ`,
        cancelText: "กลับไปตรวจสอบ",
        icon: "success",
      },
    );
    if (!shouldImport) return;
    setBusy(true);
    setError("");
    try {
      await onConfirm(selectedRows);
      reset();
      onClose();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  const allSelected =
    eligibleRows.length > 0 && selectedRows.length === eligibleRows.length;

  return (
    <Dialog
      open={open}
      onClose={close}
      fullWidth
      maxWidth="md"
      aria-labelledby="import-review-title"
      data-testid={tid("dialog")}
    >
      <DialogTitle id="import-review-title">{title}</DialogTitle>
      <DialogContent>
        <Stack spacing={1.5} sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            {description}
          </Typography>
          <input
            ref={inputRef}
            hidden
            type="file"
            accept={accept}
            data-testid={tid("file-input")}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void readFile(file);
            }}
          />
          {!rows.length ? (
            <Box
              sx={{
                p: { xs: 2, sm: 3 },
                textAlign: "center",
                border: "1px dashed",
                borderColor: "divider",
                borderRadius: 1.25,
                bgcolor: "action.hover",
              }}
            >
              <UploadFileOutlinedIcon
                sx={{ fontSize: 38, color: "primary.main", mb: 1 }}
              />
              <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                {fileName || "เลือกไฟล์ Excel (.xlsx)"}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                ระบบจะตรวจข้อมูลและแสดงรายการให้เลือกก่อนบันทึก
              </Typography>
              <Button
                startIcon={UploadFileOutlinedIcon}
                loading={busy}
                data-testid={tid("choose-file-button")}
                onClick={() => inputRef.current?.click()}
              >
                {fileName ? "เลือกไฟล์ใหม่" : "เลือกไฟล์"}
              </Button>
            </Box>
          ) : (
            <>
              <Alert severity="info" data-testid={tid("summary")}>
                ตรวจพบ {rows.length} รายการ, ผ่านการตรวจ {eligibleRows.length}{" "}
                รายการ, เลือกแล้ว {selectedRows.length} รายการ
              </Alert>
              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: "center", justifyContent: "space-between" }}
              >
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: "center" }}
                >
                  <Checkbox
                    checked={allSelected}
                    indeterminate={selectedRows.length > 0 && !allSelected}
                    disabled={!eligibleRows.length || busy}
                    slotProps={{ input: { "data-testid": tid("select-all-checkbox") } as React.InputHTMLAttributes<HTMLInputElement> }}
                    onChange={(event) =>
                      setSelected(
                        event.target.checked
                          ? new Set(eligibleRows.map(getRowKey))
                          : new Set(),
                      )
                    }
                  />
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    เลือกทั้งหมดที่ผ่านการตรวจสอบ
                  </Typography>
                </Stack>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  data-testid={tid("change-file-button")}
                  onClick={() => void close()}
                >
                  เลือกไฟล์อื่น
                </Button>
              </Stack>
              <Box
                sx={{
                  maxHeight: 430,
                  overflowY: "auto",
                  borderTop: 1,
                  borderColor: "divider",
                }}
              >
                {rows.map((row) => {
                  const key = getRowKey(row);
                  const selectable = canSelect(row);
                  return (
                    <Stack
                      key={key}
                      data-testid={tid("row")}
                      direction="row"
                      spacing={1}
                      sx={{
                        alignItems: "center",
                        py: 1,
                        borderBottom: 1,
                        borderColor: "divider",
                        opacity: selectable ? 1 : 0.72,
                      }}
                    >
                      <Checkbox
                        disabled={!selectable || busy}
                        checked={selectable && selected.has(key)}
                        slotProps={{ input: { "data-testid": tid("row-checkbox") } as React.InputHTMLAttributes<HTMLInputElement> }}
                        onChange={(event) =>
                          setSelected((current) => {
                            const next = new Set(current);
                            if (event.target.checked) next.add(key);
                            else next.delete(key);
                            return next;
                          })
                        }
                      />
                      <Box sx={{ minWidth: 0, flex: 1 }}>{renderRow(row)}</Box>
                    </Stack>
                  );
                })}
              </Box>
            </>
          )}
          {footer}
          {error && (
            <Alert severity="error" sx={{ whiteSpace: "pre-line" }} data-testid={tid("error")}>
              {error}
            </Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button
          variant="solid"
          color={ACCENT.red}
          disabled={busy}
          data-testid={tid("cancel-button")}
          onClick={() => void close()}
        >
          ยกเลิก
        </Button>
        {!!rows.length && (
          <Button
            color={ACCENT.green}
            disabled={!selectedRows.length}
            loading={busy}
            data-testid={tid("confirm-button")}
            onClick={() => void confirm()}
          >
            ยืนยันเพิ่ม {selectedRows.length} รายการ
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

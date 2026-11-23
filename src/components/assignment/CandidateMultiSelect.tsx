'use client';

import {
  Autocomplete,
  Avatar,
  Box,
  Checkbox,
  FormControl,
  FormHelperText,
  FormLabel,
  TextField,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { softCard } from '@/theme/surfaces';
import { fieldHelperSx, fieldLabelSx, initials } from './formKit';

/** ตัวเลือกจาก API — `key` คือค่าที่เก็บใน value (id) */
export interface CandidateOption {
  key: string;
  name: string;
}

/** เหมือน PeopleMultiSelect แต่รายชื่อมาจาก API และเก็บค่าเป็น id */
export default function CandidateMultiSelect({
  label,
  helperText,
  placeholder,
  options,
  loading,
  value,
  color,
  onChange,
  testId,
}: {
  /** `data-testid` for Playwright: the input gets `<testId>-input`. */
  testId?: string;
  label: string;
  helperText: string;
  placeholder: string;
  options: CandidateOption[];
  loading: boolean;
  value: string[];
  color: string;
  onChange: (value: string[]) => void;
}) {
  return (
    <Box sx={(theme) => ({ ...softCard(theme), p: { xs: 1.5, sm: 2 }, height: '100%' })}>
      <FormControl fullWidth required>
        <FormLabel sx={fieldLabelSx}>{label}</FormLabel>
        <Autocomplete
          multiple
          disableCloseOnSelect
          options={options}
          loading={loading}
          value={options.filter((option) => value.includes(option.key))}
          onChange={(_, next) => onChange(next.map((option) => option.key))}
          getOptionLabel={(option) => option.name}
          getOptionKey={(option) => option.key}
          isOptionEqualToValue={(option, selected) => option.key === selected.key}
          loadingText="กำลังโหลดรายชื่อ…"
          noOptionsText="ไม่พบรายชื่อ"
          clearText="ล้างรายการ"
          closeText="ปิด"
          openText="เปิดรายการ"
          renderOption={(props, option, { selected }) => {
            const { key, ...optionProps } = props;
            return (
              <Box
                component="li"
                key={key}
                {...optionProps}
                data-testid="select-option"
                sx={{ display: 'flex', alignItems: 'center', gap: 1.25, py: 1 }}
              >
                <Checkbox
                  size="small"
                  checked={selected}
                  sx={{ p: 0.25, color, '&.Mui-checked': { color } }}
                />
                <Avatar
                  sx={{
                    width: 30,
                    height: 30,
                    fontSize: 11,
                    bgcolor: alpha(color, 0.13),
                    color,
                  }}
                >
                  {initials(option.name)}
                </Avatar>
                <Typography variant="body2">{option.name}</Typography>
              </Box>
            );
          }}
          renderInput={(params) => (
            <TextField
              {...params}
              slotProps={{ ...params.slotProps, htmlInput: { ...params.slotProps.htmlInput, ...(testId ? { 'data-testid': `${testId}-input` } : {}) } }}
              placeholder={value.length === 0 ? placeholder : undefined}
            />
          )}
          sx={{
            '& .MuiAutocomplete-inputRoot': {
              minHeight: 56,
              alignItems: 'center',
            },
            '& .MuiChip-root': {
              bgcolor: alpha(color, 0.1),
              color,
              border: `1px solid ${alpha(color, 0.18)}`,
              
            },
          }}
        />
        <FormHelperText sx={fieldHelperSx}>
          {value.length > 0 ? `เลือกแล้ว ${value.length} รายการ, ${helperText}` : helperText}
        </FormHelperText>
      </FormControl>
    </Box>
  );
}

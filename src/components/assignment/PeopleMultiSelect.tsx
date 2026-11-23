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
import { fieldHelperSx, fieldLabelSx, initials, PEOPLE_POOL } from './formKit';

export default function PeopleMultiSelect({
  label,
  helperText,
  placeholder,
  value,
  color,
  onChange,
}: {
  label: string;
  helperText: string;
  placeholder: string;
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
          freeSolo
          disableCloseOnSelect
          options={PEOPLE_POOL}
          value={value}
          onChange={(_, next) => onChange(next as string[])}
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
                  {initials(option)}
                </Avatar>
                <Typography variant="body2">{option}</Typography>
              </Box>
            );
          }}
          renderInput={(params) => (
            <TextField
              {...params}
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
              fontWeight: 600,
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

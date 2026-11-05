import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import { ApiError } from '@/services/apiClient';
import * as studentService from '@/services/studentService';
import type { StudentPageResult } from '@/services/studentService';
import type { StudentDto, CreateStudentInput, CreateStudentWithAccountInput, UpdateStudentInput } from '@/models';

/**
 * Student CRUD slice.
 *
 * `items` is one server page of `GET /students` — search, filters, sorting and
 * paging all run on the server (`fetchStudents(query)`). The response also
 * carries `summary` (counts over every active student) and `filterOptions`
 * (departments / admission years for the filter selects). Writes are awaited
 * with `.unwrap()` by the page, which refetches the page afterwards.
 */

export type StudentSummary = StudentPageResult['summary'];
export type StudentFilterOptions = StudentPageResult['filter_options'];
export type StudentPageQuery = Parameters<typeof studentService.listPage>[0];

export interface StudentState {
  items: StudentDto[];
  totalCount: number;
  summary: StudentSummary;
  filterOptions: StudentFilterOptions;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: StudentState = {
  items: [],
  totalCount: 0,
  summary: { total: 0, departments: 0, grouped: 0, ungrouped: 0 },
  filterOptions: { departments: [], admission_years: [] },
  status: 'idle',
  error: null,
};

function messageOf(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}

// --- Thunks -----------------------------------------------------------------

/** One page of students — `page` is zero-based; filters are optional. */
export const fetchStudents = createAsyncThunk<StudentPageResult, StudentPageQuery, { rejectValue: string }>(
  'student/fetch',
  async (query, { rejectWithValue }) => {
    try {
      return await studentService.listPage(query);
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

export const createStudent = createAsyncThunk<StudentDto, CreateStudentInput, { rejectValue: string }>(
  'student/create',
  async (input, { rejectWithValue }) => {
    try {
      return await studentService.create(input);
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

/** สร้างบัญชีผู้ใช้ใหม่พร้อมนักศึกษา */
export const createStudentWithAccount = createAsyncThunk<StudentDto, CreateStudentWithAccountInput, { rejectValue: string }>(
  'student/createWithAccount',
  async (input, { rejectWithValue }) => {
    try {
      return await studentService.createWithAccount(input);
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

export const updateStudent = createAsyncThunk<
  StudentDto,
  { id: string; input: UpdateStudentInput },
  { rejectValue: string }
>('student/update', async ({ id, input }, { rejectWithValue }) => {
  try {
    return await studentService.update(id, input);
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

export const deleteStudent = createAsyncThunk<string, string, { rejectValue: string }>(
  'student/delete',
  async (id, { rejectWithValue }) => {
    try {
      await studentService.remove(id);
      return id;
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

// --- Slice ------------------------------------------------------------------

const studentSlice = createSlice({
  name: 'student',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchStudents.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchStudents.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.items;
        state.totalCount = action.payload.total_count;
        state.summary = action.payload.summary;
        state.filterOptions = action.payload.filter_options;
      })
      .addCase(fetchStudents.rejected, (state, action) => {
        // A newer request superseded this one — its own result will land.
        if (action.meta.aborted) return;
        state.status = 'failed';
        state.error = action.payload ?? 'โหลดรายการนักศึกษาไม่สำเร็จ';
      })
      .addCase(updateStudent.fulfilled, (state, action) => {
        state.items = state.items.map((item) => (item.id === action.payload.id ? action.payload : item));
      })
      .addCase(deleteStudent.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload);
        state.totalCount = Math.max(0, state.totalCount - 1);
      });
  },
});

// --- Selectors --------------------------------------------------------------

export const selectStudents = (state: RootState) => state.student.items;
export const selectStudentsTotal = (state: RootState) => state.student.totalCount;
export const selectStudentsSummary = (state: RootState) => state.student.summary;
export const selectStudentFilterOptions = (state: RootState) => state.student.filterOptions;
export const selectStudentsStatus = (state: RootState) => state.student.status;
export const selectStudentError = (state: RootState) => state.student.error;

export default studentSlice.reducer;

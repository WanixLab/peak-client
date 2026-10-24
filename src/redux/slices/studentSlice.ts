import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import { ApiError } from '@/services/apiClient';
import * as studentService from '@/services/studentService';
import type { StudentDto, StudentListQuery } from '@/models';

/**
 * Student slice — read-only (the backend exposes only list and detail).
 *
 * Student lists grow large, so `fetchStudents` passes the query straight
 * through and keeps `totalCount` for server-side pagination.
 */

export interface StudentState {
  items: StudentDto[];
  totalCount: number;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  current: StudentDto | null;
  currentStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: StudentState = {
  items: [],
  totalCount: 0,
  status: 'idle',
  current: null,
  currentStatus: 'idle',
  error: null,
};

function messageOf(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}

// --- Thunks -----------------------------------------------------------------

export const fetchStudents = createAsyncThunk<
  { items: StudentDto[]; totalCount: number },
  StudentListQuery | void,
  { rejectValue: string }
>('student/fetch', async (query, { rejectWithValue }) => {
  try {
    const paged = await studentService.list({ page: 0, page_size: 25, ...query });
    return { items: paged.items, totalCount: paged.total_count };
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

export const fetchStudent = createAsyncThunk<StudentDto, string, { rejectValue: string }>(
  'student/fetchOne',
  async (id, { rejectWithValue }) => {
    try {
      return await studentService.get(id);
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

// --- Slice ------------------------------------------------------------------

const studentSlice = createSlice({
  name: 'student',
  initialState,
  reducers: {
    clearStudentError(state) {
      state.error = null;
    },
    clearCurrentStudent(state) {
      state.current = null;
      state.currentStatus = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchStudents.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchStudents.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.items;
        state.totalCount = action.payload.totalCount;
      })
      .addCase(fetchStudents.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'โหลดรายชื่อนักศึกษาไม่สำเร็จ';
      })
      .addCase(fetchStudent.pending, (state) => {
        state.currentStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchStudent.fulfilled, (state, action) => {
        state.currentStatus = 'succeeded';
        state.current = action.payload;
      })
      .addCase(fetchStudent.rejected, (state, action) => {
        state.currentStatus = 'failed';
        state.current = null;
        state.error = action.payload ?? 'โหลดข้อมูลนักศึกษาไม่สำเร็จ';
      });
  },
});

export const { clearStudentError, clearCurrentStudent } = studentSlice.actions;

// --- Selectors --------------------------------------------------------------

export const selectStudents = (state: RootState) => state.student.items;
export const selectStudentsTotalCount = (state: RootState) => state.student.totalCount;
export const selectStudentsStatus = (state: RootState) => state.student.status;
export const selectStudentError = (state: RootState) => state.student.error;
export const selectCurrentStudent = (state: RootState) => state.student.current;
export const selectCurrentStudentStatus = (state: RootState) => state.student.currentStatus;

export default studentSlice.reducer;

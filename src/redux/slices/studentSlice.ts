import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import { ApiError } from '@/services/apiClient';
import * as studentService from '@/services/studentService';
import type { StudentDto, CreateStudentInput, CreateStudentWithAccountInput, UpdateStudentInput } from '@/models';

/**
 * Student CRUD slice.
 *
 * `status` tracks the list load; writes are awaited with `.unwrap()` by the
 * page, which shows the backend's message on failure.
 */

export interface StudentState {
  items: StudentDto[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: StudentState = {
  items: [],
  status: 'idle',
  error: null,
};

function messageOf(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}

// --- Thunks -----------------------------------------------------------------

/** Every active student — the list page filters and paginates client-side. */
export const fetchStudents = createAsyncThunk<StudentDto[], void, { rejectValue: string }>(
  'student/fetch',
  async (_, { rejectWithValue }) => {
    try {
      return await studentService.list();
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
        state.items = action.payload;
      })
      .addCase(fetchStudents.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'โหลดรายการนักศึกษาไม่สำเร็จ';
      })
      .addCase(createStudent.fulfilled, (state, action) => {
        state.items = [action.payload, ...state.items];
      })
      .addCase(createStudentWithAccount.fulfilled, (state, action) => {
        state.items = [action.payload, ...state.items];
      })
      .addCase(updateStudent.fulfilled, (state, action) => {
        state.items = state.items.map((item) => (item.id === action.payload.id ? action.payload : item));
      })
      .addCase(deleteStudent.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload);
      });
  },
});

// --- Selectors --------------------------------------------------------------

export const selectStudents = (state: RootState) => state.student.items;
export const selectStudentsStatus = (state: RootState) => state.student.status;
export const selectStudentError = (state: RootState) => state.student.error;

export default studentSlice.reducer;

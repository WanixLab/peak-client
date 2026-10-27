import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import { ApiError } from '@/services/apiClient';
import * as courseService from '@/services/courseService';
import type { CourseDto, CreateCourseInput, UpdateCourseInput } from '@/models';

/**
 * Course CRUD slice.
 *
 * `status` tracks the list load; writes are awaited with `.unwrap()` by the
 * page, which shows the backend's message on failure.
 */

export interface CourseState {
  items: CourseDto[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: CourseState = {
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

/** Every active course — the list page filters and paginates client-side. */
export const fetchCourses = createAsyncThunk<CourseDto[], void, { rejectValue: string }>(
  'course/fetch',
  async (_, { rejectWithValue }) => {
    try {
      return await courseService.list();
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

export const createCourse = createAsyncThunk<CourseDto, CreateCourseInput, { rejectValue: string }>(
  'course/create',
  async (input, { rejectWithValue }) => {
    try {
      return await courseService.create(input);
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

export const updateCourse = createAsyncThunk<
  CourseDto,
  { id: string; input: UpdateCourseInput },
  { rejectValue: string }
>('course/update', async ({ id, input }, { rejectWithValue }) => {
  try {
    return await courseService.update(id, input);
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

export const deleteCourse = createAsyncThunk<string, string, { rejectValue: string }>(
  'course/delete',
  async (id, { rejectWithValue }) => {
    try {
      await courseService.remove(id);
      return id;
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

// --- Slice ------------------------------------------------------------------

const courseSlice = createSlice({
  name: 'course',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCourses.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchCourses.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchCourses.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'โหลดรายการรายวิชาไม่สำเร็จ';
      })
      .addCase(createCourse.fulfilled, (state, action) => {
        state.items = [action.payload, ...state.items];
      })
      .addCase(updateCourse.fulfilled, (state, action) => {
        state.items = state.items.map((item) => (item.id === action.payload.id ? action.payload : item));
      })
      .addCase(deleteCourse.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload);
      });
  },
});

// --- Selectors --------------------------------------------------------------

export const selectCourses = (state: RootState) => state.course.items;
export const selectCoursesStatus = (state: RootState) => state.course.status;
export const selectCourseError = (state: RootState) => state.course.error;

export default courseSlice.reducer;

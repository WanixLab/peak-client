import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import { ApiError } from '@/services/apiClient';
import * as courseService from '@/services/courseService';
import type { CourseDto, CourseListQuery } from '@/models';

/**
 * Course slice — read-only (the backend exposes only list and detail).
 *
 * `fetchCourses` takes the query as-is, so a page can paginate server-side
 * (`page` / `page_size`) or pull everything with `page_size: 200`.
 */

export interface CourseState {
  items: CourseDto[];
  totalCount: number;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  current: CourseDto | null;
  currentStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: CourseState = {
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

export const fetchCourses = createAsyncThunk<
  { items: CourseDto[]; totalCount: number },
  CourseListQuery | void,
  { rejectValue: string }
>('course/fetch', async (query, { rejectWithValue }) => {
  try {
    const paged = await courseService.list({ page: 0, page_size: 200, ...query });
    return { items: paged.items, totalCount: paged.total_count };
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

export const fetchCourse = createAsyncThunk<CourseDto, string, { rejectValue: string }>(
  'course/fetchOne',
  async (id, { rejectWithValue }) => {
    try {
      return await courseService.get(id);
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

// --- Slice ------------------------------------------------------------------

const courseSlice = createSlice({
  name: 'course',
  initialState,
  reducers: {
    clearCourseError(state) {
      state.error = null;
    },
    clearCurrentCourse(state) {
      state.current = null;
      state.currentStatus = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCourses.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchCourses.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.items;
        state.totalCount = action.payload.totalCount;
      })
      .addCase(fetchCourses.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'โหลดรายการรายวิชาไม่สำเร็จ';
      })
      .addCase(fetchCourse.pending, (state) => {
        state.currentStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchCourse.fulfilled, (state, action) => {
        state.currentStatus = 'succeeded';
        state.current = action.payload;
      })
      .addCase(fetchCourse.rejected, (state, action) => {
        state.currentStatus = 'failed';
        state.current = null;
        state.error = action.payload ?? 'โหลดรายวิชาไม่สำเร็จ';
      });
  },
});

export const { clearCourseError, clearCurrentCourse } = courseSlice.actions;

// --- Selectors --------------------------------------------------------------

export const selectCourses = (state: RootState) => state.course.items;
export const selectCoursesTotalCount = (state: RootState) => state.course.totalCount;
export const selectCoursesStatus = (state: RootState) => state.course.status;
export const selectCourseError = (state: RootState) => state.course.error;
export const selectCurrentCourse = (state: RootState) => state.course.current;
export const selectCurrentCourseStatus = (state: RootState) => state.course.currentStatus;

export default courseSlice.reducer;

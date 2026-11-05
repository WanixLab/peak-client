import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import { ApiError } from '@/services/apiClient';
import * as courseService from '@/services/courseService';
import type { CoursePageQuery, CourseSummary } from '@/services/courseService';
import type { CourseDto, CreateCourseInput, UpdateCourseInput } from '@/models';

/**
 * Course CRUD slice.
 *
 * `items` is one server page of `GET /courses` — search, filters, sorting and
 * paging all run on the server (`fetchCourses(query)`), and `summary` counts
 * every active course. Writes are awaited with `.unwrap()` by the page, which
 * shows the backend's message on failure and refetches the page.
 */

export interface CourseState {
  items: CourseDto[];
  totalCount: number;
  summary: CourseSummary;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const emptySummary: CourseSummary = { total: 0, published: 0, group_mode: 0, drafts: 0 };

const initialState: CourseState = {
  items: [],
  totalCount: 0,
  summary: emptySummary,
  status: 'idle',
  error: null,
};

function messageOf(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}

// --- Thunks -----------------------------------------------------------------

/** One page of courses — `page` is zero-based; filters are optional. */
export const fetchCourses = createAsyncThunk<
  { items: CourseDto[]; totalCount: number; summary: CourseSummary },
  CoursePageQuery,
  { rejectValue: string }
>('course/fetch', async (query, { rejectWithValue }) => {
  try {
    const paged = await courseService.listPage(query);
    return { items: paged.items, totalCount: paged.total_count, summary: paged.summary };
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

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
        state.items = action.payload.items;
        state.totalCount = action.payload.totalCount;
        state.summary = action.payload.summary;
      })
      .addCase(fetchCourses.rejected, (state, action) => {
        // A newer request superseded this one — its own result will land.
        if (action.meta.aborted) return;
        state.status = 'failed';
        state.error = action.payload ?? 'โหลดรายการรายวิชาไม่สำเร็จ';
      })
      .addCase(updateCourse.fulfilled, (state, action) => {
        state.items = state.items.map((item) => (item.id === action.payload.id ? action.payload : item));
      })
      .addCase(deleteCourse.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload);
        state.totalCount = Math.max(0, state.totalCount - 1);
      });
  },
});

// --- Selectors --------------------------------------------------------------

export const selectCourses = (state: RootState) => state.course.items;
export const selectCoursesTotal = (state: RootState) => state.course.totalCount;
export const selectCoursesSummary = (state: RootState) => state.course.summary;
export const selectCoursesStatus = (state: RootState) => state.course.status;
export const selectCourseError = (state: RootState) => state.course.error;

export default courseSlice.reducer;

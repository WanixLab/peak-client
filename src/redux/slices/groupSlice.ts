import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import { ApiError } from '@/services/apiClient';
import * as courseService from '@/services/courseService';
import * as groupService from '@/services/groupService';
import { toCourseAssessmentType, type CourseDto } from '@/models';

/**
 * Groups (ทีม) slice — the groups list page and its add/edit pages.
 *
 * - `courses` is every course that can have groups (assessment type group or
 *   both), loaded once per session from `GET /courses`.
 * - `items` is one server page of `GET /groups/course-groups`, so the page
 *   fetches only the rows it shows — never every course's groups at once.
 * - `subjectId` is the selected course filter (or `ALL_COURSES`) and is kept
 *   here so it survives the trip to the add/edit page and back.
 */

/** Course-filter value meaning "every groupable course" — the list default. */
export const ALL_COURSES = 'all';

type Status = 'idle' | 'loading' | 'succeeded' | 'failed';

export type CourseGroupsSummary = groupService.CourseGroupsPage['summary'];

export interface GroupState {
  courses: CourseDto[];
  coursesStatus: Status;
  coursesError: string | null;
  subjectId: string;
  items: groupService.CourseGroupRowDto[];
  totalCount: number;
  summary: CourseGroupsSummary;
  status: Status;
  error: string | null;
  saving: boolean;
}

const emptySummary: CourseGroupsSummary = { total_groups: 0, members_grouped: 0, avg_size: 0 };

const initialState: GroupState = {
  courses: [],
  coursesStatus: 'idle',
  coursesError: null,
  subjectId: ALL_COURSES,
  items: [],
  totalCount: 0,
  summary: emptySummary,
  status: 'idle',
  error: null,
  saving: false,
};

function messageOf(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}

/** Courses that can use groups — assessed as a group, or either way. */
const isGroupable = (course: CourseDto) => toCourseAssessmentType(course.assessment_type) !== 'individual';

// --- Thunks -----------------------------------------------------------------

/** Groupable courses for the filter and the editor; skipped once loaded. */
export const fetchGroupableCourses = createAsyncThunk<
  CourseDto[],
  void,
  { rejectValue: string; state: RootState }
>(
  'group/fetchCourses',
  async (_, { rejectWithValue }) => {
    try {
      const rows = await courseService.list();
      return rows.filter(isGroupable).sort((a, b) => a.course_code.localeCompare(b.course_code));
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
  {
    condition: (_, { getState }) => {
      const { coursesStatus } = getState().group;
      return coursesStatus !== 'loading' && coursesStatus !== 'succeeded';
    },
  },
);

/** One server page of groups — `courseId` omitted means every groupable course. */
export const fetchCourseGroups = createAsyncThunk<
  groupService.CourseGroupsPage,
  { page: number; pageSize: number; courseId?: string; keyword?: string },
  { rejectValue: string }
>('group/fetch', async (arg, { rejectWithValue }) => {
  try {
    return await groupService.listCourseGroups({
      page: arg.page,
      page_size: arg.pageSize,
      course_id: arg.courseId,
      keyword: arg.keyword || undefined,
    });
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

/** Remove a group from one course (soft delete). */
export const deleteGroup = createAsyncThunk<
  { id: string; courseId: string },
  { id: string; courseId: string },
  { rejectValue: string }
>('group/delete', async (arg, { rejectWithValue }) => {
  try {
    await groupService.remove(arg.id, arg.courseId);
    return arg;
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

// --- Slice ------------------------------------------------------------------

const groupSlice = createSlice({
  name: 'group',
  initialState,
  reducers: {
    setGroupSubjectId(state, action: PayloadAction<string>) {
      state.subjectId = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Groupable courses
      .addCase(fetchGroupableCourses.pending, (state) => {
        state.coursesStatus = 'loading';
        state.coursesError = null;
      })
      .addCase(fetchGroupableCourses.fulfilled, (state, action) => {
        state.coursesStatus = 'succeeded';
        state.courses = action.payload;
      })
      .addCase(fetchGroupableCourses.rejected, (state, action) => {
        state.coursesStatus = 'failed';
        state.coursesError = action.payload ?? 'โหลดรายวิชาไม่สำเร็จ';
      })
      // List page
      .addCase(fetchCourseGroups.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchCourseGroups.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.items;
        state.totalCount = action.payload.total_count;
        state.summary = action.payload.summary;
      })
      .addCase(fetchCourseGroups.rejected, (state, action) => {
        // A newer request superseded this one — its own result will land.
        if (action.meta.aborted) return;
        // Keep the last page on screen; the error shows above it.
        state.status = 'failed';
        state.error = action.payload ?? 'โหลดกลุ่มไม่สำเร็จ';
      })
      // Delete
      .addCase(deleteGroup.pending, (state) => {
        state.saving = true;
      })
      .addCase(deleteGroup.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter(
          (g) => !(g.id === action.payload.id && g.course.id === action.payload.courseId),
        );
        state.totalCount = Math.max(0, state.totalCount - 1);
      })
      .addCase(deleteGroup.rejected, (state) => {
        state.saving = false;
      });
  },
});

export const { setGroupSubjectId } = groupSlice.actions;

// --- Selectors --------------------------------------------------------------

export const selectGroupableCourses = (state: RootState) => state.group.courses;
export const selectGroupableCoursesStatus = (state: RootState) => state.group.coursesStatus;
export const selectGroupableCoursesError = (state: RootState) => state.group.coursesError;
export const selectGroupSubjectId = (state: RootState) => state.group.subjectId;
export const selectGroups = (state: RootState) => state.group.items;
export const selectGroupsTotal = (state: RootState) => state.group.totalCount;
export const selectGroupsSummary = (state: RootState) => state.group.summary;
export const selectGroupsStatus = (state: RootState) => state.group.status;
export const selectGroupsError = (state: RootState) => state.group.error;
export const selectGroupSaving = (state: RootState) => state.group.saving;

export default groupSlice.reducer;

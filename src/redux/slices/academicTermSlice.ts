import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import { ApiError } from '@/services/apiClient';
import * as academicTermService from '@/services/academicTermService';
import type { AcademicTermPageResult } from '@/services/academicTermService';
import type { AcademicTermDto, CreateAcademicTermInput, UpdateAcademicTermInput } from '@/models';

/**
 * Academic-term CRUD slice — a year and its semesters as one record.
 *
 * Two lists live here:
 * - `items` — every active year (`fetchAcademicTerms`), used by the editor
 *   pages to check for duplicate years.
 * - `page` — one server page of the list page (`fetchAcademicTermPage`);
 *   search, the year filter, sorting and paging all run on the server.
 *
 * `status` tracks the full-list load, `saving` tracks create/update/delete so
 * the UI can disable its controls while a write is in flight.
 */

export type AcademicTermSummary = AcademicTermPageResult['summary'];
export type AcademicTermPageQuery = Parameters<typeof academicTermService.listPage>[0];

export interface AcademicTermPageState {
  items: AcademicTermDto[];
  totalCount: number;
  summary: AcademicTermSummary;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

export interface AcademicTermState {
  items: AcademicTermDto[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  page: AcademicTermPageState;
  /** The year being edited (`fetchAcademicTerm`). */
  current: AcademicTermDto | null;
  currentStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
  saving: boolean;
}

const initialState: AcademicTermState = {
  items: [],
  status: 'idle',
  page: {
    items: [],
    totalCount: 0,
    summary: { years: 0, semesters: 0, empty_years: 0, all_years: [] },
    status: 'idle',
    error: null,
  },
  current: null,
  currentStatus: 'idle',
  error: null,
  saving: false,
};

function messageOf(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}

/** Newest year first, matching the backend's list order. */
const byYearDesc = (a: AcademicTermDto, b: AcademicTermDto) => b.year - a.year;

// --- Thunks -----------------------------------------------------------------

/** One page of the list page — `page` is zero-based; filters are optional. */
export const fetchAcademicTermPage = createAsyncThunk<
  AcademicTermPageResult,
  AcademicTermPageQuery,
  { rejectValue: string }
>('academicTerm/fetchPage', async (query, { rejectWithValue }) => {
  try {
    return await academicTermService.listPage(query);
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

/** Every active year — for the editor's duplicate-year check. */
export const fetchAcademicTerms = createAsyncThunk<AcademicTermDto[], void, { rejectValue: string }>(
  'academicTerm/fetch',
  async (_, { rejectWithValue }) => {
    try {
      return await academicTermService.list();
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

export const fetchAcademicTerm = createAsyncThunk<AcademicTermDto, string, { rejectValue: string }>(
  'academicTerm/fetchOne',
  async (id, { rejectWithValue }) => {
    try {
      return await academicTermService.get(id);
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

export const createAcademicTerm = createAsyncThunk<
  AcademicTermDto,
  CreateAcademicTermInput,
  { rejectValue: string }
>('academicTerm/create', async (input, { rejectWithValue }) => {
  try {
    return await academicTermService.create(input);
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

export const updateAcademicTerm = createAsyncThunk<
  AcademicTermDto,
  { id: string; input: UpdateAcademicTermInput },
  { rejectValue: string }
>('academicTerm/update', async ({ id, input }, { rejectWithValue }) => {
  try {
    return await academicTermService.update(id, input);
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

export const deleteAcademicTerm = createAsyncThunk<string, string, { rejectValue: string }>(
  'academicTerm/delete',
  async (id, { rejectWithValue }) => {
    try {
      await academicTermService.remove(id);
      return id;
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

// --- Slice ------------------------------------------------------------------

const academicTermSlice = createSlice({
  name: 'academicTerm',
  initialState,
  reducers: {
    clearAcademicTermError(state) {
      state.error = null;
    },
    /** Drop the loaded year when leaving the edit page. */
    clearCurrentAcademicTerm(state) {
      state.current = null;
      state.currentStatus = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      // List
      .addCase(fetchAcademicTerms.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchAcademicTerms.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchAcademicTerms.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'โหลดรายการปีการศึกษาไม่สำเร็จ';
      })
      // One page (list page)
      .addCase(fetchAcademicTermPage.pending, (state) => {
        state.page.status = 'loading';
        state.page.error = null;
      })
      .addCase(fetchAcademicTermPage.fulfilled, (state, action) => {
        state.page.status = 'succeeded';
        state.page.items = action.payload.items;
        state.page.totalCount = action.payload.total_count;
        state.page.summary = action.payload.summary;
      })
      .addCase(fetchAcademicTermPage.rejected, (state, action) => {
        // A newer request superseded this one — its own result will land.
        if (action.meta.aborted) return;
        state.page.status = 'failed';
        state.page.error = action.payload ?? 'โหลดรายการปีการศึกษาไม่สำเร็จ';
      })
      // One year (edit page)
      .addCase(fetchAcademicTerm.pending, (state) => {
        state.currentStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchAcademicTerm.fulfilled, (state, action) => {
        state.currentStatus = 'succeeded';
        state.current = action.payload;
      })
      .addCase(fetchAcademicTerm.rejected, (state, action) => {
        state.currentStatus = 'failed';
        state.current = null;
        state.error = action.payload ?? 'โหลดปีการศึกษาไม่สำเร็จ';
      })
      // Create
      .addCase(createAcademicTerm.fulfilled, (state, action) => {
        state.saving = false;
        state.items = [...state.items, action.payload].sort(byYearDesc);
      })
      // Update
      .addCase(updateAcademicTerm.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items
          .map((item) => (item.id === action.payload.id ? action.payload : item))
          .sort(byYearDesc);
        if (state.current?.id === action.payload.id) state.current = action.payload;
      })
      // Delete
      .addCase(deleteAcademicTerm.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
        state.page.items = state.page.items.filter((item) => item.id !== action.payload);
        state.page.totalCount = Math.max(0, state.page.totalCount - 1);
      })
      // Shared pending/rejected for the three write operations.
      .addMatcher(
        (action) => /academicTerm\/(create|update|delete)\/pending$/.test(action.type),
        (state) => {
          state.saving = true;
          state.error = null;
        },
      )
      .addMatcher(
        (action): action is { type: string; payload?: string } =>
          /academicTerm\/(create|update|delete)\/rejected$/.test(action.type),
        (state, action) => {
          state.saving = false;
          state.error = action.payload ?? 'บันทึกไม่สำเร็จ';
        },
      );
  },
});

export const { clearAcademicTermError, clearCurrentAcademicTerm } = academicTermSlice.actions;

// --- Selectors --------------------------------------------------------------

export const selectAcademicTerms = (state: RootState) => state.academicTerm.items;
export const selectAcademicTermPage = (state: RootState) => state.academicTerm.page.items;
export const selectAcademicTermPageTotal = (state: RootState) => state.academicTerm.page.totalCount;
export const selectAcademicTermPageSummary = (state: RootState) => state.academicTerm.page.summary;
export const selectAcademicTermPageStatus = (state: RootState) => state.academicTerm.page.status;
export const selectAcademicTermPageError = (state: RootState) => state.academicTerm.page.error;
export const selectAcademicTermsStatus = (state: RootState) => state.academicTerm.status;
export const selectAcademicTermError = (state: RootState) => state.academicTerm.error;
export const selectAcademicTermSaving = (state: RootState) => state.academicTerm.saving;
export const selectCurrentAcademicTerm = (state: RootState) => state.academicTerm.current;
export const selectCurrentAcademicTermStatus = (state: RootState) => state.academicTerm.currentStatus;

export default academicTermSlice.reducer;

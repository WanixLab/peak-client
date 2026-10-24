import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import { ApiError } from '@/services/apiClient';
import * as academicGroupService from '@/services/academicGroupService';
import type {
  AcademicGroupDto,
  AcademicGroupMemberDto,
  AcademicGroupMemberListQuery,
  PaginationQuery,
} from '@/models';

/**
 * Academic group slice — read-only (list, detail, and members per course).
 * Permission groups live in `groupPermissionSlice` instead.
 */

export interface AcademicGroupState {
  items: AcademicGroupDto[];
  totalCount: number;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  current: AcademicGroupDto | null;
  currentStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  /** Members of `current` for one course (`fetchAcademicGroupMembers`). */
  members: AcademicGroupMemberDto[];
  membersTotalCount: number;
  membersStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: AcademicGroupState = {
  items: [],
  totalCount: 0,
  status: 'idle',
  current: null,
  currentStatus: 'idle',
  members: [],
  membersTotalCount: 0,
  membersStatus: 'idle',
  error: null,
};

function messageOf(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}

// --- Thunks -----------------------------------------------------------------

export const fetchAcademicGroups = createAsyncThunk<
  { items: AcademicGroupDto[]; totalCount: number },
  PaginationQuery | void,
  { rejectValue: string }
>('academicGroup/fetch', async (query, { rejectWithValue }) => {
  try {
    const paged = await academicGroupService.list({ page: 0, page_size: 200, ...query });
    return { items: paged.items, totalCount: paged.total_count };
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

export const fetchAcademicGroup = createAsyncThunk<AcademicGroupDto, string, { rejectValue: string }>(
  'academicGroup/fetchOne',
  async (id, { rejectWithValue }) => {
    try {
      return await academicGroupService.get(id);
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

export const fetchAcademicGroupMembers = createAsyncThunk<
  { items: AcademicGroupMemberDto[]; totalCount: number },
  { id: string; query: AcademicGroupMemberListQuery },
  { rejectValue: string }
>('academicGroup/fetchMembers', async ({ id, query }, { rejectWithValue }) => {
  try {
    const paged = await academicGroupService.members(id, { page: 0, page_size: 200, ...query });
    return { items: paged.items, totalCount: paged.total_count };
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

// --- Slice ------------------------------------------------------------------

const academicGroupSlice = createSlice({
  name: 'academicGroup',
  initialState,
  reducers: {
    clearAcademicGroupError(state) {
      state.error = null;
    },
    /** Drop the loaded group and its members when leaving its page. */
    clearCurrentAcademicGroup(state) {
      state.current = null;
      state.currentStatus = 'idle';
      state.members = [];
      state.membersTotalCount = 0;
      state.membersStatus = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAcademicGroups.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchAcademicGroups.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.items;
        state.totalCount = action.payload.totalCount;
      })
      .addCase(fetchAcademicGroups.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'โหลดรายการกลุ่มไม่สำเร็จ';
      })
      .addCase(fetchAcademicGroup.pending, (state) => {
        state.currentStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchAcademicGroup.fulfilled, (state, action) => {
        state.currentStatus = 'succeeded';
        state.current = action.payload;
      })
      .addCase(fetchAcademicGroup.rejected, (state, action) => {
        state.currentStatus = 'failed';
        state.current = null;
        state.error = action.payload ?? 'โหลดข้อมูลกลุ่มไม่สำเร็จ';
      })
      .addCase(fetchAcademicGroupMembers.pending, (state) => {
        state.membersStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchAcademicGroupMembers.fulfilled, (state, action) => {
        state.membersStatus = 'succeeded';
        state.members = action.payload.items;
        state.membersTotalCount = action.payload.totalCount;
      })
      .addCase(fetchAcademicGroupMembers.rejected, (state, action) => {
        state.membersStatus = 'failed';
        state.members = [];
        state.error = action.payload ?? 'โหลดสมาชิกกลุ่มไม่สำเร็จ';
      });
  },
});

export const { clearAcademicGroupError, clearCurrentAcademicGroup } = academicGroupSlice.actions;

// --- Selectors --------------------------------------------------------------

export const selectAcademicGroups = (state: RootState) => state.academicGroup.items;
export const selectAcademicGroupsTotalCount = (state: RootState) => state.academicGroup.totalCount;
export const selectAcademicGroupsStatus = (state: RootState) => state.academicGroup.status;
export const selectAcademicGroupError = (state: RootState) => state.academicGroup.error;
export const selectCurrentAcademicGroup = (state: RootState) => state.academicGroup.current;
export const selectCurrentAcademicGroupStatus = (state: RootState) => state.academicGroup.currentStatus;
export const selectAcademicGroupMembers = (state: RootState) => state.academicGroup.members;
export const selectAcademicGroupMembersStatus = (state: RootState) => state.academicGroup.membersStatus;

export default academicGroupSlice.reducer;

import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import { ApiError } from '@/services/apiClient';
import * as groupPermissionService from '@/services/groupPermissionService';
import * as organizationService from '@/services/organizationService';
import * as userService from '@/services/userService';
import type {
  CreateGroupPermissionInput,
  DepartmentDto,
  FacultyDto,
  GroupMenuNodeDto,
  GroupPermissionDto,
  GroupPermissionListItemDto,
  SystemUserDto,
  UpdateGroupPermissionInput,
} from '@/models';
import { toGroupPermissionListItem } from '@/models/groupPermission.model';

/**
 * Group-permission CRUD slice.
 *
 * Beyond the list itself it holds the **lookups** the add/edit form needs —
 * the menu catalog, every user, faculties and departments.
 * They're fetched together by `fetchGroupPermissionLookups` because a form is
 * unusable until all of them have arrived, and they change rarely enough that
 * one load per session is plenty.
 *
 * `status` tracks the list load, `saving` tracks create/update/delete so the
 * UI can disable its controls while a write is in flight.
 */

/** Reference data the add/edit form needs before it can render. */
export interface GroupPermissionLookups {
  menuCatalog: GroupMenuNodeDto[];
  users: SystemUserDto[];
  faculties: FacultyDto[];
  departments: DepartmentDto[];
}

export interface GroupPermissionState {
  items: GroupPermissionListItemDto[];
  totalCount: number;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  /** The group being edited (`fetchGroupPermission`). */
  current: GroupPermissionDto | null;
  /** `notFound` = API ตอบ 404 (กลุ่มถูกลบแล้ว / id ผิด) — แยกจากโหลดไม่สำเร็จ เพื่อให้หน้าแก้ไขบอกว่าไม่พบกลุ่ม */
  currentStatus: 'idle' | 'loading' | 'succeeded' | 'failed' | 'notFound';
  lookups: GroupPermissionLookups;
  lookupsStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
  saving: boolean;
}

const emptyLookups: GroupPermissionLookups = {
  menuCatalog: [],
  users: [],
  faculties: [],
  departments: [],
};

const initialState: GroupPermissionState = {
  items: [],
  totalCount: 0,
  status: 'idle',
  current: null,
  currentStatus: 'idle',
  lookups: emptyLookups,
  lookupsStatus: 'idle',
  error: null,
  saving: false,
};

function messageOf(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}

// --- Thunks -----------------------------------------------------------------

export const fetchGroupPermissions = createAsyncThunk<
  { items: GroupPermissionListItemDto[]; totalCount: number },
  { page: number; pageSize: number; keyword?: string; statusCode?: string; sortField?: string; sortDir?: 'asc' | 'desc' },
  { rejectValue: string }
>('groupPermission/fetch', async (arg, { rejectWithValue }) => {
  try {
    const paged = await groupPermissionService.list({
      page: arg.page,
      page_size: arg.pageSize,
      keyword: arg.keyword || undefined,
      status_code: arg.statusCode || undefined,
      sort_field: arg.sortField,
      sort_dir: arg.sortDir,
    });
    return { items: paged.items, totalCount: paged.total_count };
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

const GROUP_NOT_FOUND = 'GROUP_NOT_FOUND';

export const fetchGroupPermission = createAsyncThunk<
  GroupPermissionDto,
  string,
  { rejectValue: string }
>('groupPermission/fetchOne', async (id, { rejectWithValue }) => {
  try {
    return await groupPermissionService.get(id);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return rejectWithValue(GROUP_NOT_FOUND);
    return rejectWithValue(messageOf(err));
  }
});

/** Menu catalog + users + faculties + departments, in parallel. */
export const fetchGroupPermissionLookups = createAsyncThunk<
  GroupPermissionLookups,
  void,
  { rejectValue: string }
>('groupPermission/fetchLookups', async (_, { rejectWithValue }) => {
  try {
    const [menuCatalog, users, faculties, departments] = await Promise.all([
      groupPermissionService.availableMenus(),
      userService.listAll(),
      organizationService.listFaculties(),
      organizationService.listDepartments(),
    ]);
    return { menuCatalog, users, faculties, departments };
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

export const createGroupPermission = createAsyncThunk<
  GroupPermissionDto,
  CreateGroupPermissionInput,
  { rejectValue: string }
>('groupPermission/create', async (input, { rejectWithValue }) => {
  try {
    return await groupPermissionService.create(input);
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

export const updateGroupPermission = createAsyncThunk<
  GroupPermissionDto,
  { id: string; input: UpdateGroupPermissionInput },
  { rejectValue: string }
>('groupPermission/update', async ({ id, input }, { rejectWithValue }) => {
  try {
    return await groupPermissionService.update(id, input);
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

export const deleteGroupPermission = createAsyncThunk<string, string, { rejectValue: string }>(
  'groupPermission/delete',
  async (id, { rejectWithValue }) => {
    try {
      await groupPermissionService.remove(id);
      return id;
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

// --- Slice ------------------------------------------------------------------

const groupPermissionSlice = createSlice({
  name: 'groupPermission',
  initialState,
  reducers: {
    clearGroupPermissionError(state) {
      state.error = null;
    },
    /** Drop the loaded group when leaving the edit page. */
    clearCurrentGroupPermission(state) {
      state.current = null;
      state.currentStatus = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      // List
      .addCase(fetchGroupPermissions.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchGroupPermissions.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.items;
        state.totalCount = action.payload.totalCount;
      })
      .addCase(fetchGroupPermissions.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'โหลดรายการกลุ่มสิทธิ์ไม่สำเร็จ';
      })
      // One group (edit page)
      .addCase(fetchGroupPermission.pending, (state) => {
        state.currentStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchGroupPermission.fulfilled, (state, action) => {
        state.currentStatus = 'succeeded';
        state.current = action.payload;
      })
      .addCase(fetchGroupPermission.rejected, (state, action) => {
        const notFound = action.payload === GROUP_NOT_FOUND;
        state.currentStatus = notFound ? 'notFound' : 'failed';
        state.current = null;
        state.error = notFound ? null : action.payload ?? 'โหลดกลุ่มสิทธิ์ไม่สำเร็จ';
      })
      // Lookups
      .addCase(fetchGroupPermissionLookups.pending, (state) => {
        state.lookupsStatus = 'loading';
      })
      .addCase(fetchGroupPermissionLookups.fulfilled, (state, action) => {
        state.lookupsStatus = 'succeeded';
        state.lookups = action.payload;
      })
      .addCase(fetchGroupPermissionLookups.rejected, (state, action) => {
        state.lookupsStatus = 'failed';
        state.error = action.payload ?? 'โหลดข้อมูลประกอบฟอร์มไม่สำเร็จ';
      })
      // Create
      .addCase(createGroupPermission.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(toGroupPermissionListItem(action.payload));
        state.totalCount += 1;
      })
      // Update
      .addCase(updateGroupPermission.fulfilled, (state, action) => {
        state.saving = false;
        const i = state.items.findIndex((g) => g.id === action.payload.id);
        if (i !== -1) state.items[i] = toGroupPermissionListItem(action.payload);
        if (state.current?.id === action.payload.id) state.current = action.payload;
      })
      // Delete
      .addCase(deleteGroupPermission.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter((g) => g.id !== action.payload);
        state.totalCount = Math.max(0, state.totalCount - 1);
      })
      // Shared pending/rejected for the three write operations.
      .addMatcher(
        (action) => /groupPermission\/(create|update|delete)\/pending$/.test(action.type),
        (state) => {
          state.saving = true;
          state.error = null;
        },
      )
      .addMatcher(
        (action): action is { type: string; payload?: string } =>
          /groupPermission\/(create|update|delete)\/rejected$/.test(action.type),
        (state, action) => {
          state.saving = false;
          state.error = action.payload ?? 'บันทึกไม่สำเร็จ';
        },
      );
  },
});

export const { clearGroupPermissionError, clearCurrentGroupPermission } =
  groupPermissionSlice.actions;

// --- Selectors --------------------------------------------------------------

export const selectGroupPermissions = (state: RootState) => state.groupPermission.items;
export const selectGroupPermissionsStatus = (state: RootState) => state.groupPermission.status;
export const selectGroupPermissionsTotal = (state: RootState) => state.groupPermission.totalCount;
export const selectGroupPermissionError = (state: RootState) => state.groupPermission.error;
export const selectGroupPermissionSaving = (state: RootState) => state.groupPermission.saving;
export const selectCurrentGroupPermission = (state: RootState) => state.groupPermission.current;
export const selectCurrentGroupPermissionStatus = (state: RootState) =>
  state.groupPermission.currentStatus;
export const selectGroupPermissionLookups = (state: RootState) => state.groupPermission.lookups;
export const selectGroupPermissionLookupsStatus = (state: RootState) =>
  state.groupPermission.lookupsStatus;

export default groupPermissionSlice.reducer;

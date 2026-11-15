import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import { ApiError } from '@/services/apiClient';
import * as organizationService from '@/services/organizationService';
import type {
  CreateDepartmentInput,
  CreateFacultyInput,
  DepartmentDto,
  FacultyDepartmentDto,
  FacultyDto,
  FacultyWithDepartmentsDto,
  OrganizationSummaryDto,
  UpdateDepartmentInput,
  UpdateFacultyInput,
} from '@/models';

/**
 * Organization CRUD slice — faculties and their departments.
 *
 * Loads as one tree from `GET /faculties/with-departments`
 * (`fetchFacultiesWithDepartments`). `departments` is [] for a faculty
 * that has none, and writes keep that rule. Flat `selectFaculties` /
 * `selectDepartments` are derived from the tree for forms and validation.
 * The backend refuses to delete a faculty that still has active departments,
 * so no cascade is needed here.
 *
 * `summary` holds the student/course counts (`GET /faculties/with-departments/summary`),
 * loaded separately with `fetchOrganizationSummary` so a slow count never
 * holds back the tree.
 */

export interface OrganizationState {
  items: FacultyWithDepartmentsDto[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
  saving: boolean;
  summary: OrganizationSummaryDto | null;
  summaryStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  summaryError: string | null;
}

const initialState: OrganizationState = {
  items: [],
  status: 'idle',
  error: null,
  saving: false,
  summary: null,
  summaryStatus: 'idle',
  summaryError: null,
};

function messageOf(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}

/** A department as it sits under its faculty in the tree. */
function toFacultyDepartment(department: DepartmentDto): FacultyDepartmentDto {
  const { id, code, name, description, is_active, created_by, created_at, updated_by, updated_at } = department;
  return { id, code, name, description, is_active, created_by, created_at, updated_by, updated_at };
}

/** Remove a department from every faculty. */
function detachDepartment(items: FacultyWithDepartmentsDto[], id: string) {
  for (const faculty of items) {
    faculty.departments = faculty.departments.filter((d) => d.id !== id);
  }
}

/** Put a department at the top of its faculty (newest first, like the backend). */
function attachDepartment(items: FacultyWithDepartmentsDto[], department: DepartmentDto) {
  const faculty = items.find((f) => f.id === department.faculty.id);
  if (faculty) faculty.departments = [toFacultyDepartment(department), ...faculty.departments];
}

// --- Thunks -----------------------------------------------------------------

/** GET /faculties/with-departments — the whole tree in one request. */
export const fetchFacultiesWithDepartments = createAsyncThunk<
  FacultyWithDepartmentsDto[],
  void,
  { rejectValue: string }
>('organization/fetch', async (_, { rejectWithValue }) => {
  try {
    return await organizationService.listFacultiesWithDepartments();
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

/** GET /faculties/with-departments/summary — student/course totals, overall and per department. */
export const fetchOrganizationSummary = createAsyncThunk<
  OrganizationSummaryDto,
  void,
  { rejectValue: string }
>('organization/fetchSummary', async (_, { rejectWithValue }) => {
  try {
    return await organizationService.summary();
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

export const createFaculty = createAsyncThunk<FacultyDto, CreateFacultyInput, { rejectValue: string }>(
  'organization/createFaculty',
  async (input, { rejectWithValue }) => {
    try {
      return await organizationService.createFaculty(input);
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

export const updateFaculty = createAsyncThunk<
  FacultyDto,
  { id: string; input: UpdateFacultyInput },
  { rejectValue: string }
>('organization/updateFaculty', async ({ id, input }, { rejectWithValue }) => {
  try {
    return await organizationService.updateFaculty(id, input);
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

export const deleteFaculty = createAsyncThunk<string, string, { rejectValue: string }>(
  'organization/deleteFaculty',
  async (id, { rejectWithValue }) => {
    try {
      await organizationService.removeFaculty(id);
      return id;
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

export const createDepartment = createAsyncThunk<
  DepartmentDto,
  CreateDepartmentInput,
  { rejectValue: string }
>('organization/createDepartment', async (input, { rejectWithValue }) => {
  try {
    return await organizationService.createDepartment(input);
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

export const updateDepartment = createAsyncThunk<
  DepartmentDto,
  { id: string; input: UpdateDepartmentInput },
  { rejectValue: string }
>('organization/updateDepartment', async ({ id, input }, { rejectWithValue }) => {
  try {
    return await organizationService.updateDepartment(id, input);
  } catch (err) {
    return rejectWithValue(messageOf(err));
  }
});

export const deleteDepartment = createAsyncThunk<string, string, { rejectValue: string }>(
  'organization/deleteDepartment',
  async (id, { rejectWithValue }) => {
    try {
      await organizationService.removeDepartment(id);
      return id;
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

// --- Slice ------------------------------------------------------------------

const WRITE = /organization\/(create|update|delete)(Faculty|Department)\//;

const organizationSlice = createSlice({
  name: 'organization',
  initialState,
  reducers: {
    clearOrganizationError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // List
      .addCase(fetchFacultiesWithDepartments.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchFacultiesWithDepartments.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchFacultiesWithDepartments.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'โหลดข้อมูลคณะ / ภาควิชาไม่สำเร็จ';
      })
      // Summary counts
      .addCase(fetchOrganizationSummary.pending, (state) => {
        state.summaryStatus = 'loading';
      })
      .addCase(fetchOrganizationSummary.fulfilled, (state, action) => {
        state.summaryStatus = 'succeeded';
        state.summary = action.payload;
        state.summaryError = null;
      })
      .addCase(fetchOrganizationSummary.rejected, (state, action) => {
        state.summaryStatus = 'failed';
        state.summaryError = action.payload ?? 'โหลดยอดสรุปไม่สำเร็จ';
      })
      // Faculties
      .addCase(createFaculty.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift({ ...action.payload, departments: [] });
      })
      .addCase(updateFaculty.fulfilled, (state, action) => {
        state.saving = false;
        const i = state.items.findIndex((f) => f.id === action.payload.id);
        if (i !== -1) state.items[i] = { ...action.payload, departments: state.items[i].departments };
      })
      .addCase(deleteFaculty.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter((f) => f.id !== action.payload);
      })
      // Departments
      .addCase(createDepartment.fulfilled, (state, action) => {
        state.saving = false;
        attachDepartment(state.items, action.payload);
      })
      .addCase(updateDepartment.fulfilled, (state, action) => {
        state.saving = false;
        const department = action.payload;
        const faculty = state.items.find((f) => f.id === department.faculty.id);
        const i = faculty?.departments.findIndex((d) => d.id === department.id) ?? -1;
        if (faculty && i !== -1) {
          faculty.departments[i] = toFacultyDepartment(department);
        } else {
          // Moved to another faculty.
          detachDepartment(state.items, department.id);
          attachDepartment(state.items, department);
        }
      })
      .addCase(deleteDepartment.fulfilled, (state, action) => {
        state.saving = false;
        detachDepartment(state.items, action.payload);
      })
      // Shared pending/rejected for every write operation.
      .addMatcher(
        (action) => WRITE.test(action.type) && action.type.endsWith('/pending'),
        (state) => {
          state.saving = true;
          state.error = null;
        },
      )
      .addMatcher(
        (action): action is { type: string; payload?: string } =>
          WRITE.test(action.type) && action.type.endsWith('/rejected'),
        (state, action) => {
          state.saving = false;
          state.error = action.payload ?? 'บันทึกไม่สำเร็จ';
        },
      );
  },
});

export const { clearOrganizationError } = organizationSlice.actions;

// --- Selectors --------------------------------------------------------------

export const selectFacultiesWithDepartments = (state: RootState) => state.organization.items;
export const selectFaculties = createSelector(
  [selectFacultiesWithDepartments],
  (items): FacultyDto[] =>
    items.map(({ id, code, name, description, is_active, created_by, created_at, updated_by, updated_at }) => ({
      id, code, name, description, is_active, created_by, created_at, updated_by, updated_at,
    })),
);
/** Flat departments, each with its faculty inline — the shape of `GET /departments`. */
export const selectDepartments = createSelector(
  [selectFacultiesWithDepartments],
  (items): DepartmentDto[] =>
    items.flatMap((faculty) =>
      faculty.departments.map((department) => ({
        ...department,
        faculty: { id: faculty.id, code: faculty.code, name: faculty.name },
      })),
    ),
);
export const selectOrganizationStatus = (state: RootState) => state.organization.status;
export const selectOrganizationError = (state: RootState) => state.organization.error;
export const selectOrganizationSaving = (state: RootState) => state.organization.saving;
export const selectOrganizationSummary = (state: RootState) => state.organization.summary;
export const selectOrganizationSummaryError = (state: RootState) => state.organization.summaryError;

export default organizationSlice.reducer;

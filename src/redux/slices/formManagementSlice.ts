import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import { ApiError } from '@/services/apiClient';
import * as formManagementService from '@/services/formManagementService';
import * as organizationService from '@/services/organizationService';
import * as statusService from '@/services/statusService';
import type {
  CreateCompleteFormInput,
  CreateCompleteFormResult,
  DepartmentDto,
  FormBuilderMetadataDto,
  FormCategoryDto,
  FormDto,
  FormListQuery,
  FormListResult,
  FormListSummaryDto,
  FormTagDto,
  FormVersionDetailDto,
  StatusDto,
  UpdateCompleteFormInput,
  UpdateCompleteFormResult,
} from '@/models';

export interface FormBuilderLookups {
  metadata: FormBuilderMetadataDto | null;
  categories: FormCategoryDto[];
  tags: FormTagDto[];
  departments: DepartmentDto[];
  statuses: StatusDto[];
}

export interface FormManagementState {
  lookups: FormBuilderLookups;
  lookupsStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  saving: boolean;
  created: CreateCompleteFormResult | null;
  error: string | null;
  forms: FormDto[];
  formsTotal: number;
  formsStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  formsError: string | null;
  formsSummary: FormListSummaryDto | null;
  summaryStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  selectedForm: FormDto | null;
  detailStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  selectedVersion: FormVersionDetailDto | null;
  versionDetailStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
}

const initialState: FormManagementState = {
  lookups: {
    metadata: null,
    categories: [],
    tags: [],
    departments: [],
    statuses: [],
  },
  lookupsStatus: 'idle',
  saving: false,
  created: null,
  error: null,
  forms: [],
  formsTotal: 0,
  formsStatus: 'idle',
  formsError: null,
  formsSummary: null,
  summaryStatus: 'idle',
  selectedForm: null,
  detailStatus: 'idle',
  selectedVersion: null,
  versionDetailStatus: 'idle',
};

function messageOf(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ';
}

export const fetchFormBuilderLookups = createAsyncThunk<
  FormBuilderLookups,
  void,
  { rejectValue: string }
>('formManagement/fetchBuilderLookups', async (_, { rejectWithValue }) => {
  try {
    const [metadata, categories, tags, departments, statuses] = await Promise.all([
      formManagementService.getBuilderMetadata(),
      formManagementService.listCategories(),
      formManagementService.listTags(),
      organizationService.listDepartments(),
      statusService.list(),
    ]);
    return { metadata, categories, tags, departments, statuses };
  } catch (error) {
    return rejectWithValue(messageOf(error));
  }
});

export const createFormWithSchema = createAsyncThunk<
  CreateCompleteFormResult,
  CreateCompleteFormInput,
  { rejectValue: string }
>('formManagement/createWithSchema', async (input, { rejectWithValue }) => {
  try {
    return await formManagementService.createCompleteForm(input);
  } catch (error) {
    return rejectWithValue(messageOf(error));
  }
});

export const updateFormWithSchema = createAsyncThunk<
  UpdateCompleteFormResult,
  UpdateCompleteFormInput,
  { rejectValue: string }
>('formManagement/updateWithSchema', async (input, { rejectWithValue }) => {
  try {
    return await formManagementService.updateCompleteForm(input);
  } catch (error) {
    return rejectWithValue(messageOf(error));
  }
});

export const fetchForms = createAsyncThunk<
  FormListResult,
  FormListQuery,
  { rejectValue: string }
>('formManagement/fetchForms', async (query, { rejectWithValue }) => {
  try {
    return await formManagementService.listForms(query);
  } catch (error) {
    return rejectWithValue(messageOf(error));
  }
});

export const fetchFormsSummary = createAsyncThunk<
  FormListSummaryDto,
  void,
  { rejectValue: string }
>('formManagement/fetchFormsSummary', async (_, { rejectWithValue }) => {
  try {
    return await formManagementService.getFormSummary();
  } catch (error) {
    return rejectWithValue(messageOf(error));
  }
});

export const fetchFormDetails = createAsyncThunk<
  FormDto,
  string,
  { rejectValue: string }
>('formManagement/fetchFormDetails', async (id, { rejectWithValue }) => {
  try {
    return await formManagementService.getForm(id);
  } catch (error) {
    return rejectWithValue(messageOf(error));
  }
});

export const fetchFormVersionDetails = createAsyncThunk<
  FormVersionDetailDto,
  string,
  { rejectValue: string }
>('formManagement/fetchFormVersionDetails', async (id, { rejectWithValue }) => {
  try {
    return await formManagementService.getFormVersion(id);
  } catch (error) {
    return rejectWithValue(messageOf(error));
  }
});

const formManagementSlice = createSlice({
  name: 'formManagement',
  initialState,
  reducers: {
    clearFormManagementError(state) {
      state.error = null;
    },
    clearCreatedForm(state) {
      state.created = null;
    },
    clearSelectedForm(state) {
      state.selectedForm = null;
      state.detailStatus = 'idle';
      state.selectedVersion = null;
      state.versionDetailStatus = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFormBuilderLookups.pending, (state) => {
        state.lookupsStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchFormBuilderLookups.fulfilled, (state, action) => {
        state.lookupsStatus = 'succeeded';
        state.lookups = action.payload;
      })
      .addCase(fetchFormBuilderLookups.rejected, (state, action) => {
        state.lookupsStatus = 'failed';
        state.error = action.payload ?? 'โหลดข้อมูลสำหรับสร้างฟอร์มไม่สำเร็จ';
      })
      .addCase(createFormWithSchema.pending, (state) => {
        state.saving = true;
        state.created = null;
        state.error = null;
      })
      .addCase(createFormWithSchema.fulfilled, (state, action) => {
        state.saving = false;
        state.created = action.payload;
      })
      .addCase(createFormWithSchema.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload ?? 'สร้างฟอร์มไม่สำเร็จ';
      })
      .addCase(updateFormWithSchema.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateFormWithSchema.fulfilled, (state, action) => {
        state.saving = false;
        state.selectedForm = action.payload.form;
        state.selectedVersion = action.payload.version;
      })
      .addCase(updateFormWithSchema.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload ?? 'แก้ไขฟอร์มไม่สำเร็จ';
      })
      .addCase(fetchForms.pending, (state) => {
        state.formsStatus = 'loading';
        state.formsError = null;
      })
      .addCase(fetchForms.fulfilled, (state, action) => {
        state.formsStatus = 'succeeded';
        state.forms = action.payload.items;
        state.formsTotal = action.payload.total_count;
      })
      .addCase(fetchForms.rejected, (state, action) => {
        state.formsStatus = 'failed';
        state.formsError = action.payload ?? 'โหลดรายการแบบฟอร์มไม่สำเร็จ';
      })
      .addCase(fetchFormsSummary.pending, (state) => {
        state.summaryStatus = 'loading';
      })
      .addCase(fetchFormsSummary.fulfilled, (state, action) => {
        state.summaryStatus = 'succeeded';
        state.formsSummary = action.payload;
      })
      .addCase(fetchFormsSummary.rejected, (state, action) => {
        state.summaryStatus = 'failed';
        state.formsError = action.payload ?? 'โหลดภาพรวมแบบฟอร์มไม่สำเร็จ';
      })
      .addCase(fetchFormDetails.pending, (state) => {
        state.detailStatus = 'loading';
        state.selectedForm = null;
      })
      .addCase(fetchFormDetails.fulfilled, (state, action) => {
        state.detailStatus = 'succeeded';
        state.selectedForm = action.payload;
      })
      .addCase(fetchFormDetails.rejected, (state, action) => {
        state.detailStatus = 'failed';
        state.formsError = action.payload ?? 'โหลดรายละเอียดแบบฟอร์มไม่สำเร็จ';
      })
      .addCase(fetchFormVersionDetails.pending, (state) => {
        state.versionDetailStatus = 'loading';
        state.selectedVersion = null;
      })
      .addCase(fetchFormVersionDetails.fulfilled, (state, action) => {
        state.versionDetailStatus = 'succeeded';
        state.selectedVersion = action.payload;
      })
      .addCase(fetchFormVersionDetails.rejected, (state, action) => {
        state.versionDetailStatus = 'failed';
        state.formsError = action.payload ?? 'โหลดตัวอย่างแบบฟอร์มไม่สำเร็จ';
      });
  },
});

export const { clearFormManagementError, clearCreatedForm, clearSelectedForm } =
  formManagementSlice.actions;

export const selectFormBuilderLookups = (state: RootState) =>
  state.formManagement.lookups;
export const selectFormBuilderLookupsStatus = (state: RootState) =>
  state.formManagement.lookupsStatus;
export const selectFormSaving = (state: RootState) => state.formManagement.saving;
export const selectCreatedForm = (state: RootState) => state.formManagement.created;
export const selectFormManagementError = (state: RootState) =>
  state.formManagement.error;
export const selectForms = (state: RootState) => state.formManagement.forms;
export const selectFormsTotal = (state: RootState) => state.formManagement.formsTotal;
export const selectFormsStatus = (state: RootState) => state.formManagement.formsStatus;
export const selectFormsError = (state: RootState) => state.formManagement.formsError;
export const selectFormsSummary = (state: RootState) => state.formManagement.formsSummary;
export const selectFormsSummaryStatus = (state: RootState) => state.formManagement.summaryStatus;
export const selectSelectedForm = (state: RootState) => state.formManagement.selectedForm;
export const selectFormDetailStatus = (state: RootState) => state.formManagement.detailStatus;
export const selectSelectedFormVersion = (state: RootState) => state.formManagement.selectedVersion;
export const selectFormVersionDetailStatus = (state: RootState) => state.formManagement.versionDetailStatus;

export default formManagementSlice.reducer;

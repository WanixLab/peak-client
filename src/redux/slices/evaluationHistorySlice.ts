import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import * as evaluationHistoryService from '@/services/evaluationHistoryService';
import type { EvaluationHistoryItemDto, EvaluationHistoryQuery, EvaluationHistorySummary } from '@/models';
import { errorMessage } from '@/utils/errorMessage';

/**
 * Evaluation-history slice — one server-paginated page of submitted
 * evaluations plus the summary counts for the current filters.
 */

export interface EvaluationHistoryState {
  items: EvaluationHistoryItemDto[];
  totalCount: number;
  summary: EvaluationHistorySummary;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const EMPTY_SUMMARY: EvaluationHistorySummary = { total: 0, assignments: 0, targets: 0, evaluators: 0 };

const initialState: EvaluationHistoryState = {
  items: [],
  totalCount: 0,
  summary: EMPTY_SUMMARY,
  status: 'idle',
  error: null,
};

export const fetchEvaluationHistory = createAsyncThunk<
  { items: EvaluationHistoryItemDto[]; totalCount: number; summary: EvaluationHistorySummary },
  EvaluationHistoryQuery,
  { rejectValue: string }
>('evaluationHistory/fetch', async (query, { rejectWithValue }) => {
  try {
    const result = await evaluationHistoryService.list(query);
    return { items: result.items, totalCount: result.total_count, summary: result.summary };
  } catch (err) {
    return rejectWithValue(errorMessage(err, 'โหลดประวัติการประเมินไม่สำเร็จ'));
  }
});

const evaluationHistorySlice = createSlice({
  name: 'evaluationHistory',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchEvaluationHistory.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchEvaluationHistory.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.items;
        state.totalCount = action.payload.totalCount;
        state.summary = action.payload.summary;
      })
      .addCase(fetchEvaluationHistory.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'โหลดประวัติการประเมินไม่สำเร็จ';
      });
  },
});

// --- Selectors --------------------------------------------------------------

export const selectEvaluationHistory = (state: RootState) => state.evaluationHistory.items;
export const selectEvaluationHistoryTotal = (state: RootState) => state.evaluationHistory.totalCount;
export const selectEvaluationHistorySummary = (state: RootState) => state.evaluationHistory.summary;
export const selectEvaluationHistoryStatus = (state: RootState) => state.evaluationHistory.status;
export const selectEvaluationHistoryError = (state: RootState) => state.evaluationHistory.error;

export default evaluationHistorySlice.reducer;

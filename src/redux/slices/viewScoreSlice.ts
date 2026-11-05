import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import { ApiError } from '@/services/apiClient';
import * as viewScoreService from '@/services/viewScoreService';
import type { ViewScoreResultsDto } from '@/services/viewScoreService';
import type { EvaluationSeriesDto, ScoreExportDto, SeriesTargetScoreDto, ViewScoreDetailDto, ViewScoreSummaryDto, ViewScoreSummaryQuery, ViewScoresDto } from '@/models';

/**
 * View-scores slice — every evaluated target, plus per-question answers
 * loaded on demand by the detail dialog (cached by `assignment_targets.id`),
 * and the per-evaluator rows of the export page.
 */

export interface ViewScoreState {
  items: ViewScoresDto['items'];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
  details: Record<string, ViewScoreDetailDto>;
  detailStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  detailError: string | null;
  exportItems: ScoreExportDto['items'];
  exportStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  exportError: string | null;
  summary: ViewScoreSummaryDto | null;
  summaryStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  summaryError: string | null;
  /** Latest summary request — older responses are ignored when filters change quickly. */
  summaryRequestId: string | null;
  /**
   * Last responses of the score/view-scores page, kept while the app stays open —
   * coming back to the page shows them at once, then refreshes in the background.
   * Keyed by the request (filters / page / sort).
   */
  pageCache: {
    summaries: Record<string, ViewScoreSummaryDto>;
    results: Record<string, ViewScoreResultsDto>;
    series: EvaluationSeriesDto[] | null;
    seriesScores: Record<string, SeriesTargetScoreDto[]>;
  };
}

const initialState: ViewScoreState = {
  items: [],
  status: 'idle',
  error: null,
  details: {},
  detailStatus: 'idle',
  detailError: null,
  exportItems: [],
  exportStatus: 'idle',
  exportError: null,
  summary: null,
  summaryStatus: 'idle',
  summaryError: null,
  summaryRequestId: null,
  pageCache: { summaries: {}, results: {}, series: null, seriesScores: {} },
};

function messageOf(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}

// --- Thunks -----------------------------------------------------------------

export const fetchViewScores = createAsyncThunk<ViewScoresDto, void, { rejectValue: string }>(
  'viewScore/fetch',
  async (_, { rejectWithValue }) => {
    try {
      return await viewScoreService.list();
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

/** Questions and answers of one target; skipped when already cached. */
export const fetchViewScoreDetail = createAsyncThunk<
  ViewScoreDetailDto,
  string,
  { state: RootState; rejectValue: string }
>(
  'viewScore/fetchDetail',
  async (targetId, { rejectWithValue }) => {
    try {
      return await viewScoreService.getDetail(targetId);
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
  { condition: (targetId, { getState }) => !getState().viewScore.details[targetId] },
);

/** KPIs and chart data for the current filters — computed by the server. */
export const fetchViewScoreSummary = createAsyncThunk<ViewScoreSummaryDto, ViewScoreSummaryQuery, { rejectValue: string }>(
  'viewScore/fetchSummary',
  async (query, { rejectWithValue }) => {
    try {
      return await viewScoreService.getSummary(query);
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

export const fetchScoreExport = createAsyncThunk<ScoreExportDto, void, { rejectValue: string }>(
  'viewScore/fetchExport',
  async (_, { rejectWithValue }) => {
    try {
      return await viewScoreService.exportRows();
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

// --- Slice ------------------------------------------------------------------

/** `state.pageCache`, created first if the state predates it (store kept across a Fast Refresh). */
const pageCacheOf = (state: ViewScoreState) =>
  (state.pageCache ??= { summaries: {}, results: {}, series: null, seriesScores: {} });

const viewScoreSlice = createSlice({
  name: 'viewScore',
  initialState,
  reducers: {
    cacheSummary(state, action: PayloadAction<{ key: string; data: ViewScoreSummaryDto }>) {
      pageCacheOf(state).summaries[action.payload.key] = action.payload.data;
    },
    cacheResults(state, action: PayloadAction<{ key: string; data: ViewScoreResultsDto }>) {
      pageCacheOf(state).results[action.payload.key] = action.payload.data;
    },
    cacheSeries(state, action: PayloadAction<EvaluationSeriesDto[]>) {
      pageCacheOf(state).series = action.payload;
    },
    cacheSeriesScores(state, action: PayloadAction<{ id: string; items: SeriesTargetScoreDto[] }>) {
      pageCacheOf(state).seriesScores[action.payload.id] = action.payload.items;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchViewScores.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchViewScores.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.items;
        // answers may have changed since they were cached
        state.details = {};
      })
      .addCase(fetchViewScores.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'โหลดผลการประเมินไม่สำเร็จ';
      })
      .addCase(fetchViewScoreDetail.pending, (state) => {
        state.detailStatus = 'loading';
        state.detailError = null;
      })
      .addCase(fetchViewScoreDetail.fulfilled, (state, action) => {
        state.detailStatus = 'succeeded';
        state.details[action.payload.target_id] = action.payload;
      })
      .addCase(fetchViewScoreDetail.rejected, (state, action) => {
        state.detailStatus = 'failed';
        state.detailError = action.payload ?? 'โหลดคำตอบรายข้อไม่สำเร็จ';
      })
      .addCase(fetchScoreExport.pending, (state) => {
        state.exportStatus = 'loading';
        state.exportError = null;
      })
      .addCase(fetchScoreExport.fulfilled, (state, action) => {
        state.exportStatus = 'succeeded';
        state.exportItems = action.payload.items;
      })
      .addCase(fetchScoreExport.rejected, (state, action) => {
        state.exportStatus = 'failed';
        state.exportError = action.payload ?? 'โหลดข้อมูลรายงานไม่สำเร็จ';
      })
      .addCase(fetchViewScoreSummary.pending, (state, action) => {
        state.summaryStatus = 'loading';
        state.summaryError = null;
        state.summaryRequestId = action.meta.requestId;
      })
      .addCase(fetchViewScoreSummary.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.summaryRequestId) return;
        state.summaryStatus = 'succeeded';
        state.summary = action.payload;
      })
      .addCase(fetchViewScoreSummary.rejected, (state, action) => {
        if (action.meta.requestId !== state.summaryRequestId) return;
        state.summaryStatus = 'failed';
        state.summaryError = action.payload ?? 'โหลดข้อมูลสรุปไม่สำเร็จ';
      });
  },
});

// --- Selectors --------------------------------------------------------------

export const selectViewScores = (state: RootState) => state.viewScore.items;
export const selectViewScoresStatus = (state: RootState) => state.viewScore.status;
export const selectViewScoreError = (state: RootState) => state.viewScore.error;
export const selectViewScoreDetails = (state: RootState) => state.viewScore.details;
export const selectViewScoreDetailStatus = (state: RootState) => state.viewScore.detailStatus;
export const selectViewScoreDetailError = (state: RootState) => state.viewScore.detailError;
export const selectViewScoreSummary = (state: RootState) => state.viewScore.summary;
export const selectViewScoreSummaryError = (state: RootState) => state.viewScore.summaryError;
export const selectScoreExport = (state: RootState) => state.viewScore.exportItems;
export const selectScoreExportStatus = (state: RootState) => state.viewScore.exportStatus;
export const selectScoreExportError = (state: RootState) => state.viewScore.exportError;

const EMPTY_PAGE_CACHE: ViewScoreState['pageCache'] = { summaries: {}, results: {}, series: null, seriesScores: {} };
/**
 * Falls back to an empty cache when the store predates `pageCache` (a store
 * kept across a Fast Refresh in dev) — the page must not crash on it.
 */
export const selectViewScorePageCache = (state: RootState) => state.viewScore.pageCache ?? EMPTY_PAGE_CACHE;

export const { cacheSummary, cacheResults, cacheSeries, cacheSeriesScores } = viewScoreSlice.actions;

export default viewScoreSlice.reducer;

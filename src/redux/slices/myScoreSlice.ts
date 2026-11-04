import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import { ApiError } from '@/services/apiClient';
import * as myScoreService from '@/services/myScoreService';
import type { MyScoresDto } from '@/models';

/**
 * My-scores slice — results of the signed-in user and their groups.
 *
 * Holds the raw DTO; the page adapts it with `toMyScoreReport`.
 */

export interface MyScoreState {
  data: MyScoresDto;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: MyScoreState = {
  data: { targets: [], items: [] },
  status: 'idle',
  error: null,
};

function messageOf(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}

// --- Thunks -----------------------------------------------------------------

export const fetchMyScores = createAsyncThunk<MyScoresDto, void, { rejectValue: string }>(
  'myScore/fetch',
  async (_, { rejectWithValue }) => {
    try {
      return await myScoreService.getMine();
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

// --- Slice ------------------------------------------------------------------

const myScoreSlice = createSlice({
  name: 'myScore',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyScores.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchMyScores.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.data = action.payload;
      })
      .addCase(fetchMyScores.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'โหลดผลการประเมินไม่สำเร็จ';
      });
  },
});

// --- Selectors --------------------------------------------------------------

export const selectMyScores = (state: RootState) => state.myScore.data;
export const selectMyScoresStatus = (state: RootState) => state.myScore.status;
export const selectMyScoreError = (state: RootState) => state.myScore.error;

export default myScoreSlice.reducer;

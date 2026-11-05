import { combineReducers } from '@reduxjs/toolkit';
import academicTermReducer from './slices/academicTermSlice';
import authReducer from './slices/authSlice';
import courseReducer from './slices/courseSlice';
import evaluationHistoryReducer from './slices/evaluationHistorySlice';
import formManagementReducer from './slices/formManagementSlice';
import groupReducer from './slices/groupSlice';
import groupPermissionReducer from './slices/groupPermissionSlice';
import myScoreReducer from './slices/myScoreSlice';
import organizationReducer from './slices/organizationSlice';
import studentReducer from './slices/studentSlice';
import uiReducer from './slices/uiSlice';
import usersReducer from './slices/usersSlice';
import viewScoreReducer from './slices/viewScoreSlice';

/**
 * Root reducer — the single place to register a slice.
 *
 * Add a new feature by importing its reducer and adding one line here; the
 * store factory in `store.ts` stays untouched. Keeping this separate from the
 * store also lets tools (and tests) build the reducer tree without spinning up
 * a full store.
 */
export const rootReducer = combineReducers({
  academicTerm: academicTermReducer,
  auth: authReducer,
  course: courseReducer,
  evaluationHistory: evaluationHistoryReducer,
  formManagement: formManagementReducer,
  group: groupReducer,
  groupPermission: groupPermissionReducer,
  myScore: myScoreReducer,
  organization: organizationReducer,
  student: studentReducer,
  ui: uiReducer,
  users: usersReducer,
  viewScore: viewScoreReducer,
});

export type RootReducerState = ReturnType<typeof rootReducer>;

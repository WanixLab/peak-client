import { combineReducers } from '@reduxjs/toolkit';
import academicGroupReducer from './slices/academicGroupSlice';
import academicTermReducer from './slices/academicTermSlice';
import authReducer from './slices/authSlice';
import courseReducer from './slices/courseSlice';
import formManagementReducer from './slices/formManagementSlice';
import groupPermissionReducer from './slices/groupPermissionSlice';
import organizationReducer from './slices/organizationSlice';
import studentReducer from './slices/studentSlice';
import uiReducer from './slices/uiSlice';
import usersReducer from './slices/usersSlice';

/**
 * Root reducer — the single place to register a slice.
 *
 * Add a new feature by importing its reducer and adding one line here; the
 * store factory in `store.ts` stays untouched. Keeping this separate from the
 * store also lets tools (and tests) build the reducer tree without spinning up
 * a full store.
 */
export const rootReducer = combineReducers({
  academicGroup: academicGroupReducer,
  academicTerm: academicTermReducer,
  auth: authReducer,
  course: courseReducer,
  formManagement: formManagementReducer,
  groupPermission: groupPermissionReducer,
  organization: organizationReducer,
  student: studentReducer,
  ui: uiReducer,
  users: usersReducer,
});

export type RootReducerState = ReturnType<typeof rootReducer>;

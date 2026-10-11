'use client';

import * as React from 'react';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  fetchGroupPermissionLookups,
  selectGroupPermissionLookups,
  selectGroupPermissionLookupsStatus,
} from '@/redux/slices/groupPermissionSlice';
import { groupDepartmentsByFaculty } from '@/models';
import type { FacultyWithDepartments, GroupMenuNodeDto, SystemUserDto } from '@/models';

/**
 * Everything the group-permission form needs besides the group itself: the
 * menu catalog, the user list, the faculty/department tree.
 *
 * Fetches once per session — the data changes rarely, and the form can't be
 * rendered until all of it has arrived.
 *
 * @example
 * const { menuCatalog, faculties, users, ready } = useGroupPermissionLookups();
 * if (!ready) return <Spinner />;
 */
export interface GroupPermissionLookupsView {
  menuCatalog: GroupMenuNodeDto[];
  users: SystemUserDto[];
  faculties: FacultyWithDepartments[];
  loading: boolean;
  failed: boolean;
  /** True once every lookup is in — the form can render. */
  ready: boolean;
}

export function useGroupPermissionLookups(): GroupPermissionLookupsView {
  const dispatch = useAppDispatch();
  const lookups = useAppSelector(selectGroupPermissionLookups);
  const status = useAppSelector(selectGroupPermissionLookupsStatus);

  React.useEffect(() => {
    if (status === 'idle') void dispatch(fetchGroupPermissionLookups());
  }, [dispatch, status]);

  const faculties = React.useMemo(
    () => groupDepartmentsByFaculty(lookups.faculties, lookups.departments),
    [lookups.faculties, lookups.departments],
  );

  return {
    menuCatalog: lookups.menuCatalog,
    users: lookups.users,
    faculties,
    loading: status === 'loading' || status === 'idle',
    failed: status === 'failed',
    ready: status === 'succeeded',
  };
}

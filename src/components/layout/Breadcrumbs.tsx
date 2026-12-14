'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Breadcrumbs as MuiBreadcrumbs, Link as MuiLink, Typography } from '@mui/material';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import type { MenuItem } from '@/config';
import { useMenuPermission } from './MenuPermission';
import { isIdSegment, useBreadcrumbLabels } from './breadcrumbLabels';

const STATIC_ROUTE_TITLES = new Map<string, string>([
  ['/profile', 'โปรไฟล์ของฉัน'],
  ['/support', 'ศูนย์ช่วยเหลือ'],
  ['/system-updates', 'อัปเดตระบบ'],
  ['/notifications', 'การแจ้งเตือน'],
  ['/profile/notifications', 'ตั้งค่าการแจ้งเตือน'],
]);

/**
 * Index the menu tree so a URL segment can be labeled and — crucially — so we
 * know which paths are real routes. Parent items that only group `children`
 * have no page of their own; their container path (e.g. `/management`) is
 * recorded for labeling but never linked, so clicking it can't 404.
 */
function indexMenu(items: MenuItem[]) {
  const routeTitles = new Map<string, string>();
  const containerTitles = new Map<string, string>();

  const index = (nodes: MenuItem[]) => {
    for (const item of nodes) {
      if (item.path) routeTitles.set(item.path, item.title);
      if (item.children && item.children.length > 0) {
        const child = item.children.find((candidate) => candidate.path);
        if (child?.path) {
          const base = child.path.slice(0, child.path.lastIndexOf('/'));
          if (base) containerTitles.set(base, item.title);
        }
        index(item.children);
      }
    }
  };

  index(items);
  return { routeTitles, containerTitles };
}

/** Thai names for action and sub-page segments that have no menu entry. */
const SEGMENT_TITLES: Record<string, string> = {
  add: 'เพิ่ม',
  edit: 'แก้ไข',
  view: 'รายละเอียด',
  semester: 'ภาคเรียน',
  builder: 'สร้างแบบฟอร์ม',
  import: 'นำเข้า',
  export: 'ส่งออก',
  history: 'ประวัติ',
  summary: 'สรุป',
  settings: 'ตั้งค่า',
  series: 'ชุดการประเมิน',
};

function prettify(segment: string): string {
  if (SEGMENT_TITLES[segment]) return SEGMENT_TITLES[segment];
  return segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, ' ');
}

interface Crumb {
  path: string;
  label: string;
  /** Set only when the crumb points at a real, navigable route. */
  href?: string;
}

/**
 * Location trail built from the current path. Long trails collapse to an
 * ellipsis in the middle; the last crumb is the current page. Only real routes
 * are links — parent/container segments render as plain text so they never
 * navigate to a non-existent page. The trail starts at the clicked menu item:
 * its parent group (the container segment) leads, followed by the sub-item —
 * there is no forced "Home" root.
 */
export default function Breadcrumbs() {
  const pathname = usePathname();
  const { items } = useMenuPermission();
  const { routeTitles, containerTitles } = React.useMemo(() => indexMenu(items), [items]);
  const idLabels = useBreadcrumbLabels();
  const segments = pathname.split('/').filter(Boolean);

  const crumbs: Crumb[] = segments.map((segment, i) => {
    const path = `/${segments.slice(0, i + 1).join('/')}`;
    const last = i === segments.length - 1;
    const label = STATIC_ROUTE_TITLES.get(path)
      ?? routeTitles.get(path)
      ?? containerTitles.get(path)
      ?? idLabels.get(decodeURIComponent(segment))
      // An id with no name yet shows a placeholder rather than the raw id.
      ?? (isIdSegment(segment) ? '…' : prettify(segment));
    // Link only to real routes, and never link the current (last) page.
    const href = !last && routeTitles.has(path) ? path : undefined;
    return { path, label, href };
  });

  return (
    <MuiBreadcrumbs
      aria-label="breadcrumb"
      maxItems={3}
      separator={<NavigateNextIcon fontSize="small" />}
      sx={{ '& .MuiBreadcrumbs-separator': { color: 'text.disabled', mx: 0.75 } }}
    >
      {crumbs.map((crumb, i) => {
        const last = i === crumbs.length - 1;
        return crumb.href ? (
          <MuiLink
            key={crumb.path}
            component={Link}
            href={crumb.href}
            underline="hover"
            color="text.secondary"
            sx={{ fontSize: 15 }}
          >
            {crumb.label}
          </MuiLink>
        ) : (
          <Typography
            key={crumb.path}
            color={last ? 'text.primary' : 'text.secondary'}
            sx={{ fontWeight: last ? 600 : 400, fontSize: last ? 16 : 15 }}
          >
            {crumb.label}
          </Typography>
        );
      })}
    </MuiBreadcrumbs>
  );
}

/** Response ของ endpoint แยกของแดชบอร์ด (`/dashboard/*`) เวลาเป็นเวลาไทย */

export interface DashboardFilterQuery {
  faculty_id?: string;
  status?: string;
  evaluation_type?: string;
}

export interface DashboardPageQuery extends DashboardFilterQuery {
  page: number;
  size: number;
}

export interface DashboardFilterOptionsDto {
  faculties: { id: string; name: string }[];
}

export interface DashboardKpiDto {
  generated_at: string;
  assignment_count: number;
  total: number;
  completed: number;
  in_progress: number;
  waiting: number;
  pending: number;
  overdue: number;
  due_soon: number;
  progress: number;
}

export interface DashboardWeeklyPointDto {
  week_start: string;
  started: number;
  submitted: number;
}

export interface DashboardPageDto<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}

export interface DashboardTimelineItemDto {
  id: string;
  title: string;
  course_code: string;
  status_code: string;
  start_at: string;
  due_at: string;
  days: number;
}

export interface DashboardTimelinePageDto extends DashboardPageDto<DashboardTimelineItemDto> {
  range_start: string | null;
  range_end: string | null;
  now: string;
}

export interface DashboardUrgentItemDto {
  id: string;
  title: string;
  course_code: string;
  days: number;
  total: number;
  completed: number;
  pending: number;
}

export interface DashboardCourseProgressDto {
  course_id: string;
  course_code: string;
  course_name: string;
  total: number;
  completed: number;
  percent: number;
}

export interface DashboardWorkloadDto {
  user_id: string;
  name: string;
  waiting: number;
  in_progress: number;
  completed: number;
}

export interface DashboardWorkloadPageDto extends DashboardPageDto<DashboardWorkloadDto> {
  max: number;
}

import { apiClient } from './apiClient';
import { toLocalTimestamps } from './scoreReportService';
import type {
  ApiEnvelope,
  DashboardCourseProgressDto,
  DashboardFilterOptionsDto,
  DashboardFilterQuery,
  DashboardKpiDto,
  DashboardPageDto,
  DashboardPageQuery,
  DashboardTimelinePageDto,
  DashboardUrgentItemDto,
  DashboardWeeklyPointDto,
  DashboardWorkloadPageDto,
} from '@/models';

/** แดชบอร์ด: แต่ละ widget มี endpoint ของตัวเอง, widget ที่แบ่งหน้าส่ง page/size ไปดึงเฉพาะหน้านั้น */

async function get<T>(path: string, query?: DashboardFilterQuery | DashboardPageQuery): Promise<T> {
  const res = await apiClient.get<ApiEnvelope<T>>(`/dashboard/${path}`, { query: query as Record<string, string | number | undefined> });
  return toLocalTimestamps(res.data);
}

export const getFilterOptions = () => get<DashboardFilterOptionsDto>('filter-options');
export const getKpis = (query: DashboardFilterQuery) => get<DashboardKpiDto>('kpis', query);
export const getWeeklyActivity = (query: DashboardFilterQuery) => get<DashboardWeeklyPointDto[]>('weekly-activity', query);
export const getTimeline = (query: DashboardPageQuery) => get<DashboardTimelinePageDto>('timeline', query);
export const getUrgent = (query: DashboardPageQuery) => get<DashboardPageDto<DashboardUrgentItemDto>>('urgent', query);
export const getCourseProgress = (query: DashboardPageQuery) => get<DashboardPageDto<DashboardCourseProgressDto>>('course-progress', query);
export const getEvaluatorWorkload = (query: DashboardPageQuery) => get<DashboardWorkloadPageDto>('evaluator-workload', query);

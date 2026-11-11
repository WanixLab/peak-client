/**
 * Assignment lifecycle contracts — `/evaluator-assignment/:id/progress|close|release|...`,
 * `/score-appeals` and `/notifications`.
 */

export type LifecycleTaskStatus = 'pending' | 'draft' | 'submitted' | 'resubmitting';

export interface LifecycleTaskDto {
  task_id: string;
  target_name: string;
  status: LifecycleTaskStatus;
  submitted_count: number;
  last_submitted_at: string | null;
  extra_attempts: number;
}

export interface LifecycleEvaluatorDto {
  assignment_evaluator_id: string;
  user_id: string;
  name: string;
  email: string;
  extended_due_at: string | null;
  total: number;
  submitted: number;
  pending: number;
  tasks: LifecycleTaskDto[];
}

export interface AssignmentProgressDto {
  id: string;
  title: string;
  start_at: string;
  due_at: string;
  closed_at: string | null;
  closed_by: string | null;
  results_released_at: string | null;
  results_released_by: string | null;
  summary: {
    evaluators: number;
    evaluators_pending: number;
    tasks: number;
    submitted: number;
    pending: number;
    appeals_pending: number;
  };
  evaluators: LifecycleEvaluatorDto[];
}

export type ScoreAppealStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export interface ScoreAppealDto {
  id: string;
  assignment_id: string;
  assignment_title: string;
  assignment_target_id: string;
  target_name: string;
  requester: { id: string; name: string };
  reason: string;
  status: ScoreAppealStatus;
  response: string | null;
  responded_by: string | null;
  responded_at: string | null;
  created_at: string;
}

export interface NotificationDto {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export interface NotificationPageDto {
  items: NotificationDto[];
  total_count: number;
  unread_count: number;
}

import { apiClient } from './apiClient';
import type { ApiEnvelope } from '@/models';
import type { AssignmentProgressDto, ScoreAppealDto } from '@/models/lifecycle.model';

/** Assignment lifecycle — close / release results / follow-up evaluators / score appeals. */

const base = (id: string) => `/evaluator-assignment/${id}`;

/** GET /evaluator-assignment/:id/progress — close/release state + per-evaluator progress. */
export async function getProgress(id: string): Promise<AssignmentProgressDto> {
  const res = await apiClient.get<ApiEnvelope<AssignmentProgressDto>>(`${base(id)}/progress`);
  return res.data;
}

/** POST /evaluator-assignment/:id/close — lock submissions and scores. */
export async function close(id: string): Promise<void> {
  await apiClient.post(`${base(id)}/close`);
}

/** POST /evaluator-assignment/:id/reopen — unlock (results must not be released). */
export async function reopen(id: string): Promise<void> {
  await apiClient.post(`${base(id)}/reopen`);
}

/** POST /evaluator-assignment/:id/release — targets can see their scores; notifies them. */
export async function release(id: string): Promise<{ notified: number }> {
  const res = await apiClient.post<ApiEnvelope<{ notified: number }>>(`${base(id)}/release`);
  return res.data;
}

/** POST /evaluator-assignment/:id/unrelease — hide the scores again. */
export async function unrelease(id: string): Promise<void> {
  await apiClient.post(`${base(id)}/unrelease`);
}

/** POST /evaluator-assignment/:id/remind — remind evaluators who have not finished (all when no ids). */
export async function remind(id: string, evaluatorIds?: string[]): Promise<{ notified: number }> {
  const res = await apiClient.post<ApiEnvelope<{ notified: number }>>(`${base(id)}/remind`, {
    evaluator_ids: evaluatorIds,
  });
  return res.data;
}

/** PUT /evaluator-assignment/:id/evaluators/:evaluatorId/extension — null removes the extension. */
export async function extend(id: string, evaluatorId: string, dueAt: Date | null): Promise<void> {
  await apiClient.put(`${base(id)}/evaluators/${evaluatorId}/extension`, {
    extended_due_at: dueAt ? dueAt.toISOString() : null,
  });
}

/** POST /evaluator-assignment/:id/tasks/:taskId/allow-resubmit — one more submission for that task. */
export async function allowResubmit(id: string, taskId: string): Promise<void> {
  await apiClient.post(`${base(id)}/tasks/${taskId}/allow-resubmit`);
}

/** GET /evaluator-assignment/:id/appeals */
export async function listAppeals(id: string): Promise<ScoreAppealDto[]> {
  const res = await apiClient.get<ApiEnvelope<ScoreAppealDto[]>>(`${base(id)}/appeals`);
  return res.data;
}

/** PUT /evaluator-assignment/appeals/:appealId */
export async function respondAppeal(
  appealId: string,
  status: 'ACCEPTED' | 'REJECTED',
  response: string,
): Promise<ScoreAppealDto> {
  const res = await apiClient.put<ApiEnvelope<ScoreAppealDto>>(`/evaluator-assignment/appeals/${appealId}`, {
    status,
    response,
  });
  return res.data;
}

/** GET /score-appeals/my — appeals the signed-in user has filed. */
export async function myAppeals(): Promise<ScoreAppealDto[]> {
  const res = await apiClient.get<ApiEnvelope<ScoreAppealDto[]>>('/score-appeals/my');
  return res.data;
}

/** POST /score-appeals — appeal one released result. */
export async function createAppeal(assignmentTargetId: string, reason: string): Promise<ScoreAppealDto> {
  const res = await apiClient.post<ApiEnvelope<ScoreAppealDto>>('/score-appeals', {
    assignment_target_id: assignmentTargetId,
    reason,
  });
  return res.data;
}

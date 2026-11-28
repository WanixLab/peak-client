import { apiClient } from './apiClient';
import type {
  ApiEnvelope,
  ConsentAnswerInput,
  ConsentResponseAnswer,
  ConsentResponseDto,
  ConsentTopicDto,
  ConsentTopicInput,
  ConsentTopicVisibility,
  PagedResult,
  PendingConsentDto,
} from '@/models';

/**
 * Consent (PDPA) service.
 *
 * Import as a namespace: `import * as consentService from '…'`.
 */

/** GET /consent-topics — one page of the settings table. */
export async function listPage(query: {
  page: number;
  page_size: number;
  keyword?: string;
  visibility?: ConsentTopicVisibility;
  sort_field?: string;
  sort_dir?: 'asc' | 'desc';
}): Promise<PagedResult<ConsentTopicDto>> {
  const res = await apiClient.get<ApiEnvelope<PagedResult<ConsentTopicDto>>>('/consent-topics', {
    query: { ...query },
  });
  return res.data;
}

/** GET /consent-topics/responses — who consented to what (latest answer per user per topic). */
export async function listResponses(query: {
  page: number;
  page_size: number;
  keyword?: string;
  topic_id?: string;
  answer?: ConsentResponseAnswer;
}): Promise<PagedResult<ConsentResponseDto>> {
  const res = await apiClient.get<ApiEnvelope<PagedResult<ConsentResponseDto>>>('/consent-topics/responses', {
    query: { ...query },
  });
  return res.data;
}

/** POST /consent-topics */
export async function create(input: ConsentTopicInput): Promise<ConsentTopicDto> {
  const res = await apiClient.post<ApiEnvelope<ConsentTopicDto>>('/consent-topics', input);
  return res.data;
}

/** PUT /consent-topics/:id — changing title, content or required raises the version. */
export async function update(id: string, input: Partial<ConsentTopicInput>): Promise<ConsentTopicDto> {
  const res = await apiClient.put<ApiEnvelope<ConsentTopicDto>>(`/consent-topics/${id}`, input);
  return res.data;
}

/** DELETE /consent-topics/:id — soft delete; users' past answers are kept. */
export async function remove(id: string): Promise<void> {
  await apiClient.delete<ApiEnvelope<null>>(`/consent-topics/${id}`);
}

/** GET /me/consents/pending — topics the signed-in user still has to answer. */
export async function pending(): Promise<PendingConsentDto[]> {
  const res = await apiClient.get<ApiEnvelope<PendingConsentDto[]>>('/me/consents/pending');
  return res.data;
}

/** POST /me/consents — record the user's answers. */
export async function submit(answers: ConsentAnswerInput[]): Promise<void> {
  await apiClient.post<ApiEnvelope<null>>('/me/consents', { answers });
}

/** Load a topic directly for the edit page. */
export async function getById(id: string): Promise<ConsentTopicDto> {
  const res = await apiClient.get<ApiEnvelope<ConsentTopicDto>>(`/consent-topics/${id}`);
  return res.data;
}

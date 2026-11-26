/**
 * Consent (PDPA) contracts.
 *
 * - `/consent-topics`     topics managed at /settings/consent
 * - `/me/consents`        the signed-in user's answers (asked before the app opens)
 *
 * Editing a topic's title, content or "required" flag raises its `version`,
 * so every user is asked again.
 */

export interface ConsentTopicDto {
  id: string;
  code: string;
  title: string;
  content: string;
  version: number;
  /** Users must accept it to use the system. */
  is_required: boolean;
  /** Shown to users; hidden topics are not asked. */
  is_published: boolean;
  sort_order: number;
  /** Users whose latest answer to the current version is "accept". */
  accepted_count: number;
  declined_count: number;
  created_by: string;
  created_at: string | null;
  updated_by: string | null;
  updated_at: string | null;
}

export interface ConsentTopicInput {
  code: string;
  title: string;
  content: string;
  is_required?: boolean;
  is_published?: boolean;
  sort_order?: number;
  /** Users who answered another version are asked again; may not go below the current one. */
  version?: number;
}

export type ConsentTopicVisibility = 'all' | 'published' | 'hidden';

/** A user's latest answer to one topic (`GET /consent-topics/responses`). */
export interface ConsentResponseDto {
  id: string;
  user_id: string;
  username: string;
  name: string;
  email: string;
  profile_url: string | null;
  user_type_code: string | null;
  user_type_name: string | null;
  topic_id: string;
  topic_code: string;
  topic_title: string;
  /** The topic's version now. */
  topic_current_version: number;
  /** The version the user answered; older than current = waiting to confirm again. */
  topic_version: number;
  is_accepted: boolean;
  ip_address: string | null;
  responded_at: string;
}

export type ConsentResponseAnswer = 'all' | 'accepted' | 'declined' | 'outdated';

export interface PendingConsentDto {
  id: string;
  code: string;
  title: string;
  content: string;
  version: number;
  is_required: boolean;
  /** Latest answer to an earlier version, null when never answered. */
  previous_accepted: boolean | null;
}

export interface ConsentAnswerInput {
  topic_id: string;
  version: number;
  is_accepted: boolean;
}

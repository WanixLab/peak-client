/**
 * Domain models — every API contract/interface lives here (one file per
 * domain) so services and slices import types from a single place:
 * `import type { LoginRequest } from '@/models'`.
 */
export type { ApiEnvelope } from './api.model';
export type {
  AuthTokens,
  AuthUserDto,
  LoginRequest,
  LoginResult,
  MeResult,
  SessionInfo,
  SessionUserDto,
} from './auth.model';

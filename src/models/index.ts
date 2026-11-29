/**
 * Domain models — every API contract/interface lives here (one file per
 * domain) so services and slices import types from a single place:
 * `import type { LoginRequest } from '@/models'`.
 */
export type { ApiEnvelope, PagedResult, PaginationQuery, RefDto } from './api.model';
export type {
  AcademicTermDto,
  CreateAcademicTermInput,
  SemesterDto,
  SemesterInput,
  UpdateAcademicTermInput,
} from './academicTerm.model';
export type {
  CourseAssessmentType,
  CourseDto,
  CourseRefDto,
  CreateCourseInput,
  UpdateCourseInput,
} from './course.model';
export { toCourseAssessmentType } from './course.model';
export type {
  AssignmentCandidatesDto,
  AssignmentCriterionOptionDto,
  AssignmentEvaluatorCandidateDto,
  AssignmentFormOptionDto,
  AssignmentResultRowDto,
  AssignmentRubricOptionDto,
  AssignmentTargetCandidateDto,
  AssignmentTargetType,
  CreatedEvaluatorAssignmentDto,
  CreateEvaluatorAssignmentInput,
  EvaluatorAssignmentDto,
} from './evaluatorAssignment.model';
export type {
  CreateEvaluationSeriesInput,
  EvaluationSeriesDetailDto,
  EvaluationSeriesDto,
  EvaluationSeriesRoundDto,
  SeriesRoundScoreDto,
  SeriesScoreMethod,
  SeriesTargetScoreDto,
} from './evaluationSeries.model';
export type {
  MyEvaluationFormVersionDto,
  MyEvaluationsDto,
  MyEvaluationTargetMemberDto,
  MyEvaluationTaskDto,
  MyEvaluationValueDto,
  ResponseValueInput,
  SaveMyEvaluationResponseInput,
  LevelScoreDto,
} from './myEvaluation.model';
export type {
  MyScoreEvaluatorDto,
  MyScoreItemDto,
  MyScoreReport,
  MyScoresDto,
  MyScoreTargetOptionDto,
  MyScoreCriterionScoreDto,
  MyScoreRubricDto,
  MyScoreValueDto,
} from './myScore.model';
export { toAssignmentReport, toMyScoreReport } from './myScore.model';
export type {
  ViewScoreAnswerDto,
  ViewScoreDetailDto,
  ViewScoreFacultyDto,
  ViewScoreFieldDto,
  ViewScoreItemDto,
  ViewScoreResponseDto,
  ScoreExportDto,
  ScoreExportRowDto,
  ScoreBandDto,
  CourseAverageDto,
  ViewScoreSummaryDto,
  ViewScoreSummaryQuery,
  ViewScoresDto,
} from './viewScore.model';
export { toViewScoreAssignments, withViewScoreDetail } from './viewScore.model';
export type {
  EvaluationHistoryItemDto,
  EvaluationHistoryQuery,
  EvaluationHistoryResult,
  EvaluationHistorySummary,
} from './evaluationHistory.model';
export type {
  AuthTokens,
  AuthUserDto,
  ChangePasswordInput,
  LoginRequest,
  LoginResult,
  MeResult,
  SessionInfo,
  SessionUserDto,
  UpdateProfileInput,
} from './auth.model';
export type {
  CreateGroupPermissionInput,
  GroupMemberDto,
  GroupMenuNodeDto,
  GroupPermissionDto,
  GroupPermissionListItemDto,
  GroupPermissionMenuItemInput,
  GroupPermissionScopeItemInput,
  GroupPermissionSummaryDto,
  GroupScopeDto,
  MenuActionDto,
  UpdateGroupPermissionInput,
  UserMenuNodeDto,
  UserPermissionDto,
  UserPermissionEntryDto,
  UserPermissionGroupDto,
} from './groupPermission.model';
export type {
  CreateDepartmentInput,
  CreateFacultyInput,
  DepartmentCountDto,
  DepartmentDto,
  FacultyDepartmentDto,
  FacultyDto,
  FacultyRefDto,
  FacultyWithDepartments,
  FacultyWithDepartmentsDto,
  OrganizationSummaryDto,
  UpdateDepartmentInput,
  UpdateFacultyInput,
} from './organization.model';
export { groupDepartmentsByFaculty } from './organization.model';
export type {
  CreateGroupInput,
  CourseGroupMemberDto,
  GroupDto,
  GroupMemberInput,
  GroupMemberRoleCode,
  GroupRefDto,
  UpdateGroupInput,
} from './group.model';
export type {
  CreateStudentInput,
  CreateStudentWithAccountInput,
  StudentDto,
  StudentGroupDto,
  StudentRefDto,
  StudentUserRefDto,
  UpdateStudentInput,
} from './student.model';
export type { StatusDto } from './status.model';
export {
  ACTIVE_STATUS_CODE,
  PUBLISHED_STATUS_CODE,
  ARCHIVED_STATUS_CODE,
  DRAFT_STATUS_CODE,
  INACTIVE_STATUS_CODE,
} from './status.model';
export type {
  BuilderFieldDraft,
  BuilderOptionDraft,
  BuilderScoringDraft,
  BuilderSectionDraft,
  CloneFormAsTemplateInput,
  CreateCompleteFormInput,
  CreateCompleteFormResult,
  CreateFormTagInput,
  CreateFormVersionInput,
  UpdateCompleteFormInput,
  UpdateCompleteFormResult,
  UpdateFormTagInput,
  FormBuilderMetadataDto,
  FormCategoryDto,
  FormCategorySummaryDto,
  FormDepartmentSummaryDto,
  FormDraft,
  FormDto,
  FormFieldDto,
  FormFieldOptionDto,
  FormFieldScoringDto,
  FormFieldType,
  FormFieldValidationDto,
  FormListQuery,
  FormListResult,
  FormListSummaryDto,
  FormScoringType,
  FormSectionDto,
  FormStatusSummaryDto,
  FormTagDto,
  FormVersionSummaryDto,
  FormVersionDetailDto,
  FormVersionFieldDto,
  FormVersionReadinessDto,
  FormVersionReadinessIssueDto,
  FormVersionSectionDto,
  InstantiateTemplateInput,
  InstantiateTemplateResult,
  RubricCriterionDto,
  RubricDto,
  RubricFormulaType,
  RubricScoringMode,
  RubricLevelDto,
  RubricMetadataDto,
  SaveRubricCriterionInput,
  SaveRubricInput,
  SaveCriterionFieldScoringInput,
  SaveRubricLevelInput,
  TemplateLibrarySummaryDto,
} from './formManagement.model';
export type {
  AccountLockResult,
  CreateSystemUserInput,
  ResetPasswordResult,
  SystemUserDto,
  UpdateSystemUserInput,
  UserTypeKind,
} from './user.model';
export type {
  AuditCatalogDto,
  AuditEventDto,
  AuditActorUserDto,
  AuditLogDetailDto,
  AuditLogDto,
  AuditLogListResult,
  AuditLogQuery,
  AuditResult,
  AuditLogSummary,
} from './auditLog.model';

export type { BuilderConditionDraft, ConditionAction, ConditionOperator } from './formManagement.model';
export type {
  ReportAnswerDto,
  ReportAssignmentDto,
  ReportAssignmentStatusCode,
  ReportCourseDto,
  ReportEvaluationType,
  ReportFacultyDto,
  ReportFieldDto,
  ReportMatchDto,
  ReportResponseDto,
  ReportResultDto,
  ReportStatusDto,
  ReportTargetDto,
  ReportTargetType,
  ReportTaskStatusCode,
  ReportUserDto,
  ScoreReportDto,
} from './scoreReport.model';
export type {
  DashboardCourseProgressDto,
  DashboardFilterOptionsDto,
  DashboardFilterQuery,
  DashboardKpiDto,
  DashboardPageDto,
  DashboardPageQuery,
  DashboardTimelineItemDto,
  DashboardTimelinePageDto,
  DashboardUrgentItemDto,
  DashboardWeeklyPointDto,
  DashboardWorkloadDto,
  DashboardWorkloadPageDto,
} from './dashboard.model';
export type {
  ConsentAnswerInput,
  ConsentResponseAnswer,
  ConsentResponseDto,
  ConsentTopicDto,
  ConsentTopicInput,
  ConsentTopicVisibility,
  PendingConsentDto,
} from './consent.model';

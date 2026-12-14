import { ProjectStatus } from './project.model';

export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED';

/** A company invites a member of Khademni to one of its open projects. */
export interface Invitation {
  id: number;
  projectId: number;
  projectTitle: string | null;
  projectBudget: number | null;
  projectDeadline: string | null;
  projectStatus: ProjectStatus | null;
  tradeCode: string | null;
  freelancerId: number;
  freelancerName: string | null;
  clientId: number;
  companyName: string | null;
  message: string | null;
  status: InvitationStatus;
  createdAt: string;
  answeredAt: string | null;
  /** The application created on acceptance. */
  applicationId: number | null;
}

export const INVITATION_MESSAGE_MAX = 1000;

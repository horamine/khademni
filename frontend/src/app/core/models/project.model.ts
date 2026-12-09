export enum ProjectStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  CLOSED = 'CLOSED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export interface Project {
  id?: number;
  title: string;
  description: string;
  requiredSkills: string[];
  budget: number;
  deadline?: string;
  status?: ProjectStatus;
  /** Numeric id of the client in user-service. */
  clientId?: number;
  createdAt?: string;
}

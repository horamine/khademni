export interface Conversation {
  id: number;
  /** Direct conversation between two members (« Contacter », « Envoyer un message »): no project. */
  direct?: boolean;
  projectId?: number | null;
  projectTitle?: string | null;
  applicationId?: number | null;
  contractId?: number | null;
  clientId: number;
  /** Company name of the client (its own name when it gave no company). */
  clientName?: string | null;
  freelancerId: number;
  freelancerName?: string | null;
  createdAt?: string;
  lastMessageAt?: string | null;
  lastMessagePreview?: string | null;
  lastSenderId?: number | null;
  unreadCount: number;
}

export interface ChatMessage {
  id: number;
  conversationId: number;
  senderId: number;
  content: string;
  sentAt: string;
  readAt?: string | null;
}

export interface MessagePage {
  /** Oldest first. */
  items: ChatMessage[];
  hasMore: boolean;
}

export type NotificationType =
  | 'NEW_APPLICATION'
  | 'APPLICATION_ACCEPTED'
  | 'APPLICATION_REJECTED'
  | 'CONTRACT_PROPOSED'
  | 'CONTRACT_ACCEPTED'
  | 'CONTRACT_COMPLETED'
  | 'NEW_RATING'
  | 'NEW_MESSAGE'
  | 'INVITATION_RECEIVED'
  | 'INVITATION_ACCEPTED'
  | 'INVITATION_DECLINED'
  | 'ADMISSION_RECEIVED'
  | 'ADMISSION_IN_REVIEW'
  | 'ADMISSION_ADMITTED'
  | 'ADMISSION_NOT_YET';

export interface AppNotification {
  id: number;
  type: NotificationType;
  /** Route to open, e.g. /messages/12. */
  link: string;
  title?: string | null;
  actorName?: string | null;
  createdAt: string;
  readAt?: string | null;
}

export interface NotificationPage {
  items: AppNotification[];
  hasMore: boolean;
  unreadCount: number;
}

export interface ReadReceipt {
  conversationId: number;
  readerId: number;
  readAt: string;
}

/** What the server pushes on /user/queue/events. */
export type RealtimeEvent =
  | { type: 'MESSAGE'; payload: ChatMessage }
  | { type: 'READ'; payload: ReadReceipt }
  | { type: 'NOTIFICATION'; payload: AppNotification };

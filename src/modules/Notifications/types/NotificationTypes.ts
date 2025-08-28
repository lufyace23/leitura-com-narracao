export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface Notification {
  id: string;
  type: NotificationType;
  message: string;
  duration?: number; // Duração em ms, undefined para ficar até o usuário fechar
  autoClose?: boolean; // Se deve fechar automaticamente após a duração
}

export const DEFAULT_NOTIFICATION_DURATION = 5000; // 5 segundos
export const DEFAULT_AUTO_CLOSE = true;
 
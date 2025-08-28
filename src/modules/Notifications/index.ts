/**
 * Módulo de Notificações
 * 
 * Este módulo encapsula todas as funcionalidades relacionadas
 * às notificações da aplicação, facilitando a exibição de
 * mensagens de feedback para o usuário.
 */

// Exportações principais
export {
  NotificationsProvider,
  useNotifications,
  NotificationList
} from './NotificationsModule';

// Exportação dos tipos
export type { Notification, NotificationType } from './NotificationsModule';

// Exportação dos hooks
export { useNotificationSound } from './hooks/useNotificationSound'; 
import { createContext, useContext, ReactNode, useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Notification, NotificationType, DEFAULT_NOTIFICATION_DURATION } from './types/NotificationTypes';
import NotificationList from './components/NotificationList';

// Context para as notificações
interface NotificationsContextType {
  notifications: Notification[];
  addNotification: (
    type: NotificationType,
    message: string,
    options?: { duration?: number; autoClose?: boolean }
  ) => void;
  removeNotification: (id: string) => void;
  clearAllNotifications: () => void;
}

const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

// Hook para acessar o contexto
export const useNotifications = () => {
  const context = useContext(NotificationsContext);
  if (context === undefined) {
    throw new Error('useNotifications deve ser usado dentro de um NotificationsProvider');
  }
  return context;
};

// Props para o Provider
interface NotificationsProviderProps {
  children: ReactNode;
}

// Provider para as notificações
export const NotificationsProvider = ({ children }: NotificationsProviderProps) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Adicionar uma nova notificação
  const addNotification = useCallback(
    (
      type: NotificationType,
      message: string,
      options?: { duration?: number; autoClose?: boolean }
    ) => {
      const id = uuidv4();
      const notification: Notification = {
        id,
        type,
        message,
        duration: options?.duration || DEFAULT_NOTIFICATION_DURATION,
        autoClose: options?.autoClose !== undefined ? options.autoClose : true
      };

      setNotifications(prev => [...prev, notification]);

      // Remover automaticamente após a duração se autoClose for verdadeiro
      if (notification.autoClose && notification.duration) {
        setTimeout(() => {
          removeNotification(id);
        }, notification.duration);
      }
    },
    []
  );

  // Remover uma notificação pelo ID
  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id));
  }, []);

  // Limpar todas as notificações
  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const value = {
    notifications,
    addNotification,
    removeNotification,
    clearAllNotifications
  };

  return (
    <NotificationsContext.Provider value={value}>
      {children}
      <NotificationList
        notifications={notifications}
        onClose={removeNotification}
      />
    </NotificationsContext.Provider>
  );
};

export { NotificationList };
export type { Notification, NotificationType }; 
import { memo } from 'react';
import { Notification } from '../types/NotificationTypes';
import NotificationItem from './NotificationItem';

interface NotificationListProps {
  notifications: Notification[];
  onClose: (id: string) => void;
}

const NotificationList = ({ notifications, onClose }: NotificationListProps) => {
  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-xs w-full">
      {notifications.map((notification) => (
        <NotificationItem 
          key={notification.id} 
          notification={notification} 
          onClose={onClose} 
        />
      ))}
    </div>
  );
};

export default memo(NotificationList); 
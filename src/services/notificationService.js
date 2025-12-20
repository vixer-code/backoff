import { ref, push } from 'firebase/database';
import { database } from '../config/firebase';

/**
 * Send warning notification when a pack is deleted by admin
 * @param {string} userId - ID of the user whose pack was deleted
 * @param {string} warningId - ID of the warning
 * @param {string} postType - Type of content: 'pack'
 * @param {string} reason - Reason for deletion
 */
export const sendWarningNotification = async (userId, warningId, postType, reason) => {
  try {
    const feedDisplayName = postType === 'pack' ? 'Pack' : 
                           postType === 'lobby' ? 'Lobby' : 
                           postType === 'vixies' ? 'Vixies' : 
                           postType === 'vixink' ? 'Vixink' : 'Feed';

    const notificationData = {
      type: 'post_deleted',
      action: 'post_deleted',
      warningId,
      postType,
      feedDisplayName,
      reason: reason ? reason.substring(0, 100) + (reason.length > 100 ? '...' : '') : '',
      timestamp: Date.now(),
      read: false
    };

    const notificationsRef = ref(database, `notifications/${userId}`);
    await push(notificationsRef, notificationData);

    console.log(`Warning notification sent to ${userId} for deleted pack in ${feedDisplayName}`);
  } catch (error) {
    console.error('Error sending warning notification:', error);
  }
};


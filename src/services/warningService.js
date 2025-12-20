import { ref, set, update } from 'firebase/database';
import { database } from '../config/firebase';
import { sendWarningNotification } from './notificationService';

/**
 * Save a warning when an admin deletes a user's pack
 * @param {string} userId - ID of the user whose pack was deleted
 * @param {object} packData - Complete pack data
 * @param {string} reason - Reason for deletion
 * @param {object} adminData - Admin information (uid, name, username)
 * @param {string} postType - Type of content: 'pack'
 * @returns {Promise<string>} Warning ID
 */
export const saveWarning = async (userId, packData, reason, adminData, postType) => {
  try {
    if (!userId || !packData || !reason || !adminData || !postType) {
      throw new Error('Missing required parameters for saveWarning');
    }

    const warningId = `warning_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const warningData = {
      id: warningId,
      userId: userId,
      postId: packData.id || packData.packId,
      postType: postType,
      postContent: (packData.title || '') + (packData.description ? ' - ' + packData.description : ''),
      postMedia: packData.preview ? [packData.preview] : [],
      postAuthorId: packData.creatorId || packData.authorId,
      postAuthorName: packData.creatorName || packData.authorName || '',
      postAuthorUsername: packData.creatorUsername || packData.authorUsername || '',
      postAuthorPhotoURL: packData.creatorPhotoURL || packData.authorPhotoURL || '',
      postTimestamp: (() => {
        if (!packData.createdAt) return Date.now();
        // Handle Firestore Timestamp
        if (packData.createdAt.toMillis) return packData.createdAt.toMillis();
        // Handle Firestore Timestamp with seconds/nanoseconds
        if (packData.createdAt.seconds) return packData.createdAt.seconds * 1000;
        // Handle Date object
        if (packData.createdAt instanceof Date) return packData.createdAt.getTime();
        // Handle number (milliseconds)
        if (typeof packData.createdAt === 'number') return packData.createdAt;
        // Fallback to current time
        return Date.now();
      })(),
      reason: reason,
      deletedBy: adminData.uid,
      deletedByName: adminData.name || adminData.displayName || 'Administrador',
      deletedByUsername: adminData.username || '',
      deletedAt: Date.now(),
      understood: false,
      understoodAt: null
    };

    // Save warning to RTDB
    const warningRef = ref(database, `warnings/${userId}/${warningId}`);
    await set(warningRef, warningData);

    // Send notification
    await sendWarningNotification(userId, warningId, postType, reason);

    console.log(`Warning saved for user ${userId}: ${warningId}`);
    return warningId;
  } catch (error) {
    console.error('Error saving warning:', error);
    throw error;
  }
};

/**
 * Mark a warning as understood
 * @param {string} userId - ID of the user
 * @param {string} warningId - ID of the warning
 */
export const markWarningAsUnderstood = async (userId, warningId) => {
  try {
    if (!userId || !warningId) {
      throw new Error('Missing userId or warningId');
    }

    const warningRef = ref(database, `warnings/${userId}/${warningId}`);
    await update(warningRef, {
      understood: true,
      understoodAt: Date.now()
    });

    console.log(`Warning ${warningId} marked as understood by user ${userId}`);
  } catch (error) {
    console.error('Error marking warning as understood:', error);
    throw error;
  }
};


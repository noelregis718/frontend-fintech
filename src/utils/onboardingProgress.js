import userService from '../services/api/userService';
import { setOnboardingStep, markOnboardingCompleted } from '../services/storage/onboardingStorage';

/**
 * Track onboarding progress when a step is completed
 * @param {string} step - Step identifier (e.g., 'step1', 'step2', 'email_verified')
 * @param {Object} user - User object
 * @param {boolean} isCompleted - Whether this marks full onboarding completion
 */
export async function trackOnboardingProgress(step, user, isCompleted = false) {
  try {
    if (!user) {
      console.warn('⚠️ No user provided for tracking onboarding progress');
      return { success: false, error: 'User not provided' };
    }

    // Get user ID
    const userId = user.id || user._id || user.email;
    if (!userId) {
      console.warn('⚠️ No user ID found for tracking onboarding progress');
      return { success: false, error: 'User ID not found' };
    }

    // Update backend
    const response = await userService.updateOnboardingProgress({
      currentStep: step,
      completed: isCompleted
    });

    if (response.success) {
      // Update local storage as backup
      if (isCompleted) {
        markOnboardingCompleted(userId);
      } else {
        setOnboardingStep(userId, step);
      }
      console.log(`✅ Onboarding progress tracked: step=${step}, completed=${isCompleted}`);
    } else {
      // Still update local storage as fallback even if backend fails
      if (isCompleted) {
        markOnboardingCompleted(userId);
      } else {
        setOnboardingStep(userId, step);
      }
      console.warn('⚠️ Backend update failed, using local storage fallback');
    }

    return response;
  } catch (error) {
    console.error('❌ Failed to track onboarding progress:', error);
    // Still update local storage as fallback
    if (user) {
      const userId = user.id || user._id || user.email;
      if (userId) {
        if (isCompleted) {
          markOnboardingCompleted(userId);
        } else {
          setOnboardingStep(userId, step);
        }
      }
    }
    return { success: false, error: error.message };
  }
}


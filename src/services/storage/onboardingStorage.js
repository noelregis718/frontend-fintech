const ONBOARDING_COMPLETED_KEY = 'ankfin_onboarding_completed';

/**
 * Check if user has completed onboarding (local storage fallback)
 * @param {string} userId - User ID to check onboarding status for
 * @returns {boolean} True if onboarding is completed
 */
export function isOnboardingCompleted(userId) {
	if (!userId) return false;
	
	const completed = localStorage.getItem(`${ONBOARDING_COMPLETED_KEY}_${userId}`);
	return completed === 'true';
}

/**
 * Mark onboarding as completed for a user
 * @param {string} userId - User ID to mark as completed
 */
export function markOnboardingCompleted(userId) {
	if (!userId) return;
	
	localStorage.setItem(`${ONBOARDING_COMPLETED_KEY}_${userId}`, 'true');
	console.log('✅ Onboarding marked as completed for user:', userId);
}

/**
 * Clear onboarding completion status (useful for testing)
 * @param {string} userId - User ID to clear status for
 */
export function clearOnboardingStatus(userId) {
	if (!userId) return;
	
	localStorage.removeItem(`${ONBOARDING_COMPLETED_KEY}_${userId}`);
	console.log('🧹 Onboarding status cleared for user:', userId);
}

/**
 * Check if user has completed onboarding (with backend + local fallback)
 * @param {Object} user - User object from AuthContext
 * @returns {boolean} True if onboarding is completed
 */
export function hasCompletedOnboarding(user) {
	if (!user) return false;
	
	// First check backend data (most reliable)
	if (user.onboarding_completed === true || user.onboardingCompleted === true) {
		return true;
	}
	
	// Fallback to local storage
	const userId = user.id || user._id || user.email;
	return isOnboardingCompleted(userId);
}

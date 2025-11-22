const ONBOARDING_COMPLETED_KEY = 'ankfin_onboarding_completed';
const ONBOARDING_STEP_KEY = 'ankfin_onboarding_step';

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
 * Get current onboarding step from local storage
 * @param {string} userId - User ID to get step for
 * @returns {string|null} Current step or null
 */
export function getOnboardingStep(userId) {
	if (!userId) return null;
	
	const step = localStorage.getItem(`${ONBOARDING_STEP_KEY}_${userId}`);
	return step || null;
}

/**
 * Set onboarding step in local storage
 * @param {string} userId - User ID
 * @param {string} step - Step identifier (e.g., 'step1', 'step2', 'email_verified', 'bank_connected')
 */
export function setOnboardingStep(userId, step) {
	if (!userId || !step) return;
	
	localStorage.setItem(`${ONBOARDING_STEP_KEY}_${userId}`, step);
	console.log('✅ Onboarding step set for user:', userId, 'step:', step);
}

/**
 * Mark onboarding as completed for a user
 * @param {string} userId - User ID to mark as completed
 */
export function markOnboardingCompleted(userId) {
	if (!userId) return;
	
	localStorage.setItem(`${ONBOARDING_COMPLETED_KEY}_${userId}`, 'true');
	localStorage.setItem(`${ONBOARDING_STEP_KEY}_${userId}`, 'completed');
	console.log('✅ Onboarding marked as completed for user:', userId);
}

/**
 * Clear onboarding completion status (useful for testing)
 * @param {string} userId - User ID to clear status for
 */
export function clearOnboardingStatus(userId) {
	if (!userId) return;
	
	localStorage.removeItem(`${ONBOARDING_COMPLETED_KEY}_${userId}`);
	localStorage.removeItem(`${ONBOARDING_STEP_KEY}_${userId}`);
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

/**
 * Get current onboarding step (with backend + local fallback)
 * @param {Object} user - User object from AuthContext
 * @returns {string|null} Current step or null
 */
export function getCurrentOnboardingStep(user) {
	if (!user) return null;
	
	// First check backend data (most reliable)
	const backendStep = user.onboarding_step || user.onboardingStep || user.currentStep;
	if (backendStep) {
		return backendStep;
	}
	
	// Fallback to local storage
	const userId = user.id || user._id || user.email;
	return getOnboardingStep(userId);
}

/**
 * Determine which onboarding step/route to redirect to based on progress
 * @param {Object} user - User object from AuthContext
 * @param {Object} progressData - Optional progress data from API
 * @returns {string} Route to redirect to
 */
export function getOnboardingRedirectRoute(user, progressData = null) {
	if (!user) return '/signup?tab=signup';
	
	// First check if onboarding is completed from backend data (most reliable)
	if (progressData?.completed === true) {
		return '/app'; // Go to dashboard
	}
	
	// Also check user object for completion status
	if (hasCompletedOnboarding(user)) {
		return '/app'; // Go to dashboard
	}
	
	// Get current step from backend data first, then fallback to user object
	const currentStep = progressData?.currentStep || getCurrentOnboardingStep(user);
	
	// Map steps to routes
	const stepRouteMap = {
		'email_verified': '/onboarding/step-1',
		'step1': '/onboarding/step-1',
		'step2': '/onboarding/step-2',
		'step3': '/onboarding/step-3',
		'step4': '/onboarding/step-4',
		'step5': '/onboarding/step-5',
		'step6': '/onboarding/step-6',
		'step7': '/onboarding/step-7',
		'bank_connected': '/onboarding/step-4', // After bank connection, go to step 4
		'unit_connected': '/onboarding/step-5', // After unit connection, go to step 5
		'completed': '/app'
	};
	
	// If we have a step, redirect to it
	if (currentStep && stepRouteMap[currentStep]) {
		return stepRouteMap[currentStep];
	}
	
	// Default: start from step 1
	return '/onboarding/step-1';
}

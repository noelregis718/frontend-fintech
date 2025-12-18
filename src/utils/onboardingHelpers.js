/**
 * Calculate progress percentage based on step number
 * @param {string} step - Step identifier (e.g., 'step1', 'step2', etc.)
 * @returns {number} Progress percentage (0-100)
 */
export function getProgressPercentage(step) {
  const stepMap = {
    'email_verified': 1,
    'step1': 1,
    'step2': 2,
    'step3': 3,
    'step4': 4,
    'step5': 5,
    'step6': 6,
    'step7': 7,
    'bank_connected': 3,
    'unit_connected': 4,
    'completed': 100
  };

  const stepNumber = stepMap[step] || 0;
  return (stepNumber / 7) * 100;
}

/**
 * Get step number from step identifier
 * @param {string} step - Step identifier
 * @returns {number} Step number (1-7)
 */
export function getStepNumber(step) {
  const stepMap = {
    'email_verified': 1,
    'step1': 1,
    'step2': 2,
    'step3': 3,
    'step4': 4,
    'step5': 5,
    'step6': 6,
    'step7': 7,
    'bank_connected': 3,
    'unit_connected': 4
  };

  return stepMap[step] || 1;
}


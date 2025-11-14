/**
 * Field Mapping Utility
 * Provides consistent transformation between frontend and backend field names
 * Converts snake_case (frontend) to camelCase (backend)
 */

/**
 * Field mappings from frontend (snake_case) to backend (camelCase)
 */
export const fieldMappings = {
    savingsGoal: {
        title: 'title',
        name: 'title', // Alternative frontend field
        target_amount: 'targetAmount',
        targetAmount: 'targetAmount', // Accept both formats
        current_amount: 'currentAmount',
        currentAmount: 'currentAmount',
        target_date: 'targetDate',
        targetDate: 'targetDate',
        monthly_contribution: 'monthlyContribution',
        monthlyContribution: 'monthlyContribution',
        contribution_source: 'contributionSource',
        contributionSource: 'contributionSource',
        auto_contribute: 'autoContribute',
        autoContribute: 'autoContribute',
        is_active: 'isActive',
        isActive: 'isActive',
        is_recurring: 'isRecurring',
        isRecurring: 'isRecurring',
        priority: 'priority',
        category: 'category',
        description: 'description',
    },

    bill: {
        title: 'title',
        name: 'name',
        amount: 'amount',
        category: 'category',
        frequency: 'frequency',
        next_due_date: 'nextDueDate',
        nextDueDate: 'nextDueDate',
        due_date: 'nextDueDate',
        dueDate: 'nextDueDate',
        is_recurring: 'isRecurring',
        isRecurring: 'isRecurring',
        autopay_enabled: 'autopayEnabled',
        autopayEnabled: 'autopayEnabled',
        vendor: 'merchant',
        merchant: 'merchant',
        description: 'description',
        notification_days_before: 'notificationDaysBefore',
        notificationDaysBefore: 'notificationDaysBefore',
        late_fee_amount: 'lateFeeAmount',
        lateFeeAmount: 'lateFeeAmount',
    },

    transaction: {
        description: 'description',
        amount: 'amount',
        merchant: 'merchant',
        category: 'category',
        type: 'type',
        date: 'date',
        is_recurring: 'isRecurring',
        isRecurring: 'isRecurring',
        tax_deductible: 'taxDeductible',
        taxDeductible: 'taxDeductible',
        tags: 'tags',
        notes: 'notes',
        metadata: 'metadata',
    },

    user: {
        full_name: 'fullName',
        fullName: 'fullName',
        first_name: 'firstName',
        firstName: 'firstName',
        last_name: 'lastName',
        lastName: 'lastName',
        email: 'email',
        phone: 'phone',
        avatar: 'avatar',
        date_of_birth: 'dateOfBirth',
        dateOfBirth: 'dateOfBirth',
        monthly_income: 'monthlyIncome',
        monthlyIncome: 'monthlyIncome',
        savings_target: 'savingsTarget',
        savingsTarget: 'savingsTarget',
        risk_tolerance: 'riskTolerance',
        riskTolerance: 'riskTolerance',
        financial_goals: 'financialGoals',
        financialGoals: 'financialGoals',
        preferences: 'preferences',
    },
};

/**
 * Transform data from frontend format to backend format
 * Handles both snake_case and camelCase inputs
 * @param {Object} data - Data to transform
 * @param {string} entityType - Type of entity (e.g., 'savingsGoal', 'bill', 'transaction')
 * @param {Object} additionalFields - Additional fields to include (not in mapping)
 * @returns {Object} Transformed data with backend field names
 */
export function transformToBackend(data, entityType, additionalFields = {}) {
    if (!data || typeof data !== 'object') {
        console.warn(`⚠️ transformToBackend: Invalid data provided`, data);
        return additionalFields;
    }

    const mapping = fieldMappings[entityType];
    if (!mapping) {
        console.warn(`⚠️ transformToBackend: No mapping found for entity type '${entityType}'`);
        // Return data as-is if no mapping exists
        return { ...data, ...additionalFields };
    }

    const result = {};

    // Process each field in the input data
    Object.entries(data).forEach(([inputKey, inputValue]) => {
        // Skip undefined and null values
        if (inputValue === undefined || inputValue === null) {
            return;
        }

        // Look up the backend field name
        const backendKey = mapping[inputKey];

        if (backendKey) {
            // Use mapped field name
            result[backendKey] = inputValue;
        } else if (mapping[inputKey] === inputKey) {
            // Field passes through as-is (already in correct format)
            result[inputKey] = inputValue;
        } else {
            // Field not in mapping - include as-is (could be a new field)
            result[inputKey] = inputValue;
        }
    });

    // Add any additional fields
    Object.entries(additionalFields).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            result[key] = value;
        }
    });

    return result;
}

/**
 * Clean transformation - only includes mapped fields, skips unknown ones
 * @param {Object} data - Data to transform
 * @param {string} entityType - Type of entity
 * @returns {Object} Cleaned transformed data
 */
export function transformToBackendStrict(data, entityType) {
    if (!data || typeof data !== 'object') {
        return {};
    }

    const mapping = fieldMappings[entityType];
    if (!mapping) {
        console.warn(`⚠️ transformToBackendStrict: No mapping found for entity type '${entityType}'`);
        return {};
    }

    const result = {};
    const mappedBackendFields = new Set(Object.values(mapping));

    // Only include fields that are in the mapping
    Object.entries(data).forEach(([inputKey, inputValue]) => {
        if (inputValue === undefined || inputValue === null) {
            return;
        }

        const backendKey = mapping[inputKey];
        if (backendKey && mappedBackendFields.has(backendKey)) {
            result[backendKey] = inputValue;
        }
    });

    return result;
}

/**
 * Get the backend field name for a frontend field
 * @param {string} frontendField - Frontend field name (snake_case or camelCase)
 * @param {string} entityType - Type of entity
 * @returns {string|null} Backend field name or null if not found
 */
export function getBackendFieldName(frontendField, entityType) {
    const mapping = fieldMappings[entityType];
    if (!mapping) {
        return null;
    }
    return mapping[frontendField] || null;
}

/**
 * Validate data against a mapping schema
 * @param {Object} data - Data to validate
 * @param {string} entityType - Type of entity
 * @returns {Object} { valid: boolean, errors: string[], warnings: string[] }
 */
export function validateData(data, entityType) {
    const errors = [];
    const warnings = [];

    if (!data || typeof data !== 'object') {
        errors.push(`Invalid data: expected object, got ${typeof data}`);
        return { valid: false, errors, warnings };
    }

    const mapping = fieldMappings[entityType];
    if (!mapping) {
        warnings.push(`No validation schema found for entity type '${entityType}'`);
        return { valid: true, errors, warnings };
    }

    // Check for unknown fields
    Object.keys(data).forEach(key => {
        if (!mapping[key]) {
            warnings.push(`Unknown field '${key}' for entity type '${entityType}'`);
        }
    });

    return {
        valid: errors.length === 0,
        errors,
        warnings,
    };
}

export default {
    transformToBackend,
    transformToBackendStrict,
    getBackendFieldName,
    validateData,
    fieldMappings,
};

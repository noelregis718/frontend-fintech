export const UNIT_SOURCE_OF_INCOME_OPTIONS = [
    { value: 'EmploymentOrPayrollIncome', label: 'Employment or Payroll' },
    { value: 'PartTimeOrContractorIncome', label: 'Part-Time or Contractor' },
    { value: 'InheritancesAndGifts', label: 'Inheritances & Gifts' },
    { value: 'PersonalInvestments', label: 'Personal Investments' },
    { value: 'BusinessOwnershipInterests', label: 'Business Ownership Interests' },
    { value: 'GovernmentBenefits', label: 'Government Benefits' },
    { value: 'Other', label: 'Other' }
];

export const UNIT_OCCUPATION_OPTIONS = [
    { value: 'ArchitectOrEngineer', label: 'Architect or Engineer' },
    { value: 'BusinessAnalystAccountantOrFinancialAdvisor', label: 'Business Analyst / Accountant / Financial Advisor' },
    { value: 'CommunityAndSocialServicesWorker', label: 'Community & Social Services Worker' },
    { value: 'ConstructionMechanicOrMaintenanceWorker', label: 'Construction / Mechanic / Maintenance Worker' },
    { value: 'Doctor', label: 'Doctor' },
    { value: 'Educator', label: 'Educator' },
    { value: 'EntertainmentSportsArtsOrMedia', label: 'Entertainment / Sports / Arts / Media' },
    { value: 'ExecutiveOrManager', label: 'Executive or Manager' },
    { value: 'FarmerFishermanForestWorker', label: 'Farmer / Fisherman / Forest Worker' },
    { value: 'FoodServiceWorker', label: 'Food Service Worker' },
    { value: 'GigWorker', label: 'Gig Worker' },
    { value: 'HospitalityOfficeOrAdministrativeSupportWorker', label: 'Hospitality / Office / Administrative Support' },
    { value: 'HouseholdManager', label: 'Household Manager' },
    { value: 'JanitorHousekeeperLandscaper', label: 'Janitor / Housekeeper / Landscaper' },
    { value: 'Lawyer', label: 'Lawyer' },
    { value: 'ManufacturingOrProductionWorker', label: 'Manufacturing or Production Worker' },
    { value: 'MilitaryOrPublicSafety', label: 'Military or Public Safety' },
    { value: 'NurseHealthcareTechnicianOrHealthcareSupportWorker', label: 'Nurse / Healthcare Technician / Support Worker' },
    { value: 'PersonalCareOrServiceWorker', label: 'Personal Care or Service Worker' },
    { value: 'PilotDriverOperator', label: 'Pilot / Driver / Operator' },
    { value: 'SalesRepresentativeBrokerAgent', label: 'Sales Representative / Broker / Agent' },
    { value: 'ScientistOrTechnologist', label: 'Scientist or Technologist' },
    { value: 'Student', label: 'Student' },
    { value: 'Other', label: 'Other' }
];

export const UNIT_ANNUAL_INCOME_OPTIONS = [
    { value: 'UpTo10k', label: 'Up to $10k' },
    { value: 'Between10kAnd25k', label: '$10k - $25k' },
    { value: 'Between25kAnd50k', label: '$25k - $50k' },
    { value: 'Between50kAnd100k', label: '$50k - $100k' },
    { value: 'Between100kAnd250k', label: '$100k - $250k' },
    { value: 'Over250k', label: 'Over $250k' }
];

export const US_STATE_OPTIONS = [
    { value: 'AL', label: 'Alabama' },
    { value: 'AK', label: 'Alaska' },
    { value: 'AZ', label: 'Arizona' },
    { value: 'AR', label: 'Arkansas' },
    { value: 'CA', label: 'California' },
    { value: 'CO', label: 'Colorado' },
    { value: 'CT', label: 'Connecticut' },
    { value: 'DE', label: 'Delaware' },
    { value: 'FL', label: 'Florida' },
    { value: 'GA', label: 'Georgia' },
    { value: 'HI', label: 'Hawaii' },
    { value: 'ID', label: 'Idaho' },
    { value: 'IL', label: 'Illinois' },
    { value: 'IN', label: 'Indiana' },
    { value: 'IA', label: 'Iowa' },
    { value: 'KS', label: 'Kansas' },
    { value: 'KY', label: 'Kentucky' },
    { value: 'LA', label: 'Louisiana' },
    { value: 'ME', label: 'Maine' },
    { value: 'MD', label: 'Maryland' },
    { value: 'MA', label: 'Massachusetts' },
    { value: 'MI', label: 'Michigan' },
    { value: 'MN', label: 'Minnesota' },
    { value: 'MS', label: 'Mississippi' },
    { value: 'MO', label: 'Missouri' },
    { value: 'MT', label: 'Montana' },
    { value: 'NE', label: 'Nebraska' },
    { value: 'NV', label: 'Nevada' },
    { value: 'NH', label: 'New Hampshire' },
    { value: 'NJ', label: 'New Jersey' },
    { value: 'NM', label: 'New Mexico' },
    { value: 'NY', label: 'New York' },
    { value: 'NC', label: 'North Carolina' },
    { value: 'ND', label: 'North Dakota' },
    { value: 'OH', label: 'Ohio' },
    { value: 'OK', label: 'Oklahoma' },
    { value: 'OR', label: 'Oregon' },
    { value: 'PA', label: 'Pennsylvania' },
    { value: 'RI', label: 'Rhode Island' },
    { value: 'SC', label: 'South Carolina' },
    { value: 'SD', label: 'South Dakota' },
    { value: 'TN', label: 'Tennessee' },
    { value: 'TX', label: 'Texas' },
    { value: 'UT', label: 'Utah' },
    { value: 'VT', label: 'Vermont' },
    { value: 'VA', label: 'Virginia' },
    { value: 'WA', label: 'Washington' },
    { value: 'WV', label: 'West Virginia' },
    { value: 'WI', label: 'Wisconsin' },
    { value: 'WY', label: 'Wyoming' }
];

export const ZIP_CODE_REGEX = /^\d{5}(?:-\d{4})?$/;

export const normalizePostalCodeForUnit = (postalCode) => {
    if (!postalCode) return '';
    const cleaned = String(postalCode).trim().replace(/-/g, '');
    return cleaned.substring(0, 5);
};

import { AlertTriangle, DollarSign, Plane, Home, Car, GraduationCap, Umbrella, LayoutGrid } from "lucide-react";

export const categories = [
    { value: "emergency", label: "Emergency Fund", color: "bg-red-100 text-red-800", icon: AlertTriangle, iconColor: "text-red-500" },
    { value: "general", label: "General Savings", color: "bg-yellow-100 text-yellow-800", icon: DollarSign, iconColor: "text-yellow-600" },
    { value: "vacation", label: "Vacation", color: "bg-blue-100 text-blue-800", icon: Plane, iconColor: "text-blue-500" },
    { value: "house", label: "Home Down Payment", color: "bg-green-100 text-green-800", icon: Home, iconColor: "text-green-600" },
    { value: "car", label: "Car Purchase", color: "bg-orange-100 text-orange-800", icon: Car, iconColor: "text-orange-500" },
    { value: "education", label: "Education", color: "bg-purple-100 text-purple-800", icon: GraduationCap, iconColor: "text-purple-500" },
    { value: "retirement", label: "Retirement", color: "bg-pink-100 text-pink-800", icon: Umbrella, iconColor: "text-pink-500" },
    { value: "other", label: "Other", color: "bg-gray-100 text-gray-800", icon: LayoutGrid, iconColor: "text-gray-500" }
];

export const resolveCategoryInfo = (goal) => {
    if (!goal) return categories.find(c => c.value === 'other');
    let value = (goal.category || '').toString().toLowerCase();
    const aliasMap = {
        home: 'house',
        mortgage: 'house',
        'home-loan': 'house',
        'home_loan': 'house',
        homeloan: 'house',
        'home-down-payment': 'house',
        'home_down_payment': 'house',
        homedownpayment: 'house',
        'house-down-payment': 'house',
        'house_down_payment': 'house',
        downpayment: 'house',
    };
    if (aliasMap[value]) value = aliasMap[value];
    let info = categories.find(c => c.value === value);
    if (!info) {
        const title = (goal.title || '').toLowerCase();
        if (title.includes('home') || title.includes('house') || title.includes('mortgage') || title.includes('down payment')) {
            info = categories.find(c => c.value === 'house');
        } else if (title.includes('vacation') || title.includes('travel')) {
            info = categories.find(c => c.value === 'vacation');
        } else if (title.includes('emergency')) {
            info = categories.find(c => c.value === 'emergency');
        } else if (title.includes('education') || title.includes('college') || title.includes('tuition')) {
            info = categories.find(c => c.value === 'education');
        } else if (title.includes('car') || title.includes('auto')) {
            info = categories.find(c => c.value === 'car');
        }
    }
    if (!info) {
        const genericLabel = (goal.category || goal.title || 'Goal')
            .toString()
            .replace(/[-_]+/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase());
        info = { label: genericLabel, color: 'bg-gray-100 text-gray-800' };
    }
    return info;
};

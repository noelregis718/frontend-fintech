import React from 'react';

const UserSidebar = ({ openPanel, setOpenPanel }) => {
    const menuItems = [
        { id: 'userDetails', label: 'User Details', sublabel: 'Manage your personal information', color: 'purple' },
        { id: 'kyc', label: 'Unit KYC Details', sublabel: 'Verification and compliance', color: 'blue' },
        { id: 'bank', label: 'Bank Connections', sublabel: 'Manage connected accounts', color: 'green' },
        { id: 'activity', label: 'Recent Activity', sublabel: 'View your account activity', color: 'orange' },
        { id: 'security', label: 'Security', sublabel: 'Password, 2FA, and account security', color: 'red' },
        { id: 'memory', label: 'Memory', sublabel: 'Manage personalization', color: 'purple' },
        { id: 'account', label: 'Account', sublabel: 'Manage session and sign out', color: 'gray' },
    ];

    const getColorClasses = (id, color) => {
        if (openPanel !== id) return 'hover:bg-gray-50';

        const maps = {
            purple: 'bg-purple-50 border border-purple-200',
            blue: 'bg-blue-50 border border-blue-200',
            green: 'bg-green-50 border border-green-200',
            orange: 'bg-orange-50 border border-orange-200',
            red: 'bg-red-50 border border-red-200',
            gray: 'bg-gray-100 border border-gray-300'
        };
        return maps[color] || maps.purple;
    };

    return (
        <div className="w-full lg:w-1/3 lg:border-r border-gray-200 p-6 bg-white">
            <h2 className="text-[23px] font-black text-black tracking-tight mb-4">Settings</h2>

            <div className="space-y-1">
                {menuItems.map((item) => (
                    <button
                        key={item.id}
                        onClick={() => setOpenPanel(item.id)}
                        className={`w-full flex items-center justify-between p-4 rounded-lg transition-colors group ${getColorClasses(item.id, item.color)}`}
                    >
                        <div className="flex items-start gap-3">
                            <div className="text-left">
                                <div className={`text-[18.5px] font-black ${openPanel === item.id ? 'text-purple-900' : 'text-black'}`}>
                                    {item.label}
                                </div>
                                <div className="text-sm text-gray-500">{item.sublabel}</div>
                            </div>
                        </div>
                        <svg className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                    </button>
                ))}
            </div>
        </div>
    );
};

export default UserSidebar;

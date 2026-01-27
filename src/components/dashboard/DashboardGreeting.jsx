import React from 'react';
import { motion } from 'framer-motion';

export default function DashboardGreeting({
  user = null,
  timePeriod = 'month',
  onTimePeriodChange
}) {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  const getUserName = () => {
    const fullName = user?.fullName || user?.full_name || '';
    const firstName = user?.firstName || '';

    if (firstName) return firstName;
    if (fullName) return fullName.split(' ')[0];
    if (user?.email) return user.email.split('@')[0];
    return 'User';
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
      className="mb-0"
    >
      <div className="flex flex-col">
        <h1 className="text-[17.5px] font-bold text-gray-900 leading-tight">
          {getGreeting()}, {getUserName()}!
        </h1>
        <p className="text-gray-600 text-[13.5px] font-medium leading-tight">
          Here's your financial summary
        </p>
      </div>
    </motion.div>
  );
}


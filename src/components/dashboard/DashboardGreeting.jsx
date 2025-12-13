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
    const firstName = user?.firstName || user?.first_name || '';
    
    if (firstName) return firstName;
    if (fullName) return fullName.split(' ')[0];
    if (user?.email) return user.email.split('@')[0];
    return 'User';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mb-3"
    >
      <div>
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
          {getGreeting()}, {getUserName()}!
        </h1>
        <p className="text-gray-600 text-base">
          Here's a summary of your financial status and recent transactions.
        </p>
      </div>
    </motion.div>
  );
}


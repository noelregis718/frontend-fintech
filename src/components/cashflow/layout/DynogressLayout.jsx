import React from 'react';
import { motion } from 'framer-motion';
import TransactionStatusMix from '../transactions/TransactionStatusMix';
import AvoidableExpensesList from '../transactions/AvoidableExpensesList';
import ByCategoryRadar from '../transactions/ByCategoryRadar';
import BasicDatePicker from '../../ui/calendar-1';

const DynogressLayout = ({ transactions, forecastData, bills }) => {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left tile */}
            <motion.div whileHover={{ y: -5 }} transition={{ duration: 0.3 }} className="relative rounded-2xl overflow-hidden hover:shadow-2xl transition-all duration-300 bg-white border border-slate-100 shadow-xl">
                <TransactionStatusMix transactions={transactions} forecastData={forecastData} bills={bills} />
            </motion.div>

            {/* Middle column */}
            <div className="flex flex-col gap-8">
                <AvoidableExpensesList transactions={transactions} />
                <motion.div whileHover={{ y: -5 }} transition={{ duration: 0.3 }} className="relative rounded-2xl overflow-hidden hover:shadow-2xl transition-all duration-300 bg-white border border-slate-100 shadow-xl">
                    <BasicDatePicker forecastData={forecastData} transactions={transactions} />
                </motion.div>
            </div>

            {/* Right tile */}
            <motion.div whileHover={{ y: -5 }} transition={{ duration: 0.3 }} className="relative rounded-2xl overflow-hidden hover:shadow-2xl transition-all duration-300 bg-white border border-slate-100 shadow-xl">
                <ByCategoryRadar transactions={transactions} />
            </motion.div>
        </div>
    );
};

export default DynogressLayout;

import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, TrendingUp, Target } from "lucide-react";
import { motion } from "framer-motion";

export default function WelcomeCard({ user }) {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Card className="relative overflow-hidden border-0 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white shadow-2xl">
        <div className="absolute inset-0 bg-black/10" />
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-32 translate-x-32" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-24 -translate-x-24" />
        
        <CardContent className="relative p-8">
          <div className="flex items-start justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-yellow-300" />
                <span className="text-sm font-medium text-white/80">AI INSIGHTS</span>
              </div>
              
              <div>
                <h2 className="text-3xl font-bold mb-2">
                  {getGreeting()}, {(() => {
                    // Try multiple ways to get the user's first name
                    const fullName = user?.fullName || user?.full_name || '';
                    const firstName = user?.firstName || user?.first_name || '';
                    
                    if (firstName) return firstName;
                    if (fullName) return fullName.split(' ')[0];
                    if (user?.email) return user.email.split('@')[0];
                    return 'there';
                  })()}!
                </h2>
                <p className="text-xl text-white/90 leading-relaxed">
                  You're on track to save <span className="font-bold text-yellow-300">$347</span> this month.
                  Keep up the great work! 🎯
                </p>
              </div>

              <div className="flex gap-4 pt-4">
                <div className="flex items-center gap-2 text-sm">
                  <TrendingUp className="w-4 h-4 text-green-300" />
                  <span>+12% vs last month</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Target className="w-4 h-4 text-blue-300" />
                  <span>3 goals active</span>
                </div>
              </div>
            </div>

            <Button 
              variant="secondary" 
              className="bg-white/20 hover:bg-white/30 text-white border-white/20 backdrop-blur-sm"
            >
              View Details
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

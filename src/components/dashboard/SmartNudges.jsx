import React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { 
  Gift, 
  Star, 
  Zap,
  Target,
  DollarSign,
  TrendingUp
} from "lucide-react";

export default function SmartNudges() {
  return (
    <Card className="border-0 shadow-sm bg-white">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gift className="w-6 h-6 text-indigo-600" />
            <span className="text-base font-bold text-gray-800 whitespace-nowrap">Smart Nudges</span>
          </div>
          <div className="flex items-center gap-2">
            <motion.div
              whileHover={{
                scale: 1.05
              }}
              transition={{
                duration: 0.2,
                ease: "easeInOut"
              }}
              className="cursor-pointer"
            >
              <Badge className="bg-purple-100 text-purple-700 text-xs font-medium whitespace-nowrap focus:outline-none focus:ring-0 hover:bg-purple-100 hover:text-purple-700">
                <Star className="w-3 h-3 mr-1" />
                0 pts
              </Badge>
            </motion.div>
            <motion.div
              whileHover={{
                scale: 1.05
              }}
              transition={{
                duration: 0.2,
                ease: "easeInOut"
              }}
              className="cursor-pointer"
            >
              <Badge className="bg-yellow-100 text-yellow-700 text-xs font-medium whitespace-nowrap focus:outline-none focus:ring-0 hover:bg-yellow-100 hover:text-yellow-700">
                <Zap className="w-3 h-3 mr-1" />
                0 day streak
              </Badge>
            </motion.div>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center py-8">
          <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Gift className="w-7 h-7 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-3">All Caught Up!</h3>
          <p className="text-gray-600 text-sm mb-3">
            No new nudges right now. Keep up the great financial habits!
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center pt-3">
          <div>
            <p className="text-sm text-gray-500 mb-1">Goals on Track</p>
            <p className="font-semibold text-gray-800">0</p>
          </div>
          <div>
            <p className="text-sm text-gray-500 mb-1 whitespace-nowrap">Saved This Month</p>
            <p className="font-semibold text-green-600">$0</p>
          </div>
          <div>
            <p className="text-sm text-gray-500 mb-1">On Budget</p>
            <p className="font-semibold text-blue-600">0%</p>
          </div>
        </div>
        
        {/* Additional spacing to match AI Financial Insights height */}
        <div className="pt-4"></div>
      </CardContent>
    </Card>
  );
}

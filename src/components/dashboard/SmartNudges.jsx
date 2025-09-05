import React from 'react';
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
import { motion } from "framer-motion";

export default function SmartNudges() {
  return (
    <Card className="border-0 shadow-sm bg-white">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Gift className="w-6 h-6 text-indigo-600" />
            <span className="text-xl font-bold text-gray-800">Smart Nudges</span>
          </div>
          <div className="flex items-center gap-2">
            <Badge className="bg-purple-100 text-purple-700 text-xs font-medium whitespace-nowrap">
              <Star className="w-3 h-3 mr-1" />
              0 pts
            </Badge>
            <Badge className="bg-yellow-100 text-yellow-700 text-xs font-medium whitespace-nowrap">
              <Zap className="w-3 h-3 mr-1" />
              0 day streak
            </Badge>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center py-6">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Gift className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">All Caught Up!</h3>
          <p className="text-gray-600 text-sm">
            No new nudges right now. Keep up the great financial habits!
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-sm text-gray-500 mb-1">Goals on Track</p>
            <p className="font-semibold text-gray-800">0</p>
          </div>
          <div>
            <p className="text-sm text-gray-500 mb-1">Saved This Month</p>
            <p className="font-semibold text-green-600">$0</p>
          </div>
          <div>
            <p className="text-sm text-gray-500 mb-1">On Budget</p>
            <p className="font-semibold text-blue-600">0%</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

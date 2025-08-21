import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Target, Plus, Calendar, DollarSign } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { format } from "date-fns";

export default function GoalsProgress({ goals }) {
  const displayGoals = goals?.slice(0, 3) || [];

  const categoryColors = {
    emergency: "bg-red-100 text-red-800",
    vacation: "bg-blue-100 text-blue-800",
    house: "bg-green-100 text-green-800",
    car: "bg-purple-100 text-purple-800",
    education: "bg-yellow-100 text-yellow-800",
    retirement: "bg-indigo-100 text-indigo-800",
    other: "bg-gray-100 text-gray-800"
  };

  if (!goals || goals.length === 0) {
    return (
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="w-6 h-6 text-purple-600" />
              Savings Goals
            </div>
            <Link to={createPageUrl("Goals")}>
              <Button size="sm" className="bg-gradient-to-r from-purple-600 to-indigo-600">
                <Plus className="w-4 h-4 mr-2" />
                Create Goal
              </Button>
            </Link>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Target className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No Goals Yet</h3>
            <p className="text-gray-500 mb-4">Set your first savings goal to start building wealth</p>
            <Link to={createPageUrl("Goals")}>
              <Button className="bg-gradient-to-r from-purple-600 to-indigo-600">
                Get Started
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="w-6 h-6 text-purple-600" />
            Savings Goals
          </div>
          <Link to={createPageUrl("Goals")}>
            <Button size="sm" variant="outline">
              View All
            </Button>
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {displayGoals.map((goal, index) => {
            const currentAmount = Number(goal?.current_amount) || 0;
            const targetAmount = Number(goal?.target_amount) || 1; // avoid divide-by-zero
            const progressPercent = Math.max(0, Math.min(100, (currentAmount / targetAmount) * 100));
            const remaining = Math.max(0, targetAmount - currentAmount);
            
            return (
              <motion.div
                key={goal.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="p-4 rounded-xl bg-gradient-to-r from-gray-50 to-white border border-gray-100"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold text-gray-900">{goal.title}</h4>
                      <Badge className={categoryColors[goal.category] || categoryColors.other}>
                        {goal.category}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600">{goal.description}</p>
                  </div>
                  <div className="text-right ml-4">
                    <p className="text-sm font-bold text-gray-900">
                      ${goal.current_amount?.toLocaleString() || 0}
                    </p>
                    <p className="text-xs text-gray-500">
                      of ${goal.target_amount?.toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-gray-600">
                      <span>{Math.round(progressPercent)}% complete</span>
                      <span>${remaining?.toLocaleString()} remaining</span>
                    </div>
                    <Progress value={progressPercent} className="h-2" />
                  </div>

                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      <span>Target: {(() => { const d = new Date(goal?.target_date); return isNaN(d.getTime()) ? '-' : format(d, "MMM d, yyyy"); })()}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <DollarSign className="w-3 h-3" />
                      <span>${goal.monthly_contribution || 0}/month</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

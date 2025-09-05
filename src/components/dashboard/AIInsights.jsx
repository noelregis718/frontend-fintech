import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { 
  Brain, 
  AlertTriangle, 
  CheckCircle, 
  Zap,
  ArrowRight
} from "lucide-react";
import { motion } from "framer-motion";

export default function AIInsights({ forecast }) {
  const insights = [
    {
      type: "optimization",
      icon: Zap,
      title: "Smart Savings Boost",
      description: "You could save an extra $0 this month by optimizing bill payment timing.",
      impact: "",
      color: "text-blue-600 bg-blue-100 border-gray-200",
    },
    {
      type: "warning",
      icon: AlertTriangle,
      title: "Cash Flow Alert",
      description: "Your bill payment might cause a tight week. We can reschedule it.",
      impact: "Avoid overdraft risk",
      color: "text-orange-600 bg-orange-100 border-gray-200",
    },
    {
      type: "success",
      icon: CheckCircle,
      title: "Goal Achievement",
      description: "You're on track to reach your Emergency Fund goal 0 months early.",
      impact: "",
      color: "text-green-600 bg-green-100 border-gray-200",
    }
  ];

  return (
    <Card className="border-0 shadow-sm bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          <Brain className="w-6 h-6 text-indigo-600" />
            <span className="text-lg font-semibold text-gray-800">AI Financial Insights</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
          {insights.map((insight, index) => (
          <motion.div
            key={insight.title}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
              className={`group flex items-start gap-3 p-3 rounded-lg border ${insight.color}`}
          >
            <div className={`p-3 rounded-full ${insight.color.split(' ')[1]}`}>
                <insight.icon className={`w-4 h-4 ${insight.color.split(' ')[0]}`} />
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-gray-900">
                  {insight.title}
                </h4>
                {insight.impact && (
                  <p className={`font-semibold text-sm ${insight.color.split(' ')[0]}`}>
                    {insight.impact}
                  </p>
                )}
              </div>
                <p className="text-gray-600 text-sm leading-relaxed">
                {insight.description}
              </p>
              <Button 
                variant="link" 
                size="sm" 
                className="p-0 h-auto text-indigo-600 -ml-1"
              >
                Learn More
                <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            </div>
          </motion.div>
        ))}
      </CardContent>
    </Card>
  );
}

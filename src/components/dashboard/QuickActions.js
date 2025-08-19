import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Target, MessageCircle, TrendingUp, Zap, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";

export default function QuickActions() {
  const actions = [
    {
      title: "Set New Goal",
      description: "Create a savings goal",
      icon: Target,
      link: createPageUrl("Goals"),
      gradient: "from-purple-500 to-indigo-600",
      delay: 0
    },
    {
      title: "Chat with AI",
      description: "Get financial advice",
      icon: MessageCircle,
      link: createPageUrl("Chat"),
      gradient: "from-blue-500 to-cyan-600",
      delay: 0.1
    },
    {
      title: "View Insights",
      description: "Analyze your spending",
      icon: TrendingUp,
      link: createPageUrl("Insights"),
      gradient: "from-green-500 to-emerald-600",
      delay: 0.2
    }
  ];

  return (
    <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl font-bold">
          <Zap className="w-6 h-6 text-yellow-500" />
          Quick Actions
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4">
          {actions.map((action, index) => (
            <motion.div
              key={action.title}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: action.delay }}
            >
              <Link to={action.link}>
                <div className="group p-4 rounded-xl border border-gray-100 hover:border-transparent hover:shadow-lg transition-all duration-300 cursor-pointer bg-gradient-to-r hover:from-gray-50 hover:to-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl bg-gradient-to-r ${action.gradient} shadow-lg`}>
                        <action.icon className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 group-hover:text-gray-800">
                          {action.title}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {action.description}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors duration-300" />
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

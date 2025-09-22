import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Switch } from "../ui/switch";
import { 
  Zap, 
  Target, 
  CreditCard, 
  TrendingUp, 
  Settings
} from "lucide-react";
import { motion } from "framer-motion";

export default function SmartAutomations() {
  const navigate = useNavigate();
  
  const [automations, setAutomations] = useState([
    {
      id: 1,
      name: "Smart Bill Autopay",
      description: "AI pays bills at the optimal time to improve cash flow.",
      icon: CreditCard,
      color: "text-blue-600",
      enabled: true
    },
    {
      id: 2,
      name: "Goal-Based Auto-Savings",
      description: "Automatically allocates surplus funds to your goals.",
      icon: Target,
      color: "text-purple-600",
      enabled: true
    },
    {
      id: 3,
      name: "Expense Optimization",
      description: "Finds better deals on recurring subscriptions.",
      icon: TrendingUp,
      color: "text-green-600",
      enabled: false
    }
  ]);

  const toggleAutomation = (id) => {
    console.log('Toggling automation:', id);
    setAutomations(prevAutomations =>
      prevAutomations.map(automation =>
        automation.id === id
          ? { ...automation, enabled: !automation.enabled }
          : automation
      )
    );
  };

  const handleSettingsClick = () => {
    navigate('/user');
    // Use setTimeout to ensure scroll happens after navigation
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 100);
  };

  return (
    <Card className="border-0 shadow-sm bg-white">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Zap className="w-5 h-5 text-indigo-600" />
            <span className="text-lg font-semibold text-gray-800">AI Automations</span>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-gray-500 hover:text-gray-800 hover:bg-white cursor-pointer"
            onClick={handleSettingsClick}
          >
            <Settings className="w-5 h-5" />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1.5">
        {automations.map((automation, index) => (
          <motion.div
            key={automation.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
          >
            <div className="flex items-start gap-3 p-2 rounded-lg bg-slate-50 border border-gray-200">
              <div className={`pt-1 ${automation.color}`}>
                <automation.icon className="w-5 h-5" />
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-gray-900">
                    {automation.name}
                  </h4>
                  <button
                    onClick={() => toggleAutomation(automation.id)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full overflow-hidden cursor-pointer transition-colors ${
                      automation.enabled ? 'bg-blue-600' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                        automation.enabled ? 'translate-x-[20px]' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
                <p className="text-gray-600 text-sm">
                  {automation.description}
                </p>
              </div>
            </div>
          </motion.div>
        ))}
      </CardContent>
    </Card>
  );
}

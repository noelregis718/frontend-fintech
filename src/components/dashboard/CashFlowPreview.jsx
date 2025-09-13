import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { TrendingUp, Calendar, DollarSign, CheckCircle, Link } from "lucide-react";
import { motion } from "framer-motion";

export default function CashFlowPreview({ forecast }) {
  const navigate = useNavigate();

  const handleViewFullForecast = () => {
    navigate('/cash-flow');
  };

  return (
    <Card className="border-0 shadow-sm bg-white">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-6 h-6 text-indigo-600" />
            <span className="text-xl font-bold text-gray-800">7-Day Cash Flow</span>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            className="bg-gray-500 hover:bg-gray-600 text-white border-gray-500 hover:text-white"
            onClick={handleViewFullForecast}
          >
            View Full Forecast
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="h-60 flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto">
              <Link className="w-8 h-8 text-indigo-600" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-gray-900">Connect Your Bank Accounts</h3>
              <p className="text-gray-600 text-sm max-w-md">
                Connect your bank accounts to see your real-time cash flow forecast and financial insights.
              </p>
            </div>
            <Button className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white">
              Connect Accounts
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-sm text-gray-500 mb-1">Next Payday</p>
            <p className="font-semibold text-gray-800">-</p>
          </div>
          <div>
            <p className="text-sm text-gray-500 mb-1">Cash Runway</p>
            <p className="font-semibold text-gray-800">0 days</p>
          </div>
          <div>
            <p className="text-sm text-gray-500 mb-1">Status</p>
            <p className="font-semibold text-green-600 flex items-center justify-center gap-1">
              <CheckCircle className="w-4 h-4" /> Connected
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

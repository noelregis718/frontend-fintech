import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Brain, Zap, Loader2, X } from 'lucide-react';
import { CashFlowService } from '../../services/api/cashFlowService';
import { toast } from 'react-hot-toast';

/**
 * AI Scenario Planning Box (reusable)
 * Minimal, self-contained version of the CashFlow page box for reuse on Budget page.
 */
export default function AIScenarioPlanningBox() {
  const [scenarioAmount, setScenarioAmount] = useState('');
  const [scenarioResult, setScenarioResult] = useState(null);
  const [isScenarioModalOpen, setIsScenarioModalOpen] = useState(false);
  const [isLoadingScenario, setIsLoadingScenario] = useState(false);

  const runScenario = async () => {
    if (!scenarioAmount || isNaN(scenarioAmount)) {
      toast.error('Please enter a valid amount');
      return;
    }

    setIsLoadingScenario(true);
    try {
      const scenarioRequest = { period: 'monthly', scenarios: ['base', 'optimistic', 'pessimistic'] };
      const resp = await CashFlowService.generateScenarios(scenarioRequest);
      const data = resp?.data?.data || resp?.data || {};

      const base = data.forecasts?.base || {};
      const summary = base.summary || {};
      const runway = base.runway || {};
      const riskLevel = base.riskAssessment?.level || 'unknown';

      const spendAmount = parseFloat(scenarioAmount);
      const finalBalance = Number(summary.finalBalance ?? 0);
      const netCashFlow = Number(summary.netCashFlow ?? 0);
      const runwayDays = Number(runway.runwayDays ?? 0);

      const projectedFinalAfterSpend = finalBalance - spendAmount;
      let canAfford = false;
      let tone = 'neutral';
      if (projectedFinalAfterSpend >= 0 && runwayDays >= 30 && netCashFlow >= 0 && riskLevel !== 'high') {
        canAfford = true;
        tone = 'good';
      } else if (projectedFinalAfterSpend >= -200 && (runwayDays >= 15 || netCashFlow >= -200)) {
        canAfford = false;
        tone = 'caution';
      } else {
        canAfford = false;
        tone = 'bad';
      }

      const advice = tone === 'good'
        ? 'This spend looks manageable given your forecasted cash flow and runway.'
        : tone === 'caution'
          ? 'This spend may be okay, but runway or cash flow is tight. Proceed carefully.'
          : 'Not advisable: projected balance and risks indicate this spend could strain finances.';

      const impactMsg = `After spending ${Math.round(spendAmount)}, projected final balance: ${Math.round(projectedFinalAfterSpend)}. Runway: ${runwayDays} days. Net cash flow: ${Math.round(netCashFlow)}. Risk: ${riskLevel}.`;

      setScenarioResult({
        can_afford: canAfford,
        impact: impactMsg,
        recommendation: advice,
        alternative: canAfford ? null : 'Consider splitting this expense across months or delaying until cash flow improves.'
      });
    } catch (err) {
      toast.error('Failed to run scenario');
    } finally {
      setIsLoadingScenario(false);
    }
  };

  return (
    <Card className="border-0 shadow-sm bg-white h-full flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500 rounded-lg">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold text-gray-800">AI Scenario Planning</span>
              <p className="text-sm text-gray-600 mt-1">Test financial decisions with AI insights</p>
            </div>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 flex-1">
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-6 border border-indigo-200">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-5 h-5 text-indigo-600" />
            <span className="font-semibold text-indigo-800">Test a Financial Scenario</span>
          </div>
          <p className="text-sm text-indigo-700 mb-4">
            Enter an amount to see how it would impact your finances and get AI-powered recommendations.
          </p>

          <div className="flex gap-3">
            <div className="flex-1">
              <Input
                placeholder="Enter amount ($)"
                value={scenarioAmount}
                onChange={(e) => setScenarioAmount(e.target.value)}
                className="bg-white border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all duration-200"
              />
            </div>
            <Button
              onClick={() => { runScenario(); setIsScenarioModalOpen(true); }}
              disabled={isLoadingScenario || !scenarioAmount}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 transition-all duration-200 hover:scale-105"
            >
              {isLoadingScenario ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Brain className="w-4 h-4 mr-2" />
                  Analyze Impact
                </>
              )}
            </Button>
          </div>
        </div>

        {isScenarioModalOpen && scenarioResult && createPortal(
          <div className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60" onClick={() => setIsScenarioModalOpen(false)}>
            <div className="max-w-lg w-full bg-white rounded-xl shadow-2xl p-6" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-indigo-600" />
                  <span className="font-semibold text-gray-800">Scenario Impact</span>
                </div>
                <button className="p-2 rounded-md hover:bg-gray-100" onClick={() => setIsScenarioModalOpen(false)}>
                  <X className="w-4 h-4 text-gray-500" />
                </button>
              </div>

              <div className={`rounded-lg p-4 mb-4 ${scenarioResult.can_afford ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                <div className={`text-sm font-semibold mb-1 ${scenarioResult.can_afford ? 'text-green-800' : 'text-red-800'}`}>
                  {scenarioResult.can_afford ? '✅ Scenario Approved' : '⚠️ High Risk Scenario'}
                </div>
                <p className={`text-sm ${scenarioResult.can_afford ? 'text-green-700' : 'text-red-700'}`}>{scenarioResult.impact}</p>
              </div>

              {/* Summary badges (to mirror Cash Flow feel) */}
              <div className="flex items-center gap-2 mb-4">
                <span className={`text-xs px-2 py-1 rounded-full border ${scenarioResult.can_afford ? 'text-green-700 border-green-300 bg-green-50' : 'text-red-700 border-red-300 bg-red-50'}`}>
                  {scenarioResult.can_afford ? 'Affordability: Safe' : 'Affordability: Risky'}
                </span>
                <span className="text-xs px-2 py-1 rounded-full border text-indigo-700 border-indigo-300 bg-indigo-50">Confidence: Medium</span>
                <span className="text-xs px-2 py-1 rounded-full border text-gray-700 border-gray-300 bg-gray-50">Timeframe: Monthly</span>
              </div>

              <div className="space-y-4">
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Brain className="w-5 h-5 text-blue-600" />
                    <span className="font-semibold text-blue-800">AI Recommendation</span>
                  </div>
                  <p className="text-sm text-blue-700 mb-1">{scenarioResult.recommendation}</p>
                  {scenarioResult.alternative && (
                    <p className="text-sm text-purple-700">{scenarioResult.alternative}</p>
                  )}
                </div>

                <div className="flex justify-end">
                  <Button onClick={() => setIsScenarioModalOpen(false)} className="bg-indigo-600 text-white">Close</Button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
      </CardContent>
    </Card>
  );
}



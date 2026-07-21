/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { UserProfile, Room, SecuritySettings } from "../types";
import { Sparkles, Zap, DollarSign, Calendar, RefreshCw, KeyRound, CheckCircle2, ShieldAlert, BadgeInfo } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface AdvisorTabProps {
  profile: UserProfile;
  rooms: Room[];
  security: SecuritySettings;
  advice: AdvicePlan | null;
  setAdvice: (p: AdvicePlan | null) => void;
  completedTips: Record<string, boolean>;
  setCompletedTips: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  firebaseUser?: any;
  onOpenAuth?: () => void;
}

interface AdvicePlan {
  dailyTips: Array<{ title: string; description: string; impact: string; difficulty: string }>;
  applianceUpgrades: Array<{ room: string; currentAppliance: string; recommendedAppliance: string; estimatedCost: number; monthlySavingsUSD: number; paybackMonths: number }>;
  smartSchedules: Array<{ timeRange: string; action: string; savingsExplanation: string }>;
  estimatedSavingsUSD: number;
  securityReview: string;
  isSimulated: boolean;
}

export default function AdvisorTab({ 
  profile, 
  rooms, 
  security,
  advice,
  setAdvice,
  completedTips,
  setCompletedTips,
  firebaseUser,
  onOpenAuth
}: AdvisorTabProps) {
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const loadingMessages = [
    "Compiling appliance wattage rosters...",
    "Applying regional utility thermal multiplier weights...",
    "Consulting SDG 7 energy efficiency mathematical models...",
    "Querying Gemini-3.5-Flash smart energy advisor...",
    "Structuring behavioral schedules and payback matrices..."
  ];

  const handleGenerateAdvice = async () => {
    setLoading(true);
    setError(null);
    setLoadingStep(0);

    // Stagger loading messages for ultimate mechanical/intelligent vibes
    const interval = setInterval(() => {
      setLoadingStep((prev) => (prev + 1) % loadingMessages.length);
    }, 1200);

    try {
      const response = await fetch("/api/advisor/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, rooms, security })
      });

      if (!response.ok) {
        throw new Error("Advisory service responded with a server error.");
      }

      const data = await response.json();
      setAdvice(data);
    } catch (err: any) {
      setError(err.message || "Failed to generate recommendations. Please check server connection.");
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  const toggleTipComplete = (title: string) => {
    setCompletedTips(prev => ({
      ...prev,
      [title]: !prev[title]
    }));
  };

  return (
    <div className="space-y-6" id="advisor-tab-container">
      {/* Banner introduction */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-6" id="advisor-header-card">
        <div>
          <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-600 animate-pulse" />
            AI Smart Energy Advisor
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Leverage Google Gemini API to analyze room devices, detect loads, and get highly customized, actionable energy advice.
          </p>
        </div>
        <button
          onClick={handleGenerateAdvice}
          disabled={loading}
          className="w-full md:w-auto px-6 py-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 font-bold text-sm transition-all shadow-xs flex items-center justify-center space-x-2 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
          id="get-advisory-plan-btn"
        >
          {loading ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4 text-emerald-300" />
          )}
          <span>{advice ? "Re-evaluate Energy footprint" : "Generate Custom Advisor Plan"}</span>
        </button>
      </div>

      {/* Guest Mode Callout Notification */}
      {!firebaseUser && (
        <div className="p-4 bg-amber-50/50 border border-amber-200/60 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between text-amber-900 text-xs gap-3" id="advisor-guest-alert">
          <div className="flex items-center gap-2">
            <BadgeInfo className="h-4 w-4 text-amber-600 shrink-0" />
            <span>You are evaluating in <strong>Offline Guest Mode</strong>. Sign up to permanently sync your custom recommendations and checklist habits to your secure Firestore vault!</span>
          </div>
          <button 
            onClick={onOpenAuth}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg transition-all font-semibold whitespace-nowrap text-[11px] self-end sm:self-auto"
          >
            Sign Up Now
          </button>
        </div>
      )}

      {/* Loading Canvas */}
      {loading && (
        <div className="p-12 text-center bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col items-center justify-center space-y-4" id="advisor-loading-canvas">
          <div className="relative">
            <div className="h-12 w-12 rounded-full border-4 border-slate-100 border-t-emerald-600 animate-spin"></div>
            <Sparkles className="absolute left-3.5 top-3.5 h-5 w-5 text-emerald-500 animate-ping" />
          </div>
          <h4 className="font-bold text-slate-700">Formulating Intelligent Advisory...</h4>
          <p className="text-xs text-slate-400 font-mono animate-pulse">{loadingMessages[loadingStep]}</p>
        </div>
      )}

      {/* Error View */}
      {error && (
        <div className="p-5 bg-red-50 border border-red-100 text-red-800 rounded-xl flex items-start space-x-3" id="advisor-error-box">
          <ShieldAlert className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-semibold">Service Evaluation Interrupted</h4>
            <p className="text-xs text-red-600 mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Advice Dashboard Output */}
      {advice && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="advice-output-grid">
          
          {/* Main advice content */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Warning banner for simulation fallback */}
            {advice.isSimulated && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start space-x-3 text-amber-900"
                id="key-fallback-notice"
              >
                <KeyRound className="h-5 w-5 text-amber-600 mt-0.5 shrink-0 animate-pulse" />
                <div className="text-xs">
                  <span className="font-bold block">Running in Calibrated Local Fallback Mode</span>
                  <p className="mt-1 leading-relaxed text-amber-800">
                    Your environment currently lacks a custom <strong>GEMINI_API_KEY</strong> (or has a default stub). The advisor completed its mathematical calculations using our robust local rule engine. To activate live server-side Gemini generation, add your API key under <strong>Settings &gt; Secrets</strong> in AI Studio.
                  </p>
                </div>
              </motion.div>
            )}

            {/* Daily Tips (Actionable checklists) */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4" id="advice-tips-card">
              <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Actionable Habit Interventions
              </h4>
              <p className="text-xs text-slate-500">Tick off items to monitor your active modifications.</p>

              <div className="space-y-3">
                {advice.dailyTips.map((tip, index) => {
                  const isChecked = !!completedTips[tip.title];
                  return (
                    <div 
                      key={index}
                      className={`p-4 rounded-xl border transition-all flex items-start space-x-3 cursor-pointer select-none ${
                        isChecked 
                          ? "bg-slate-50 border-slate-200 text-slate-400" 
                          : "bg-white border-slate-200 hover:border-slate-300 text-slate-700"
                      }`}
                      onClick={() => toggleTipComplete(tip.title)}
                    >
                      <input 
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}} // toggled by clicking parent box
                        className="rounded text-emerald-600 focus:ring-emerald-500 mt-1 shrink-0"
                      />
                      <div className="flex-1">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                          <span className={`text-sm font-bold ${isChecked ? "line-through text-slate-400" : "text-slate-800"}`}>{tip.title}</span>
                          <div className="flex space-x-2 mt-1 sm:mt-0">
                            <span className="inline-block text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">{tip.impact}</span>
                            <span className="inline-block text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{tip.difficulty}</span>
                          </div>
                        </div>
                        <p className={`text-xs mt-1.5 leading-relaxed ${isChecked ? "text-slate-400" : "text-slate-500"}`}>{tip.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Smart Off-Peak Schedules */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4" id="advice-schedules-card">
              <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <Calendar className="h-4 w-4 text-emerald-600" />
                Time-of-Use Optimization Schedules
              </h4>
              <p className="text-xs text-slate-500">Align high-power tasks with utility low-demand valleys.</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {advice.smartSchedules.map((sched, index) => (
                  <div key={index} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <span className="inline-block text-[10px] font-mono font-bold bg-slate-900 text-emerald-400 px-2 py-0.5 rounded-md">
                      {sched.timeRange}
                    </span>
                    <h5 className="text-xs font-bold text-slate-800">{sched.action}</h5>
                    <p className="text-[11px] text-slate-500 leading-relaxed">{sched.savingsExplanation}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Recommended Hardware/Appliance Upgrades */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4" id="advice-upgrades-card">
              <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <Zap className="h-4 w-4 text-emerald-600" />
                Energy Star Retrofitting Recommendations
              </h4>
              <p className="text-xs text-slate-500">High-efficiency hardware alternatives with projected payback milestones.</p>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="pb-2">Zone</th>
                      <th className="pb-2">Current Draw</th>
                      <th className="pb-2">Energy Star Swap</th>
                      <th className="pb-2 text-center">Swap Cost</th>
                      <th className="pb-2 text-center">Monthly Save</th>
                      <th className="pb-2 text-right">Payback Frame</th>
                    </tr>
                  </thead>
                  <tbody>
                    {advice.applianceUpgrades.map((upg, index) => (
                      <tr key={index} className="border-b border-slate-100 hover:bg-slate-50/50">
                        <td className="py-3 font-semibold text-slate-700">{upg.room}</td>
                        <td className="py-3 text-slate-500">{upg.currentAppliance}</td>
                        <td className="py-3 text-emerald-700 font-medium">{upg.recommendedAppliance}</td>
                        <td className="py-3 text-center font-mono">${upg.estimatedCost}</td>
                        <td className="py-3 text-center font-mono text-emerald-600 font-bold">+${upg.monthlySavingsUSD}/mo</td>
                        <td className="py-3 text-right font-mono text-slate-600 font-semibold">{upg.paybackMonths} months</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

          {/* Savings sidebar overview */}
          <div className="space-y-6">
            {/* Projected savings KPI */}
            <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 text-white p-6 rounded-xl shadow-xs border border-emerald-800 space-y-4" id="projected-savings-card">
              <h4 className="text-xs font-bold uppercase tracking-widest text-emerald-200">Advisory Savings Estimate</h4>
              <div className="space-y-1">
                <h3 className="text-4xl font-bold font-sans">${advice.estimatedSavingsUSD}</h3>
                <span className="text-xs text-emerald-100 block">Est. Saved Bills / Month</span>
              </div>
              <div className="p-3 bg-white/10 rounded-xl text-xs space-y-2 text-emerald-50">
                <div className="flex justify-between font-mono">
                  <span>Savings Rate:</span>
                  <span className="font-bold">{profile.targetSavingsPercentage}% Target</span>
                </div>
                <div className="flex justify-between font-mono">
                  <span>Region Weight:</span>
                  <span className="font-bold">{profile.region}</span>
                </div>
              </div>
              <p className="text-[11px] text-emerald-100/90 leading-relaxed">
                *Values are calculated dynamically based on regional baseline energy indices and configured appliance draws.
              </p>
            </div>

            {/* Cybersecurity validation card */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-3" id="advice-security-brief-card">
              <div className="flex items-center space-x-2 text-slate-700">
                <BadgeInfo className="h-4 w-4 text-emerald-600" />
                <h4 className="text-xs font-bold uppercase tracking-wider">Cybersecurity Brief</h4>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed font-mono bg-slate-50 p-3 rounded-xl border border-slate-200">
                {advice.securityReview}
              </p>
              <div className="text-[10px] text-slate-400 mt-2">
                Compliance managed by James & Brian's local hashing protocols.
              </div>
            </div>
          </div>

        </div>
      )}

      {/* Untouched view */}
      {!advice && !loading && (
        <div className="p-12 text-center bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col items-center justify-center space-y-4" id="advisor-empty-view">
          <Sparkles className="h-10 w-10 text-slate-300 animate-bounce" />
          <div>
            <h4 className="font-bold text-slate-700">Advisory Plan Pending</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 leading-relaxed">
              Click the evaluate button above to run our intelligent algorithms. We calculate regional baseline comparisons and room wattage indices instantly.
            </p>
          </div>
        </div>
      )}

    </div>
  );
}

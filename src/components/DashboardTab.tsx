/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { UserProfile, Room } from "../types";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Zap, DollarSign, Leaf, Users, Shield, MapPin, Target, Sparkles, TrendingDown } from "lucide-react";
import { motion } from "motion/react";

interface DashboardTabProps {
  profile: UserProfile;
  setProfile: (p: UserProfile) => void;
  rooms: Room[];
  localStateEncrypted: boolean;
  benchmarkData: {
    userMonthlyKwh: number;
    neighbors: Array<{ name: string; kwh: number; isUser: boolean }>;
    comparisonText: string;
  } | null;
  triggerBenchmarkFetch: () => void;
  firebaseUser?: any;
  onOpenAuth?: () => void;
  onLogout?: () => void;
}

export default function DashboardTab({
  profile,
  setProfile,
  rooms,
  localStateEncrypted,
  benchmarkData,
  triggerBenchmarkFetch,
  firebaseUser,
  onOpenAuth,
  onLogout
}: DashboardTabProps) {
  // Local editable state for quick profile editing
  const [size, setSize] = useState(profile.householdSize);
  const [occupancy, setOccupancy] = useState(profile.occupancyFactor);
  const [bill, setBill] = useState(profile.monthlyElectricityBill);
  const [target, setTarget] = useState(profile.targetSavingsPercentage);
  const [region, setRegion] = useState(profile.region);

  // Calculate calculated metrics based on active rooms and appliances
  const totalWatts = rooms.reduce((acc, room) => {
    return acc + (room.appliances || []).reduce((roomAcc, app) => {
      return roomAcc + (Number(app.wattage) * Number(app.hoursPerDay) * Number(app.quantity));
    }, 0);
  }, 0);

  const dailyKwh = totalWatts / 1000;
  const monthlyKwh = Math.round(dailyKwh * 30 * 10) / 10;
  const carbonFootprint = Math.round(monthlyKwh * 0.38); // kg CO2 / month
  const calculatedMonthlyCost = Math.round(monthlyKwh * 0.16);

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    setProfile({
      householdSize: size,
      occupancyFactor: occupancy,
      monthlyElectricityBill: bill,
      targetSavingsPercentage: target,
      region: region
    });
  };

  useEffect(() => {
    triggerBenchmarkFetch();
  }, [profile, rooms]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="dashboard-tab-container">
      {/* Metrics Grid */}
      <div className="lg:col-span-2 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-white p-6 rounded-xl shadow-xs border border-slate-200 flex flex-col justify-between"
            id="metric-card-kwh"
          >
            <div className="flex justify-between items-start">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Total Consumption</p>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">-12% v. Prev</span>
            </div>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-4xl font-bold tracking-tight text-slate-800">{monthlyKwh}</span>
              <span className="text-slate-400 font-medium text-xs">kWh/mo</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">Daily baseline: {dailyKwh.toFixed(1)} kWh</p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.05 }}
            className="bg-white p-6 rounded-xl shadow-xs border border-slate-200 flex flex-col justify-between"
            id="metric-card-cost"
          >
            <div className="flex justify-between items-start">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Projected Bill</p>
              <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">Stable</span>
            </div>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-4xl font-bold tracking-tight text-slate-800">${calculatedMonthlyCost}</span>
              <span className="text-slate-400 font-medium text-xs">/mo</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">Based on region rate $0.16/kWh</p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="bg-white p-6 rounded-xl shadow-xs border border-slate-200 flex flex-col justify-between"
            id="metric-card-co2"
          >
            <div className="flex justify-between items-start">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Efficiency Score</p>
              <div className="w-3 h-3 bg-emerald-500 rounded-full ring-4 ring-emerald-50"></div>
            </div>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-4xl font-bold tracking-tight text-slate-800">{Math.min(99, Math.max(50, 100 - Math.round(monthlyKwh / 10)))}</span>
              <span className="text-slate-400 font-medium text-xs">/ 100</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">Carbon footprint: {carbonFootprint} kg CO₂</p>
          </motion.div>
        </div>

        {/* Peer Comparison Chart */}
        <div className="bg-white p-6 rounded-xl shadow-xs border border-slate-200" id="comparison-card">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Weekly Usage & Peer Benchmarks</h3>
              <p className="text-xs text-slate-500 mt-1">Compare your monthly footprint against local baseline indices and green target benchmarks.</p>
            </div>
            {localStateEncrypted && (
              <span className="mt-2 sm:mt-0 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                <Shield className="h-3 w-3 mr-1" /> Privacy Shield Active
              </span>
            )}
          </div>

          {benchmarkData ? (
            <div className="space-y-6">
              <div className="h-64" id="peer-chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={benchmarkData.neighbors} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#0f172a", borderRadius: "12px", border: "none", color: "#f8fafc" }}
                      itemStyle={{ color: "#34d399" }}
                      cursor={{ fill: "#f1f5f9" }}
                    />
                    <Bar dataKey="kwh" radius={[6, 6, 0, 0]}>
                      {benchmarkData.neighbors.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={entry.isUser ? "#10b981" : entry.name.includes("Green") ? "#059669" : "#cbd5e1"} 
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-start space-x-3" id="comparison-analysis-box">
                <TrendingDown className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Benchmark Analysis</h4>
                  <p className="text-sm text-slate-600 mt-1">{benchmarkData.comparisonText}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-slate-400">
              <Zap className="h-8 w-8 animate-bounce mb-2" />
              <p className="text-sm">Recalculating neighborhood consumption logs...</p>
            </div>
          )}
        </div>
      </div>

      {/* Tenant Profile Settings */}
      <div className="space-y-6">

        {/* Firebase Cloud Sync Panel */}
        <div className="bg-white p-6 rounded-xl shadow-xs border border-slate-200 space-y-4" id="firebase-cloud-sync-card">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-200">
            <div className={`p-1.5 rounded-lg ${firebaseUser ? "bg-emerald-50 text-emerald-600" : "bg-slate-50 text-slate-400"}`}>
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Quantum Cloud Sync</h3>
              <p className="text-[9px] text-slate-400 font-mono">SDG-7 Firestore Encryption Storage</p>
            </div>
          </div>

          {firebaseUser ? (
            <div className="space-y-3">
              <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-100 flex items-start gap-2.5">
                <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 animate-pulse shrink-0"></div>
                <div className="space-y-0.5">
                  <span className="text-xs font-semibold text-emerald-800 block">Cloud Protection Active</span>
                  <p className="text-[10px] text-emerald-600 font-medium truncate max-w-[200px]">
                    Vault: {firebaseUser.email}
                  </p>
                  <p className="text-[9px] text-slate-400">
                    Your appliances and advisor recommendations are safely stored in Firestore.
                  </p>
                </div>
              </div>
              <button
                onClick={onLogout}
                className="w-full py-2 border border-slate-200 rounded-lg text-slate-600 text-xs font-medium hover:bg-slate-50 hover:text-slate-900 transition-all"
                id="cloud-logout-btn"
              >
                Disconnect Sync
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-2.5">
                <div className="w-2 h-2 rounded-full bg-slate-400 mt-1.5 shrink-0"></div>
                <div className="space-y-0.5">
                  <span className="text-xs font-semibold text-slate-700 block">Offline Guest Session</span>
                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    Data is stored locally in your browser cache. Register to enable secure real-time backups.
                  </p>
                </div>
              </div>
              <button
                onClick={onOpenAuth}
                className="w-full py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition-all shadow-xs flex items-center justify-center space-x-1.5"
                id="cloud-login-btn"
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Initialize Cloud Backup</span>
              </button>
            </div>
          )}
        </div>

        <div className="bg-white p-6 rounded-xl shadow-xs border border-slate-200" id="tenant-profile-card">
          <div className="flex items-center space-x-2 pb-4 mb-4 border-b border-slate-200">
            <Users className="h-5 w-5 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Apartment Baseline</h3>
          </div>

          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
                Region / Timezone
              </label>
              <div className="relative">
                <select 
                  value={region} 
                  onChange={(e) => { setRegion(e.target.value); }}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all appearance-none"
                >
                  <option value="North America">North America (EST / PST)</option>
                  <option value="Europe">Europe (CET / GMT)</option>
                  <option value="Africa (East EAT)">Africa (East EAT timezone)</option>
                </select>
                <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              </div>
              <p className="text-[10px] text-slate-400 mt-1">Calibrates thermal heating weights & local EAT timings.</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1.5">
                  Household Size
                </label>
                <div className="relative">
                  <input 
                    type="number" 
                    min={1} 
                    max={20}
                    value={size} 
                    onChange={(e) => setSize(Number(e.target.value))}
                    className="w-full pl-8 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                  <Users className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1.5">
                  Occupancy Factor
                </label>
                <select 
                  value={occupancy} 
                  onChange={(e) => setOccupancy(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                >
                  <option value={1.0}>1.0 (Full Day)</option>
                  <option value={0.8}>0.8 (Working Pro)</option>
                  <option value={0.6}>0.6 (High Outing)</option>
                  <option value={0.4}>0.4 (Frequent Traveler)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1.5">
                Target Savings Goal
              </label>
              <div className="flex items-center space-x-3">
                <input 
                  type="range" 
                  min={5} 
                  max={50} 
                  step={5}
                  value={target} 
                  onChange={(e) => setTarget(Number(e.target.value))}
                  className="w-full accent-emerald-600"
                />
                <span className="text-sm font-bold text-slate-700 w-12 text-right">{target}%</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1.5">
                Last Electric Bill (USD)
              </label>
              <div className="relative">
                <input 
                  type="number" 
                  min={0}
                  value={bill} 
                  onChange={(e) => setBill(Number(e.target.value))}
                  className="w-full pl-8 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
                <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-600 text-white rounded-xl py-2 px-4 hover:bg-emerald-700 transition-all font-semibold flex items-center justify-center space-x-2"
              id="save-baseline-button"
            >
              <Target className="h-4 w-4" />
              <span>Update Baseline & Recalculate</span>
            </button>
          </form>
        </div>

        {/* Real-time Advisor Callout banner */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-6 rounded-xl shadow-xs border border-slate-850 space-y-4" id="ai-banner-card">
          <div className="flex items-center space-x-2">
            <Sparkles className="h-5 w-5 text-emerald-400 animate-pulse" />
            <h4 className="font-bold text-emerald-400">Intelligent Energy Coach</h4>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Ready to unlock your personalized advice? We model your specific room configurations to isolate high-wattage leakage automatically.
          </p>
          <div className="text-xs bg-slate-800/80 p-3 rounded-lg border border-slate-700/50">
            <span className="font-medium text-slate-200 block mb-1">Active Load Isolated:</span>
            <span className="text-emerald-400 font-mono font-bold">{totalWatts} Watts</span> across {rooms.length} room zones.
          </div>
        </div>
      </div>
    </div>
  );
}

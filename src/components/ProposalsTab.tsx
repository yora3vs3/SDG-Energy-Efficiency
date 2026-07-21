/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { TrackProposal } from "../types";
import { TRACK_PROPOSALS, SLACK_MEETING_TIMES } from "../data/initialData";
import { FileText, Users, Calendar, Clock, Globe, ArrowRight, CheckCircle, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface ProposalsTabProps {
  addSecurityLog: (action: string, status: "secure" | "info" | "warning", snippet?: string) => void;
}

export default function ProposalsTab({ addSecurityLog }: ProposalsTabProps) {
  const [selectedProposalId, setSelectedProposalId] = useState<string>(TRACK_PROPOSALS[0].id);
  const [userTimezone, setUserTimezone] = useState("EAT"); // East Africa Time default
  const [votedSlot, setVotedSlot] = useState<number | null>(null);

  const selectedProposal = TRACK_PROPOSALS.find(p => p.id === selectedProposalId) || TRACK_PROPOSALS[0];

  // Map of offsets relative to EAT (EAT is UTC+3)
  const tzOffsets: Record<string, { label: string; offsetFromEatHours: number }> = {
    EAT: { label: "East Africa Time (UTC+3)", offsetFromEatHours: 0 },
    IST: { label: "India Standard Time (UTC+5:30)", offsetFromEatHours: 2.5 },
    CET: { label: "Central European Time (UTC+1)", offsetFromEatHours: -2 },
    GMT: { label: "Greenwich Mean Time (UTC+0)", offsetFromEatHours: -3 },
    EST: { label: "Eastern Standard Time (UTC-5)", offsetFromEatHours: -8 },
    PST: { label: "Pacific Standard Time (UTC-8)", offsetFromEatHours: -11 }
  };

  const convertTime = (eatTimeStr: string, targetTz: string) => {
    // E.g. "Wednesday, 9:00 PM EAT"
    // Let's do a robust, smart lookup and text replace
    const match = eatTimeStr.match(/(\d+):00\s*(PM|AM)/);
    if (!match) return eatTimeStr;

    let hours24 = parseInt(match[1]);
    const ampm = match[2];
    if (ampm === "PM" && hours24 < 12) hours24 += 12;
    if (ampm === "AM" && hours24 === 12) hours24 = 0;

    const shift = tzOffsets[targetTz].offsetFromEatHours;
    
    // Calculate new decimal hour
    let newHour = hours24 + shift;
    let dayShift = 0;

    if (newHour >= 24) {
      newHour -= 24;
      dayShift = 1;
    } else if (newHour < 0) {
      newHour += 24;
      dayShift = -1;
    }

    const minPart = shift % 1 !== 0 ? "30" : "00";
    const finalHour = Math.floor(newHour);
    
    let displayHour = finalHour % 12;
    if (displayHour === 0) displayHour = 12;
    const displayAmpm = finalHour >= 12 ? "PM" : "AM";
    
    let dayStr = "Wednesday";
    if (dayShift === 1) dayStr = "Thursday (Next day)";
    if (dayShift === -1) dayStr = "Tuesday (Previous day)";

    return `${dayStr}, ${displayHour}:${minPart} ${displayAmpm} ${targetTz}`;
  };

  const handleVote = (index: number) => {
    setVotedSlot(index);
    addSecurityLog(`Cast Wednesday sync availability vote for Option #${index + 1}`, "info");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="proposals-tab-container">
      
      {/* Side selection rail */}
      <div className="lg:col-span-1 space-y-6">
        
        {/* Track proposals list */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-200">
            <FileText className="h-5 w-5 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">SDG 7 Proposal Drafts</h3>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Review the synchronized deliverables presented by each Quantum Alliance subgroup during the kickoff.
          </p>

          <div className="space-y-3">
            {TRACK_PROPOSALS.map((prop) => {
              const isSelected = prop.id === selectedProposalId;
              return (
                <div
                  key={prop.id}
                  onClick={() => setSelectedProposalId(prop.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all space-y-2 ${
                    isSelected 
                      ? "bg-slate-900 border-slate-950 text-white shadow-xs" 
                      : "bg-white border-slate-200 hover:border-slate-300 text-slate-700 shadow-xs"
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-mono tracking-wider font-bold text-emerald-400">{prop.trackName}</span>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full uppercase tracking-wider font-bold ${
                      isSelected ? "bg-emerald-500 text-white" : "bg-emerald-50 text-emerald-700"
                    }`}>{prop.status}</span>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold leading-normal">{prop.title}</h4>
                    <p className={`text-[10px] mt-1 line-clamp-2 ${isSelected ? "text-slate-300" : "text-slate-400"}`}>{prop.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Slack Sync Zone & Timezone converter */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4" id="slack-sync-zone">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-200">
            <Globe className="h-5 w-5 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Timezone Alignments</h3>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Convert available Slack meetup times into your local clock (Hemapriya's task!).
          </p>

          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Your Local Timezone</label>
              <select
                value={userTimezone}
                onChange={(e) => {
                  setUserTimezone(e.target.value);
                  addSecurityLog(`Converted Slack meet schedules to ${e.target.value}`, "info");
                }}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {Object.keys(tzOffsets).map(tz => (
                  <option key={tz} value={tz}>{tzOffsets[tz].label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2 pt-2">
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Converted Meeting Options</span>
              {SLACK_MEETING_TIMES.map((time, index) => {
                const isVoted = votedSlot === index;
                const localTime = convertTime(time.eatTime, userTimezone);
                return (
                  <div 
                    key={index} 
                    className={`p-3 rounded-xl border text-xs transition-all flex justify-between items-center ${
                      isVoted ? "bg-emerald-50 border-emerald-200 text-emerald-900 font-medium" : "bg-slate-50 border-slate-200 text-slate-700"
                    }`}
                  >
                    <div className="space-y-1">
                      <span className="block font-semibold text-slate-800">{time.label}</span>
                      <span className="text-[10px] font-mono text-slate-500 block flex items-center gap-1">
                        <Clock className="h-3 w-3 text-emerald-600" />
                        {localTime}
                      </span>
                    </div>
                    <button
                      onClick={() => handleVote(index)}
                      className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all ${
                        isVoted ? "bg-emerald-600 text-white" : "bg-white border border-slate-200 hover:bg-slate-100 text-slate-700"
                      }`}
                    >
                      {isVoted ? "Voted ✓" : "Vote"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>

      {/* Main proposal detail markdown viewer */}
      <div className="lg:col-span-2 space-y-6" id="proposal-detail-viewer">
        <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-xs space-y-6">
          <div className="pb-4 border-b border-slate-200 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-mono font-bold text-emerald-600 uppercase tracking-widest">{selectedProposal.trackName}</span>
              <span className="text-xs text-slate-400 font-medium">Lead: {selectedProposal.lead}</span>
            </div>
            <h3 className="text-xl font-bold text-slate-800">{selectedProposal.title}</h3>
            <p className="text-xs text-slate-500 leading-normal">{selectedProposal.description}</p>
          </div>

          {/* Simple rendered block (avoiding react-markdown to stay extremely reliable, but styled cleanly in boxes) */}
          <div className="space-y-5 text-sm text-slate-700 leading-relaxed font-sans" id="proposal-content-box">
            {selectedProposal.content.split("\n\n").map((para, pIdx) => {
              if (para.startsWith("###")) {
                return (
                  <h4 key={pIdx} className="text-sm font-bold text-slate-800 uppercase tracking-wider pt-2 border-l-2 border-emerald-500 pl-2">
                    {para.replace("###", "").trim()}
                  </h4>
                );
              }
              if (para.includes("$$") || para.includes("$")) {
                // Style mathematical formula neatly
                return (
                  <div key={pIdx} className="p-4 bg-slate-900 text-emerald-400 rounded-xl font-mono text-xs overflow-x-auto border border-slate-950">
                    {para.split("\n").map((line, lIdx) => (
                      <span key={lIdx} className="block">{line}</span>
                    ))}
                  </div>
                );
              }
              if (para.startsWith("-") || para.startsWith("1.")) {
                return (
                  <ul key={pIdx} className="space-y-1.5 pl-4 list-disc marker:text-emerald-500 text-xs">
                    {para.split("\n").map((line, lIdx) => (
                      <li key={lIdx}>{line.replace(/^-\s*/, "").replace(/^\d+\.\s*/, "")}</li>
                    ))}
                  </ul>
                );
              }
              return (
                <p key={pIdx} className="text-xs text-slate-600 leading-relaxed">
                  {para}
                </p>
              );
            })}
          </div>

          <div className="pt-6 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-emerald-600" />
              <span>Quantum Alliance SDG 7 Deliverable Matrix</span>
            </div>
            <span className="font-mono text-[10px]">Deadline: {selectedProposal.deadline}</span>
          </div>
        </div>
      </div>

    </div>
  );
}

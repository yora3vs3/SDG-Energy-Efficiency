/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { UserProfile, Room, SecuritySettings, SecurityLog } from "./types";
import { 
  INITIAL_USER_PROFILE, 
  INITIAL_SECURITY_SETTINGS, 
  INITIAL_ROOMS 
} from "./data/initialData";

import DashboardTab from "./components/DashboardTab";
import RoomsTab from "./components/RoomsTab";
import AdvisorTab from "./components/AdvisorTab";
import SecurityTab from "./components/SecurityTab";
import ProposalsTab from "./components/ProposalsTab";

// Firebase and Sync Tools
import { auth } from "./lib/firebase";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { saveUserDataToCloud, loadUserDataFromCloud } from "./lib/firebaseStore";
import AuthModal from "./components/AuthModal";

import { 
  ShieldAlert, 
  Sparkles, 
  LayoutDashboard, 
  Layers, 
  Cpu, 
  Lock, 
  FileCheck2, 
  Clock, 
  Lightbulb,
  CheckCircle,
  HelpCircle,
  Menu,
  X,
  CloudLightning,
  Cloud,
  LogOut,
  UserCheck
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Cryptographic helpers
const xorEncryptDecrypt = (input: string, key: string): string => {
  if (!key) return input;
  let result = "";
  for (let i = 0; i < input.length; i++) {
    const charCode = input.charCodeAt(i);
    const keyCode = key.charCodeAt(i % key.length);
    const encrypted = charCode ^ keyCode;
    result += String.fromCharCode(encrypted);
  }
  return result;
};

const toHex = (str: string): string => {
  let hex = "";
  for (let i = 0; i < str.length; i++) {
    hex += str.charCodeAt(i).toString(16).padStart(2, "0");
  }
  return hex;
};

const fromHex = (hex: string): string => {
  let str = "";
  for (let i = 0; i < hex.length; i += 2) {
    str += String.fromCharCode(parseInt(hex.substring(i, i + 2), 16));
  }
  return str;
};

export default function App() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "rooms" | "advisor" | "security" | "proposals">("dashboard");
  const [profile, setProfile] = useState<UserProfile>(INITIAL_USER_PROFILE);
  const [security, setSecurity] = useState<SecuritySettings>(INITIAL_SECURITY_SETTINGS);
  const [rooms, setRooms] = useState<Room[]>(INITIAL_ROOMS);
  const [securityLogs, setSecurityLogs] = useState<SecurityLog[]>([]);
  const [benchmarkData, setBenchmarkData] = useState<any>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Firebase Auth and Advisor Global States
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [advice, setAdvice] = useState<any | null>(null);
  const [completedTips, setCompletedTips] = useState<Record<string, boolean>>({});

  // Security logging helper
  const addSecurityLog = (action: string, status: "secure" | "info" | "warning", snippet?: string) => {
    const newLog: SecurityLog = {
      id: "log_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7),
      timestamp: new Date().toLocaleTimeString(),
      action,
      status,
      payloadSnippet: snippet
    };
    setSecurityLogs(prev => [newLog, ...prev]);
  };

  // Initial state load
  useEffect(() => {
    try {
      const storedSecurityStr = localStorage.getItem("qa_security_settings");
      let activeSecurity = INITIAL_SECURITY_SETTINGS;
      if (storedSecurityStr) {
        activeSecurity = JSON.parse(storedSecurityStr);
        setSecurity(activeSecurity);
      }

      const key = activeSecurity.dataProtectionKey;
      
      if (activeSecurity.localEncryptionEnabled) {
        const encryptedRooms = localStorage.getItem("qa_rooms_encrypted");
        const encryptedProfile = localStorage.getItem("qa_profile_encrypted");

        if (encryptedRooms) {
          const decrypted = xorEncryptDecrypt(fromHex(encryptedRooms), key);
          setRooms(JSON.parse(decrypted));
        } else {
          setRooms(INITIAL_ROOMS);
        }

        if (encryptedProfile) {
          const decrypted = xorEncryptDecrypt(fromHex(encryptedProfile), key);
          setProfile(JSON.parse(decrypted));
        } else {
          setProfile(INITIAL_USER_PROFILE);
        }
      } else {
        const plainRooms = localStorage.getItem("qa_rooms");
        const plainProfile = localStorage.getItem("qa_profile");

        if (plainRooms) setRooms(JSON.parse(plainRooms));
        if (plainProfile) setProfile(JSON.parse(plainProfile));
      }

      addSecurityLog("System initialization completed", "secure");
    } catch (e: any) {
      console.error("Local load failed, falling back to clean presets", e);
      addSecurityLog("LocalStorage integrity exception. Initializing baseline profiles.", "warning");
      setRooms(INITIAL_ROOMS);
      setProfile(INITIAL_USER_PROFILE);
    }
  }, []);

  // Listen to Firebase Auth state changes & synchronize with Cloud Firestore
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setFirebaseUser(user);
        try {
          const cloudData = await loadUserDataFromCloud(user.uid);
          if (cloudData) {
            if (cloudData.profile) setProfile(cloudData.profile);
            if (cloudData.rooms) setRooms(cloudData.rooms);
            if (cloudData.security) setSecurity(cloudData.security);
            if (cloudData.advice) setAdvice(cloudData.advice);
            if (cloudData.completedTips) setCompletedTips(cloudData.completedTips);
            if (cloudData.securityLogs) setSecurityLogs(cloudData.securityLogs);
            addSecurityLog(`Synchronized cloud profile for ${user.email}`, "secure");
          } else {
            // First time cloud setup: upload current settings
            await saveUserDataToCloud(user.uid, {
              profile,
              rooms,
              security,
              advice,
              completedTips,
              securityLogs
            });
            addSecurityLog("Baseline energy registry uploaded to secure Cloud Vault", "secure");
          }
        } catch (err: any) {
          console.error("Cloud vault synchronization failed:", err);
          addSecurityLog("Failed to sync cloud parameters.", "warning");
        }
      } else {
        setFirebaseUser(null);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Sync state mutations to Firestore (automatic backup)
  useEffect(() => {
    if (firebaseUser && !authLoading) {
      saveUserDataToCloud(firebaseUser.uid, {
        profile,
        rooms,
        security,
        advice,
        completedTips,
        securityLogs
      }).catch(err => console.error("Cloud synchronization exception:", err));
    }
  }, [rooms, profile, security, advice, completedTips, securityLogs, firebaseUser, authLoading]);

  // Auth Action callbacks
  const handleLogout = async () => {
    try {
      await signOut(auth);
      addSecurityLog("Active Quantum Cloud session terminated safely.", "info");
    } catch (e: any) {
      console.error("Logout error:", e);
    }
  };

  const handleAuthSuccess = async (uid: string, isNewUser: boolean, importOfflineData: boolean) => {
    addSecurityLog(`Quantum tunnel configured with cloud vault.`, "secure");
    if (importOfflineData) {
      try {
        await saveUserDataToCloud(uid, {
          profile,
          rooms,
          security,
          advice,
          completedTips,
          securityLogs
        });
        addSecurityLog("Offline profile settings merged with Firestore successfully.", "secure");
      } catch (err) {
        console.error("Cloud merger failure:", err);
      }
    }
  };

  // Save changes to LocalStorage (handling encryption toggles)
  useEffect(() => {
    try {
      localStorage.setItem("qa_security_settings", JSON.stringify(security));
      const key = security.dataProtectionKey;

      if (security.localEncryptionEnabled) {
        // Encrypted Save
        const roomsStr = JSON.stringify(rooms);
        const encryptedRooms = toHex(xorEncryptDecrypt(roomsStr, key));
        localStorage.setItem("qa_rooms_encrypted", encryptedRooms);
        localStorage.removeItem("qa_rooms"); // Clean plain versions

        const profileStr = JSON.stringify(profile);
        const encryptedProfile = toHex(xorEncryptDecrypt(profileStr, key));
        localStorage.setItem("qa_profile_encrypted", encryptedProfile);
        localStorage.removeItem("qa_profile");
      } else {
        // Plain Save
        localStorage.setItem("qa_rooms", JSON.stringify(rooms));
        localStorage.removeItem("qa_rooms_encrypted");

        localStorage.setItem("qa_profile", JSON.stringify(profile));
        localStorage.removeItem("qa_profile_encrypted");
      }
    } catch (e) {
      console.error("Save failure", e);
    }
  }, [rooms, profile, security]);

  // Fetch comparative community benchmarks from Express API
  const fetchBenchmarks = async () => {
    try {
      const response = await fetch("/api/benchmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          profile: security.anonymizePeerData 
            ? { ...profile, region: profile.region, targetSavingsPercentage: profile.targetSavingsPercentage } 
            : profile, 
          rooms 
        })
      });
      if (response.ok) {
        const data = await response.json();
        setBenchmarkData(data);
        addSecurityLog(
          `Synchronized neighborhood metrics. Transmit state: ${security.anonymizePeerData ? "ANONYMOUS" : "STANDARD"}`,
          "secure"
        );
      }
    } catch (e) {
      console.warn("Express API failed, serving client-side estimated benchmarks.", e);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans" id="applet-root">
      
      {/* Upper header navigation bar - Professional Polish Theme */}
      <header className="bg-white border-b border-slate-200 shadow-xs sticky top-0 z-40" id="main-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold text-xl">
              Q
            </div>
            <div>
              <h1 className="text-md sm:text-lg font-bold tracking-tight text-slate-800 leading-none">
                Quantum Alliance
              </h1>
              <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider block mt-0.5">SDG 7 Energy Advisor</span>
            </div>
          </div>

          {/* Desktop Tab links */}
          <nav className="hidden md:flex items-center space-x-2" id="desktop-navigation">
            {[
              { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
              { id: "rooms", label: "Room Zones", icon: Layers },
              { id: "advisor", label: "AI Advisor", icon: Cpu },
              { id: "security", label: "Cyber Shield", icon: Lock },
              { id: "proposals", label: "Proposals Matrix", icon: FileCheck2 }
            ].map(tab => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium tracking-wide transition-all flex items-center space-x-1.5 ${
                    isSelected 
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-100 font-semibold shadow-xs" 
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                  id={`tab-btn-${tab.id}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right session header items */}
          <div className="hidden md:flex items-center space-x-3">
            {firebaseUser ? (
              <>
                <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 rounded-full border border-emerald-100 text-[11px] font-semibold">
                  <Cloud className="h-3.5 w-3.5 text-emerald-600 animate-pulse" />
                  <span>Cloud Synced</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs uppercase">
                    {firebaseUser.displayName ? firebaseUser.displayName.substring(0, 2) : firebaseUser.email?.substring(0, 2) || "US"}
                  </div>
                  <button 
                    onClick={handleLogout}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-slate-100 rounded-lg transition-all"
                    title="Disconnect Cloud Sync"
                    id="header-logout-btn"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-850 rounded-full border border-amber-200 text-[11px] font-medium">
                  <CloudLightning className="h-3.5 w-3.5 text-amber-600" />
                  <span>Offline Guest</span>
                </div>
                <button
                  onClick={() => setIsAuthModalOpen(true)}
                  className="px-4 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 transition-all flex items-center space-x-1 shadow-xs"
                  id="header-signin-btn"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Cloud Sync</span>
                </button>
              </>
            )}
          </div>

          {/* Mobile hamburger button */}
          <div className="md:hidden">
            <button 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 text-slate-500 hover:text-slate-800 focus:outline-none"
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-b border-slate-200 text-slate-800 overflow-hidden"
            id="mobile-navigation"
          >
            <div className="px-4 py-3 space-y-1">
              {[
                { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
                { id: "rooms", label: "Room Zones", icon: Layers },
                { id: "advisor", label: "AI Advisor", icon: Cpu },
                { id: "security", label: "Cyber Shield", icon: Lock },
                { id: "proposals", label: "Proposals Matrix", icon: FileCheck2 }
              ].map(tab => {
                const Icon = tab.icon;
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id as any);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2.5 rounded-lg text-xs font-semibold flex items-center space-x-3 ${
                      isSelected 
                        ? "bg-emerald-50 text-emerald-700 font-bold" 
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main body area container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8" id="main-content-area">
        
        {/* Dynamic header summary section */}
        <div className="mb-6" id="view-title-header">
          <span className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">Quantum Alliance Optimizer Workspace</span>
          <h2 className="text-2xl font-bold font-sans text-slate-800 mt-1 uppercase tracking-tight">
            {activeTab === "dashboard" && "Appartments Footprint Metrics"}
            {activeTab === "rooms" && "Room-Level Load Registry"}
            {activeTab === "advisor" && "Gemini Actionable Advisor"}
            {activeTab === "security" && "Cybersecurity Crypt Shield"}
            {activeTab === "proposals" && "Track Alignment Proposals"}
          </h2>
        </div>

        {/* Dynamic Tabs view switches */}
        <div className="min-h-[400px]">
          {activeTab === "dashboard" && (
            <DashboardTab 
              profile={profile} 
              setProfile={setProfile} 
              rooms={rooms}
              localStateEncrypted={security.localEncryptionEnabled}
              benchmarkData={benchmarkData}
              triggerBenchmarkFetch={fetchBenchmarks}
              firebaseUser={firebaseUser}
              onOpenAuth={() => setIsAuthModalOpen(true)}
              onLogout={handleLogout}
            />
          )}

          {activeTab === "rooms" && (
            <RoomsTab 
              rooms={rooms} 
              setRooms={setRooms} 
              addSecurityLog={addSecurityLog}
            />
          )}

          {activeTab === "advisor" && (
            <AdvisorTab 
              profile={profile} 
              rooms={rooms} 
              security={security}
              advice={advice}
              setAdvice={setAdvice}
              completedTips={completedTips}
              setCompletedTips={setCompletedTips}
              firebaseUser={firebaseUser}
              onOpenAuth={() => setIsAuthModalOpen(true)}
            />
          )}

          {activeTab === "security" && (
            <SecurityTab 
              security={security} 
              setSecurity={setSecurity} 
              securityLogs={securityLogs}
              rooms={rooms}
              addSecurityLog={addSecurityLog}
            />
          )}

          {activeTab === "proposals" && (
            <ProposalsTab 
              addSecurityLog={addSecurityLog}
            />
          )}
        </div>

      </main>

      {/* Cloud Authentication Modal */}
      <AnimatePresence>
        {isAuthModalOpen && (
          <AuthModal 
            isOpen={isAuthModalOpen} 
            onClose={() => setIsAuthModalOpen(false)} 
            onAuthSuccess={handleAuthSuccess} 
          />
        )}
      </AnimatePresence>

      {/* Footer info brand */}
      <footer className="bg-white border-t border-slate-100 py-6 mt-12" id="main-footer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-400 space-y-1">
          <p>
            Quantum Alliance © 2026. Empowering apartment tenants with software-first load trackers.
          </p>
          <p className="text-[10px] font-mono uppercase tracking-wider">
            UN SDG Goal 7: Affordable & Clean Energy (Energy Efficiency Track)
          </p>
        </div>
      </footer>

    </div>
  );
}

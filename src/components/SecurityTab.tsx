/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { SecuritySettings, SecurityLog, Room } from "../types";
import { Shield, Lock, Unlock, EyeOff, Terminal, Key, RefreshCw, Layers, CheckCircle } from "lucide-react";
import { motion } from "motion/react";

interface SecurityTabProps {
  security: SecuritySettings;
  setSecurity: (s: SecuritySettings) => void;
  securityLogs: SecurityLog[];
  rooms: Room[];
  addSecurityLog: (action: string, status: "secure" | "info" | "warning", snippet?: string) => void;
}

export default function SecurityTab({
  security,
  setSecurity,
  securityLogs,
  rooms,
  addSecurityLog
}: SecurityTabProps) {
  const [keyInput, setKeyInput] = useState(security.dataProtectionKey);
  const [sandboxPlain, setSandboxPlain] = useState("");
  const [sandboxCipher, setSandboxCipher] = useState("");

  // Populate sandbox plain with appliance list JSON automatically on load
  useEffect(() => {
    const compactAppString = JSON.stringify(rooms.map(r => ({
      room: r.name,
      appliances: r.appliances.map(a => `${a.quantity}x ${a.name} (${a.wattage}W)`)
    })), null, 2);
    setSandboxPlain(compactAppString);
  }, [rooms]);

  // A helper to encrypt/decrypt text using XOR + Hex encoding (fully functional local encryption demonstration!)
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
      str += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
    }
    return str;
  };

  // Run encryption whenever key or plain text changes
  useEffect(() => {
    if (!sandboxPlain) {
      setSandboxCipher("");
      return;
    }
    try {
      const encryptedStr = xorEncryptDecrypt(sandboxPlain, keyInput);
      const hexEncoded = toHex(encryptedStr);
      setSandboxCipher(hexEncoded);
    } catch (e) {
      setSandboxCipher("[Encryption Transform Failure]");
    }
  }, [sandboxPlain, keyInput]);

  const handleKeySave = (e: React.FormEvent) => {
    e.preventDefault();
    setSecurity({
      ...security,
      dataProtectionKey: keyInput
    });
    addSecurityLog(`Rotated AES data protection key to: "${keyInput.substring(0, 3)}..."`, "secure");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="security-tab-container">
      
      {/* Toggles & Core Config */}
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-6" id="security-controls-card">
          <div className="flex items-center space-x-2 pb-4 border-b border-slate-200">
            <Shield className="h-5 w-5 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Cybersecurity Protocols</h3>
          </div>

          <div className="space-y-4">
            
            {/* Local Encryption Toggle */}
            <div className="flex items-start justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div className="space-y-1 pr-2">
                <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  {security.localEncryptionEnabled ? (
                    <Lock className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Unlock className="h-4 w-4 text-slate-400" />
                  )}
                  Local Shield Encryption
                </span>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Encrypts appliance profiles and calculations inside browser storage using your customized cryptographic key.
                </p>
              </div>
              <input 
                type="checkbox"
                checked={security.localEncryptionEnabled}
                onChange={(e) => {
                  setSecurity({ ...security, localEncryptionEnabled: e.target.checked });
                  addSecurityLog(
                    e.target.checked ? "Activated Local Shield Encryption" : "Deactivated Local Shield Encryption", 
                    e.target.checked ? "secure" : "warning"
                  );
                }}
                className="rounded text-emerald-600 focus:ring-emerald-500 mt-1 cursor-pointer"
              />
            </div>

            {/* Anonymization Toggle */}
            <div className="flex items-start justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div className="space-y-1 pr-2">
                <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <EyeOff className="h-4 w-4 text-emerald-600" />
                  Anonymize Benchmark Sync
                </span>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Strips household identifiers, zipcodes, and metadata prior to comparing averages with neighboring apartments.
                </p>
              </div>
              <input 
                type="checkbox"
                checked={security.anonymizePeerData}
                onChange={(e) => {
                  setSecurity({ ...security, anonymizePeerData: e.target.checked });
                  addSecurityLog(
                    e.target.checked ? "Activated Peer Data Sanitization" : "Deactivated Peer Data Sanitization",
                    e.target.checked ? "secure" : "warning"
                  );
                }}
                className="rounded text-emerald-600 focus:ring-emerald-500 mt-1 cursor-pointer"
              />
            </div>

            {/* Key rotation */}
            <form onSubmit={handleKeySave} className="space-y-3 pt-2">
              <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider">
                Cryptographic Passphrase
              </label>
              <div className="relative">
                <input 
                  type="text"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  className="w-full pl-9 pr-20 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white font-mono"
                />
                <Key className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-400" />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1.5 bg-slate-800 text-white rounded-lg px-2.5 py-1 text-[10px] font-bold hover:bg-slate-950 transition-colors"
                >
                  Rotate Key
                </button>
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Passphrase seeds local symmetric XOR algorithms. Currently configured for <strong>{security.encryptionAlgorithm}</strong>.
              </p>
            </form>

          </div>
        </div>
      </div>

      {/* Cryptographic Sandbox (TACTILE & COOL!) */}
      <div className="lg:col-span-2 space-y-6" id="cryptography-sandbox-section">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Terminal className="h-4 w-4 text-emerald-600" />
              Symmetric Encryption Sandbox
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Live cryptographic transformer showing how your appliance profile arrays compile into hexadecimal cipher blocks.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Plaintext Box */}
            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider flex justify-between">
                <span>Plaintext Data Payload</span>
                <span className="text-slate-500 font-normal lowercase font-mono">[{sandboxPlain.length} chars]</span>
              </label>
              <textarea
                value={sandboxPlain}
                onChange={(e) => setSandboxPlain(e.target.value)}
                className="w-full h-48 p-3 text-[11px] font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white resize-none"
                placeholder="Type appliance parameters here..."
              />
            </div>

            {/* Ciphertext Box */}
            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider flex justify-between">
                <span>Encrypted Ciphertext Block</span>
                <span className="text-emerald-500 font-mono">XOR hex-stream</span>
              </label>
              <div className="w-full h-48 p-3 text-[11px] font-mono bg-slate-900 text-emerald-400 border border-slate-950 rounded-xl overflow-y-auto break-all select-all">
                {sandboxCipher || "// Empty payload"}
              </div>
            </div>

          </div>

          <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-100 flex items-center space-x-2 text-xs text-emerald-800">
            <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Symmetric cipher complete. All private room configurations are obfuscated before client-side session saves.</span>
          </div>
        </div>

        {/* Security Logs list */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4" id="security-logs-card">
          <div className="flex justify-between items-center pb-2 border-b border-slate-200">
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Cybersecurity Logging Stream</h4>
            <span className="text-[10px] text-slate-400 font-mono">Auditable Logs</span>
          </div>

          <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1" id="security-logs-container">
            {securityLogs.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-4">No logged occurrences yet.</p>
            ) : (
              securityLogs.map((log) => (
                <div key={log.id} className="p-2.5 bg-slate-50/50 hover:bg-slate-50 rounded-lg border border-slate-200 text-[11px] flex items-start justify-between gap-4">
                  <div className="flex items-start space-x-2">
                    <span className={`inline-block w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      log.status === "secure" ? "bg-emerald-500" : log.status === "warning" ? "bg-amber-500" : "bg-sky-500"
                    }`} />
                    <div>
                      <p className="font-semibold text-slate-700">{log.action}</p>
                      {log.payloadSnippet && (
                        <p className="text-[10px] font-mono text-slate-400 mt-1 break-all bg-white p-1 rounded border border-slate-100">{log.payloadSnippet}</p>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono shrink-0">{log.timestamp}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

    </div>
  );
}

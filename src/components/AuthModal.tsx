import React, { useState } from "react";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup
} from "firebase/auth";
import { auth } from "../lib/firebase";
import { X, Lock, Mail, User, Shield, Sparkles, AlertCircle, Loader2 } from "lucide-react";
import { motion } from "motion/react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (uid: string, isNewUser: boolean, importOfflineData: boolean) => void;
}

export default function AuthModal({ isOpen, onClose, onAuthSuccess }: AuthModalProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [importOfflineData, setImportOfflineData] = useState(true);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<React.ReactNode | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (!email || !password) {
      setError("Please fill out all fields.");
      setLoading(false);
      return;
    }

    if (isSignUp && !displayName) {
      setError("Please provide your name for the baseline profile.");
      setLoading(false);
      return;
    }

    try {
      if (isSignUp) {
        // Create user
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, {
          displayName: displayName
        });
        
        onAuthSuccess(userCredential.user.uid, true, importOfflineData);
      } else {
        // Sign In
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        onAuthSuccess(userCredential.user.uid, false, importOfflineData);
      }
      onClose();
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/unauthorized-domain") {
        setError(
          <div className="space-y-1.5 text-left">
            <span className="font-bold text-red-700 block mb-1">Unauthorized Domain Detected</span>
            <p className="text-[11px] text-slate-650 leading-relaxed mb-1.5">
              Firebase Authentication does not authorize requests from this domain unless whitelisted. To resolve:
            </p>
            <ol className="list-decimal pl-4 text-[11px] text-slate-600 space-y-1 font-sans">
              <li>
                Open the{" "}
                <a 
                  href="https://console.firebase.google.com/project/gen-lang-client-0146664138/authentication/settings" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-emerald-700 hover:underline font-bold"
                >
                  Firebase Console Settings
                </a>
              </li>
              <li>Under the <b>Authorized domains</b> section, click <b>Add domain</b>.</li>
              <li>Paste the current host: <code className="bg-slate-100 px-1 py-0.5 rounded text-red-600 font-mono text-[10px] break-all">{window.location.hostname}</code></li>
            </ol>
          </div>
        );
        return;
      }

      let friendlyMessage: React.ReactNode = err.message;
      if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password") {
        friendlyMessage = "Incorrect email or password. Please verify and try again.";
      } else if (err.code === "auth/email-already-in-use") {
        friendlyMessage = "An account with this email already exists.";
      } else if (err.code === "auth/weak-password") {
        friendlyMessage = "Password must be at least 6 characters long.";
      } else if (err.code === "auth/invalid-email") {
        friendlyMessage = "Please enter a valid email address.";
      } else if (err.code === "auth/operation-not-allowed") {
        friendlyMessage = "Email/Password sign-in is not enabled in your Firebase console. Please use Google Sign-In below, which is enabled by default, or enable Email/Password under Auth providers in the Firebase Console.";
      }
      setError(friendlyMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      onAuthSuccess(userCredential.user.uid, false, importOfflineData);
      onClose();
    } catch (err: any) {
      console.error("Google sign in failed:", err);
      if (err.code === "auth/unauthorized-domain") {
        setError(
          <div className="space-y-1.5 text-left">
            <span className="font-bold text-red-700 block mb-1">Unauthorized Domain Detected</span>
            <p className="text-[11px] text-slate-655 leading-relaxed mb-1.5">
              Firebase Authentication does not authorize Google Sign-In from this URL unless whitelisted. To resolve:
            </p>
            <ol className="list-decimal pl-4 text-[11px] text-slate-600 space-y-1 font-sans">
              <li>
                Open the{" "}
                <a 
                  href="https://console.firebase.google.com/project/gen-lang-client-0146664138/authentication/settings" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-emerald-700 hover:underline font-bold"
                >
                  Firebase Console Settings
                </a>
              </li>
              <li>Under the <b>Authorized domains</b> section, click <b>Add domain</b>.</li>
              <li>Paste the current host: <code className="bg-slate-100 px-1 py-0.5 rounded text-red-600 font-mono text-[10px] break-all">{window.location.hostname}</code></li>
            </ol>
          </div>
        );
        return;
      }

      if (err.code === "auth/popup-closed-by-user") {
        setError("Sign-in popup was closed before completing authentication.");
      } else if (err.code === "auth/operation-not-allowed") {
        setError("Google authentication provider is not enabled in the Firebase console.");
      } else {
        setError(err.message || "An unexpected error occurred during Google sign-in.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs" id="auth-modal-overlay">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.2 }}
        className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-xl overflow-hidden flex flex-col"
        id="auth-modal-content"
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">
              Q
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Quantum Cloud Vault</h3>
              <p className="text-[10px] text-slate-400 font-mono">SDG-7 Secure Encryption Sync</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-all"
            id="close-auth-modal-btn"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <div className="text-center space-y-1">
            <h4 className="text-base font-bold text-slate-800">
              {isSignUp ? "Create Your Energy Account" : "Access Your Saved Footprint"}
            </h4>
            <p className="text-xs text-slate-500">
              {isSignUp 
                ? "Register to store appliance rosters and custom advisor interventions in Firestore." 
                : "Sign in to synchronize your SDG 7 metrics across any device securely."}
            </p>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-xs text-red-600 flex items-start gap-2 animate-shake" id="auth-error-banner">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {isSignUp && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="e.g. Brian James"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-emerald-500 bg-slate-50 focus:bg-white transition-all font-sans"
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  placeholder="name@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-emerald-500 bg-slate-50 focus:bg-white transition-all font-sans"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-emerald-500 bg-slate-50 focus:bg-white transition-all font-mono"
                  required
                />
              </div>
            </div>

            {/* Sync option for new registration / sign in */}
            <div className="pt-2">
              <label className="flex items-start gap-2.5 p-3 bg-emerald-50/50 border border-emerald-100 rounded-lg cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={importOfflineData}
                  onChange={(e) => setImportOfflineData(e.target.checked)}
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 accent-emerald-600"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Sparkles className="h-3 w-3 text-emerald-600" />
                    Sync Existing Guest Data
                  </span>
                  <p className="text-[10px] text-slate-500">
                    Import your current local rooms, appliance logs, and settings directly into your account database.
                  </p>
                </div>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 mt-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-semibold text-xs transition-all shadow-xs flex items-center justify-center space-x-1.5 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
              id="auth-submit-btn"
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Configuring Secure Tunnel...</span>
                </>
              ) : (
                <>
                  <Shield className="h-3.5 w-3.5" />
                  <span>{isSignUp ? "Initialize Account Profile" : "Secure Auth & Load"}</span>
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-4 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200"></div>
            </div>
            <span className="relative bg-white px-3 text-[10px] uppercase font-mono text-slate-400">Or use instant login</span>
          </div>

          {/* Google Login Button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full py-2.5 bg-white border border-slate-300 hover:border-slate-400 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-lg transition-all shadow-xs flex items-center justify-center gap-2"
            id="google-auth-btn"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg">
              <g transform="matrix(1, 0, 0, 1, 0, 0)">
                <path d="M21.35,11.1H12v2.7h5.38c-0.24,1.28 -0.96,2.37 -2.04,3.1v2.58h3.3c1.93,-1.78 3.04,-4.4 3.04,-7.48c0,-0.63 -0.06,-1.24 -0.17,-1.9Z" fill="#4285F4" />
                <path d="M12,20.5c2.3,0 4.23,-0.76 5.64,-2.08l-3.3,-2.58c-0.91,0.61 -2.08,0.98 -3.34,0.98c-2.57,0 -4.75,-1.74 -5.53,-4.07H2.05v2.66c1.47,2.92 4.5,4.92 8.03,4.92Z" fill="#34A853" />
                <path d="M6.47,12.75c-0.2,-0.61 -0.31,-1.26 -0.31,-1.93s0.11,-1.32 0.31,-1.93V6.26H2.05c-0.67,1.34 -1.05,2.85 -1.05,4.45s0.38,3.11 1.05,4.45l4.42,-3.41Z" fill="#FBBC05" />
                <path d="M12,5.15c1.25,0 2.37,0.43 3.25,1.27l2.44,-2.44C16.22,2.62 14.29,1.75 12,1.75c-3.53,0 -6.56,2 -8.03,4.92l4.42,3.41c0.78,-2.33 2.96,-4.07 5.53,-4.07Z" fill="#EA4335" />
              </g>
            </svg>
            <span>Continue with Google</span>
          </button>

          {/* Toggle link */}
          <div className="text-center pt-2">
            <button
              onClick={() => {
                setIsSignUp(!isSignUp);
                setError(null);
              }}
              className="text-xs text-slate-500 hover:text-emerald-600 font-medium transition-all"
              id="toggle-auth-mode-btn"
            >
              {isSignUp ? "Already have a cloud backup? Log In" : "New to Quantum Alliance? Register Now"}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 text-center text-[10px] text-slate-400 flex items-center justify-center gap-1">
          <Shield className="h-3 w-3 text-emerald-600" />
          <span>Zero-Knowledge Firestore isolation applies under rule section 7.2</span>
        </div>
      </motion.div>
    </div>
  );
}

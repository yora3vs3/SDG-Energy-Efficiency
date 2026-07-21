import { db } from "./firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { UserProfile, Room, SecuritySettings, SecurityLog } from "../types";

export interface CloudUserData {
  profile: UserProfile;
  rooms: Room[];
  security: SecuritySettings;
  advice?: any;
  completedTips?: Record<string, boolean>;
  votedSlot?: number | null;
  userTimezone?: string;
  securityLogs?: SecurityLog[];
  updatedAt?: any;
}

/**
 * Recursively cleans undefined values so Firestore does not throw validation errors.
 */
function removeUndefined(obj: any): any {
  if (obj === undefined) return null;
  if (obj === null) return null;
  if (Array.isArray(obj)) {
    return obj.map(item => removeUndefined(item));
  }
  if (typeof obj === "object") {
    // If it's a Firestore FieldValue or other non-plain object, preserve it
    if (obj.constructor && obj.constructor.name !== "Object" && obj.constructor.name !== "Array") {
      return obj;
    }
    const result: any = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        const val = obj[key];
        if (val !== undefined) {
          result[key] = removeUndefined(val);
        }
      }
    }
    return result;
  }
  return obj;
}

/**
 * Saves all user-configured parameters to Firestore for cloud-hosted persistence.
 */
export async function saveUserDataToCloud(
  uid: string,
  data: Partial<CloudUserData>
): Promise<void> {
  if (!uid) return;
  try {
    const userDocRef = doc(db, "users", uid);
    const sanitizedData = removeUndefined(data);
    await setDoc(
      userDocRef,
      {
        ...sanitizedData,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    console.error("Failed to sync data with Firestore:", error);
    throw error;
  }
}

/**
 * Loads the user's secure cloud parameters.
 */
export async function loadUserDataFromCloud(
  uid: string
): Promise<CloudUserData | null> {
  if (!uid) return null;
  try {
    const userDocRef = doc(db, "users", uid);
    const docSnap = await getDoc(userDocRef);
    if (docSnap.exists()) {
      return docSnap.data() as CloudUserData;
    }
    return null;
  } catch (error) {
    console.error("Failed to load data from Firestore:", error);
    throw error;
  }
}

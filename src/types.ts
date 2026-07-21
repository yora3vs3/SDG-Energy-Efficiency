/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Appliance {
  id: string;
  name: string; // e.g. "Refrigerator", "LED Bulb", "Air Conditioner", "Microwave"
  wattage: number; // in Watts
  hoursPerDay: number; // hours used daily
  quantity: number;
  isEnergyStar: boolean;
}

export interface Room {
  id: string;
  name: string; // e.g. "Kitchen", "Living Room", "Bedroom 1"
  appliances: Appliance[];
}

export interface UserProfile {
  householdSize: number; // number of residents
  occupancyFactor: number; // e.g. 1.0 for always occupied, 0.6 for working-hours out
  monthlyElectricityBill: number; // in USD
  targetSavingsPercentage: number; // e.g. 15%
  region: string; // e.g. "North America", "Europe", "Africa (East EAT)"
}

export interface SecuritySettings {
  localEncryptionEnabled: boolean;
  anonymizePeerData: boolean;
  dataProtectionKey: string;
  encryptionAlgorithm: string; // AES-GCM, Simple Rot13, XOR (we can show actual encrypted string representation!)
}

export interface SecurityLog {
  id: string;
  timestamp: string;
  action: string;
  status: "secure" | "info" | "warning";
  payloadSnippet?: string;
}

export interface TrackProposal {
  id: string;
  trackName: string;
  lead: string;
  status: "Draft" | "Reviewing" | "Completed";
  title: string;
  description: string;
  deadline: string;
  content: string;
}

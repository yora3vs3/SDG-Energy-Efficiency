/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Room, UserProfile, TrackProposal, SecuritySettings } from "../types";

export const INITIAL_USER_PROFILE: UserProfile = {
  householdSize: 2,
  occupancyFactor: 0.8,
  monthlyElectricityBill: 120,
  targetSavingsPercentage: 15,
  region: "North America"
};

export const INITIAL_SECURITY_SETTINGS: SecuritySettings = {
  localEncryptionEnabled: true,
  anonymizePeerData: true,
  dataProtectionKey: "QA-SHIELD-2026-KEY",
  encryptionAlgorithm: "AES-GCM (256-bit)"
};

export const INITIAL_ROOMS: Room[] = [
  {
    id: "r1",
    name: "Kitchen",
    appliances: [
      { id: "a1", name: "Refrigerator (Old)", wattage: 250, hoursPerDay: 24, quantity: 1, isEnergyStar: false },
      { id: "a2", name: "Microwave Oven", wattage: 1200, hoursPerDay: 0.5, quantity: 1, isEnergyStar: true },
      { id: "a3", name: "Ceiling Light", wattage: 60, hoursPerDay: 6, quantity: 2, isEnergyStar: false }
    ]
  },
  {
    id: "r2",
    name: "Living Room",
    appliances: [
      { id: "a4", name: "Air Conditioner (Window AC)", wattage: 1200, hoursPerDay: 5, quantity: 1, isEnergyStar: false },
      { id: "a5", name: "Smart TV", wattage: 150, hoursPerDay: 4, quantity: 1, isEnergyStar: true },
      { id: "a6", name: "Standing Lamps", wattage: 40, hoursPerDay: 5, quantity: 3, isEnergyStar: false }
    ]
  },
  {
    id: "r3",
    name: "Master Bedroom",
    appliances: [
      { id: "a7", name: "Laptop & Charger", wattage: 65, hoursPerDay: 8, quantity: 2, isEnergyStar: true },
      { id: "a8", name: "Table Fan", wattage: 50, hoursPerDay: 6, quantity: 1, isEnergyStar: false },
      { id: "a9", name: "LED Bulbs", wattage: 9, hoursPerDay: 4, quantity: 4, isEnergyStar: true }
    ]
  }
];

export const TEMPLATE_APPLIANCES = [
  { name: "LED Bulb", wattage: 9, hoursPerDay: 5, isEnergyStar: true },
  { name: "Incandescent Bulb", wattage: 60, hoursPerDay: 5, isEnergyStar: false },
  { name: "Refrigerator", wattage: 150, hoursPerDay: 24, isEnergyStar: true },
  { name: "Air Conditioner", wattage: 1200, hoursPerDay: 6, isEnergyStar: false },
  { name: "Heater / Radiator", wattage: 1500, hoursPerDay: 4, isEnergyStar: false },
  { name: "Microwave", wattage: 1000, hoursPerDay: 0.5, isEnergyStar: true },
  { name: "Dishwasher", wattage: 1200, hoursPerDay: 1, isEnergyStar: true },
  { name: "Washing Machine", wattage: 500, hoursPerDay: 1, isEnergyStar: true },
  { name: "Clothes Dryer", wattage: 3000, hoursPerDay: 0.5, isEnergyStar: false },
  { name: "Desktop Gaming PC", wattage: 450, hoursPerDay: 4, isEnergyStar: false },
  { name: "Smart TV", wattage: 120, hoursPerDay: 5, isEnergyStar: true },
  { name: "Air Purifier", wattage: 40, hoursPerDay: 12, isEnergyStar: true }
];

export const TRACK_PROPOSALS: TrackProposal[] = [
  {
    id: "tp1",
    trackName: "Advanced Data Analytics Track",
    lead: "Nadya Teshome Abraha",
    status: "Completed",
    title: "Mathematical Appliance Modeling & Regional Utility Analytics",
    description: "Develops statistical estimations for tenant appliance draws based on occupancy factors, household size, and region.",
    deadline: "Wednesday, 9:00 PM EAT",
    content: `### Objective
Create accurate, software-only mathematical models that estimate household energy footprints without expensive hardware sensors.

### Methodology
1. **Mathematical Load Formulation**:
   $$P_{\\text{est}} = \\sum_{r \\in \\text{Rooms}} \\sum_{a \\in \\text{Appliances}} (P_a \\times T_a \\times Q_a)$$
   Where $P_a$ is wattage, $T_a$ is average active hours per day adjusted by Occupancy Factor, and $Q_a$ is quantity.

2. **Regional Calibration Factors**:
   - North America: Peak multiplier 1.2x (high HVAC loads).
   - Europe: Standard multiplier 0.8x (efficient gas-heated baseline).
   - Africa (East EAT): Standard multiplier 0.5x (temperate climate baseline, lower heavy appliance profile).

3. **SDG 7 Goals Correlation**:
   Establish a 'Green Benchmark' curve targeting 30% lower than average regional usage as a guide for behavioral modification suggestions.`
  },
  {
    id: "tp2",
    trackName: "IT Automation Track",
    lead: "Hemapriya Kanagala",
    status: "Completed",
    title: "Lightweight Full-Stack MVP Architecture & Vite/Express Bridging",
    description: "Builds a fast, single-screen dashboard experience utilizing Express and Vite, optimizing memory usage and ensuring smooth interactions.",
    deadline: "Wednesday, 9:00 PM EAT",
    content: `### Implementation Architecture
Evaluated options like Streamlit and Power BI for quick prototyping, selecting a full-stack React + Express server for maximum flexibility, security of AI credentials, and precise visual craft.

### Selected Tech Stack
- **Frontend**: React 19, Recharts (flexible, lightweight canvas scaling), Tailwind CSS (responsive grids), and Framer Motion.
- **Backend**: Express.js handling data formatting, proxying Gemini requests, and calculating benchmark comparisons.
- **Hosting / Deployability**: Single self-contained container running behind an Nginx reverse proxy on port 3000.

### Automation Tasks Completed
- Set up automatic room-level sum calculations.
- Integrated template presets for instant appliance inserts.
- Established local state mirroring with encrypted local storage updates.`
  },
  {
    id: "tp3",
    trackName: "Cybersecurity Track",
    lead: "James Muigai Gitau",
    status: "Completed",
    title: "Zero-Trust Privacy Protocol & Local Cryptographic Shielding",
    description: "Establishes a defense protocol for tenants' usage profiles, encrypting local state metadata and anonymizing peer comparative benchmarks.",
    deadline: "Wednesday, 9:00 PM EAT",
    content: `### Threat Assessment & Privacy Risk
Tenant appliances and household schedules can be analyzed to reveal daily occupancies and specific lifestyles. To mitigate this without hardware overhead, we implement a Zero-Trust client-side encryption layer.

### Implemented Safeguards
1. **Local State Encryption**:
   Encrypts stored room arrays and appliance details inside the client's memory/localStorage so that other applications or unauthorized users reading browser caches only see ciphertext.
   
2. **Anonymized Peer Submissions**:
   Strips zipcodes and occupant details, utilizing randomized hashes when querying community benchmarks to prevent side-channel re-identification.
   
3. **AES-GCM Simulation**:
   Visualizes the exact cryptographic transform (Plaintext ↔ Ciphertext) in a live sandbox, demonstrating transparency and security compliance.`
  }
];

export const SLACK_MEETING_TIMES = [
  { eatTime: "Wednesday, 9:00 PM EAT", label: "Preferred Next Weekly Sync (Post-Proposals Review)" },
  { eatTime: "Wednesday, 8:00 PM EAT", label: "Alternative Back-up slot" },
  { eatTime: "Wednesday, 10:00 PM EAT", label: "Late slot if connectivity is lagging" }
];

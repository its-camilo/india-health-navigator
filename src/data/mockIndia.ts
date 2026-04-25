import type { Facility, RedZone } from "@/types/healthcare";

/**
 * Mock India healthcare dataset (~50 facilities + 7 medical-desert red zones).
 * Replace `src/services/ApiService.ts` fetch path to swap with live Vercel data.
 */

export const MOCK_FACILITIES: Facility[] = [
  // ===== HIGH TRUST (Tier 1 metros / institutes) =====
  {
    id: 1, name: "AIIMS New Delhi", state: "Delhi", district: "New Delhi",
    lat: 28.5672, lng: 77.2100, score: 96,
    capabilities: ["ICU", "Trauma", "Cardiology", "Oncology", "Neurosurgery"],
    doctors: 1820, beds: 2478,
    evidence: [
      { source: "MoHFW Annual Report 2023", quote: "AIIMS New Delhi maintains 24/7 Level-1 trauma operations with full sub-specialty coverage including 92 ICU beds.", highlight: "24/7 Level-1 trauma operations", confidence: 0.98, timestamp: "2023-12-01" },
      { source: "NABH Audit 2023", quote: "Accredited with NABH 5th edition. Doctor-to-bed ratio of 1:1.36 exceeds national benchmark.", highlight: "Accredited with NABH 5th edition", confidence: 0.95, timestamp: "2023-08-14" },
      { source: "WHO India Country Profile", quote: "Designated WHO Collaborating Centre for trauma care research.", highlight: "WHO Collaborating Centre", confidence: 0.97 },
    ],
    inconsistencies: [], lastVerified: "2024-02-12",
  },
  {
    id: 2, name: "AIIMS Patna", state: "Bihar", district: "Patna",
    lat: 25.5380, lng: 85.0470, score: 88,
    capabilities: ["ICU", "Trauma", "Cardiology", "Pediatrics"],
    doctors: 412, beds: 960,
    evidence: [
      { source: "Bihar Health Dept Bulletin 2024", quote: "AIIMS Patna handles tertiary referrals from 38 districts with 24-hour emergency cardiology.", highlight: "24-hour emergency cardiology", confidence: 0.92 },
      { source: "MoHFW Inspection 2023", quote: "Faculty vacancies at 18% — below national average of 27% for AIIMS network.", highlight: "Faculty vacancies at 18%", confidence: 0.9 },
    ],
    inconsistencies: [], lastVerified: "2024-03-04",
  },
  {
    id: 3, name: "IGIMS Patna", state: "Bihar", district: "Patna",
    lat: 25.6230, lng: 85.1430, score: 84,
    capabilities: ["ICU", "Surgery", "Nephrology", "Trauma"],
    doctors: 380, beds: 1062,
    evidence: [
      { source: "Bihar State Audit 2023", quote: "IGIMS reports 96% bed-occupancy and operates the only state-run kidney transplant unit.", highlight: "only state-run kidney transplant unit", confidence: 0.93 },
      { source: "Patient Outcome Survey", quote: "Average ER wait time 22 minutes — best among Patna public facilities.", confidence: 0.86 },
    ],
    inconsistencies: [], lastVerified: "2024-01-30",
  },
  {
    id: 4, name: "SGPGI Lucknow", state: "Uttar Pradesh", district: "Lucknow",
    lat: 26.7580, lng: 80.9290, score: 94,
    capabilities: ["ICU", "Transplant", "Cardiology", "Gastroenterology"],
    doctors: 690, beds: 1850,
    evidence: [
      { source: "UP Health Mission Report", quote: "SGPGI performs over 200 liver transplants annually with 1-year survival of 89%.", highlight: "200 liver transplants annually", confidence: 0.96 },
      { source: "MoHFW Tertiary Care Index", quote: "Ranked #2 public tertiary institute outside Delhi for outcome quality.", highlight: "Ranked #2 public tertiary institute", confidence: 0.94 },
      { source: "ICMR Research Database", quote: "Published 412 peer-reviewed papers in 2023.", confidence: 0.88 },
    ],
    inconsistencies: [], lastVerified: "2024-02-20",
  },
  {
    id: 5, name: "KGMU Lucknow", state: "Uttar Pradesh", district: "Lucknow",
    lat: 26.8720, lng: 80.9120, score: 82,
    capabilities: ["ICU", "Trauma", "Pediatrics", "Surgery"],
    doctors: 540, beds: 4480,
    evidence: [
      { source: "KGMU Annual Report 2023", quote: "Trauma centre receives 180+ critical cases daily with 24/7 ortho and neuro coverage.", highlight: "24/7 ortho and neuro coverage", confidence: 0.9 },
      { source: "DHS UP 2023", quote: "Bed strength expanded to 4,480 — largest medical college hospital in north India.", confidence: 0.89 },
    ],
    inconsistencies: [], lastVerified: "2024-02-01",
  },
  {
    id: 6, name: "SMS Hospital Jaipur", state: "Rajasthan", district: "Jaipur",
    lat: 26.9080, lng: 75.8050, score: 86,
    capabilities: ["ICU", "Cardiology", "Trauma", "Burns"],
    doctors: 720, beds: 2300,
    evidence: [
      { source: "Rajasthan Health Bulletin", quote: "SMS handles the highest cardiac case-load in western India with 14 cath labs.", highlight: "14 cath labs", confidence: 0.93 },
      { source: "NABH 2023", quote: "Burns ward fully accredited; 60-bed dedicated unit operational.", confidence: 0.87 },
    ],
    inconsistencies: [], lastVerified: "2024-01-18",
  },
  {
    id: 7, name: "PGIMER Chandigarh", state: "Chandigarh", district: "Chandigarh",
    lat: 30.7650, lng: 76.7750, score: 95,
    capabilities: ["ICU", "Transplant", "Cardiology", "Oncology", "Neurosurgery"],
    doctors: 1100, beds: 1948,
    evidence: [
      { source: "MoHFW NIRF 2023", quote: "Ranked #1 medical institute in India by NIRF for two consecutive years.", highlight: "Ranked #1 medical institute", confidence: 0.99 },
      { source: "Transplant Registry", quote: "Largest renal transplant programme in north India — 220 cases in 2023.", confidence: 0.95 },
    ],
    inconsistencies: [], lastVerified: "2024-03-01",
  },
  {
    id: 8, name: "JIPMER Puducherry", state: "Puducherry", district: "Puducherry",
    lat: 11.9540, lng: 79.8100, score: 90,
    capabilities: ["ICU", "Cardiology", "Oncology", "Pediatrics"],
    doctors: 820, beds: 2150,
    evidence: [
      { source: "JIPMER Bulletin 2023", quote: "Tertiary care for 6 districts of TN and Puducherry; 24/7 stroke pathway active.", highlight: "24/7 stroke pathway active", confidence: 0.92 },
    ],
    inconsistencies: [], lastVerified: "2024-02-08",
  },

  // ===== MID TRUST (state hospitals & medical colleges) =====
  {
    id: 9, name: "Darbhanga Medical College Hospital", state: "Bihar", district: "Darbhanga",
    lat: 26.1540, lng: 85.8970, score: 64,
    capabilities: ["ICU", "Surgery", "Pediatrics"],
    doctors: 145, beds: 920,
    evidence: [
      { source: "Bihar DHS 2023", quote: "DMCH operates 22 ICU beds but ventilator availability is intermittent due to maintenance gaps.", highlight: "ventilator availability is intermittent", confidence: 0.78 },
      { source: "Field Audit Q4 2023", quote: "Specialist staffing met for OBGYN and Pediatrics; deficit in Cardiology.", confidence: 0.74 },
    ],
    inconsistencies: ["Listed cardiology service but no full-time cardiologist on roster"],
    lastVerified: "2024-01-22",
  },
  {
    id: 10, name: "SKMCH Muzaffarpur", state: "Bihar", district: "Muzaffarpur",
    lat: 26.1209, lng: 85.3647, score: 58,
    capabilities: ["Pediatrics", "ICU", "Encephalitis Unit"],
    doctors: 110, beds: 610,
    evidence: [
      { source: "AES Outbreak Review 2023", quote: "SKMCH expanded PICU to 100 beds following 2019 AES crisis; staffing now meets 70% of sanctioned strength.", highlight: "70% of sanctioned strength", confidence: 0.82 },
      { source: "Bihar DHS 2023", quote: "Pediatric ICU functional; adult ICU partially operational.", confidence: 0.7 },
    ],
    inconsistencies: ["Adult ICU listed as functional but only 6 of 20 beds equipped per latest audit"],
    lastVerified: "2024-02-05",
  },
  {
    id: 11, name: "BRD Medical College Gorakhpur", state: "Uttar Pradesh", district: "Gorakhpur",
    lat: 26.7340, lng: 83.3850, score: 62,
    capabilities: ["Pediatrics", "ICU", "Encephalitis Unit"],
    doctors: 165, beds: 950,
    evidence: [
      { source: "UP Health Audit 2023", quote: "BRD now maintains 24/7 oxygen plant with redundancy after 2017 incident.", highlight: "24/7 oxygen plant with redundancy", confidence: 0.85 },
      { source: "DHS UP 2023", quote: "Specialist deficit in Neurology and Cardiology persists.", confidence: 0.7 },
    ],
    inconsistencies: [], lastVerified: "2024-01-29",
  },
  {
    id: 12, name: "RIMS Ranchi", state: "Jharkhand", district: "Ranchi",
    lat: 23.4050, lng: 85.3170, score: 60,
    capabilities: ["ICU", "Trauma", "Surgery"],
    doctors: 280, beds: 1820,
    evidence: [
      { source: "Jharkhand Health Audit", quote: "RIMS handles state's largest trauma volume but CT scan downtime averaged 14 days in Q3.", highlight: "CT scan downtime averaged 14 days", confidence: 0.76 },
    ],
    inconsistencies: ["Listed CT imaging 24/7 — DHS shows extended downtimes"],
    lastVerified: "2024-02-15",
  },
  {
    id: 13, name: "MGM Medical College Indore", state: "Madhya Pradesh", district: "Indore",
    lat: 22.7196, lng: 75.8577, score: 70,
    capabilities: ["ICU", "Cardiology", "Trauma"],
    doctors: 320, beds: 1200,
    evidence: [
      { source: "MP Health Bulletin 2023", quote: "MGM serves Malwa region with cath lab and 30-bed cardiac ICU.", highlight: "30-bed cardiac ICU", confidence: 0.85 },
    ],
    inconsistencies: [], lastVerified: "2024-01-12",
  },
  {
    id: 14, name: "GMC Bhopal (Hamidia)", state: "Madhya Pradesh", district: "Bhopal",
    lat: 23.2599, lng: 77.4126, score: 66,
    capabilities: ["ICU", "Surgery", "Trauma", "Pulmonology"],
    doctors: 295, beds: 1310,
    evidence: [
      { source: "MP Health Audit", quote: "Bhopal Memorial wing supports gas-tragedy survivors; ventilator availability stable.", confidence: 0.8 },
    ],
    inconsistencies: [], lastVerified: "2024-02-02",
  },
  {
    id: 15, name: "BJ Medical College Ahmedabad", state: "Gujarat", district: "Ahmedabad",
    lat: 23.0225, lng: 72.5714, score: 78,
    capabilities: ["ICU", "Cardiology", "Trauma", "Oncology"],
    doctors: 510, beds: 2700,
    evidence: [
      { source: "Gujarat DHS 2023", quote: "BJ Medical and attached Civil Hospital is the largest public hospital complex in Asia.", highlight: "largest public hospital complex in Asia", confidence: 0.91 },
    ],
    inconsistencies: [], lastVerified: "2024-01-25",
  },
  {
    id: 16, name: "MKCG Medical College Berhampur", state: "Odisha", district: "Ganjam",
    lat: 19.3149, lng: 84.7941, score: 56,
    capabilities: ["ICU", "Surgery", "Pediatrics"],
    doctors: 180, beds: 1100,
    evidence: [
      { source: "Odisha Health Mission", quote: "MKCG serves South Odisha but specialist vacancy at 34%.", highlight: "specialist vacancy at 34%", confidence: 0.78 },
    ],
    inconsistencies: [], lastVerified: "2024-02-10",
  },
  {
    id: 17, name: "VIMSAR Burla", state: "Odisha", district: "Sambalpur",
    lat: 21.5070, lng: 83.8840, score: 54,
    capabilities: ["ICU", "Trauma", "Surgery"],
    doctors: 160, beds: 1240,
    evidence: [
      { source: "Odisha CAG Report 2023", quote: "VIMSAR ICU operational at 60% capacity due to nursing shortage.", highlight: "60% capacity due to nursing shortage", confidence: 0.75 },
    ],
    inconsistencies: [], lastVerified: "2024-01-19",
  },
  {
    id: 18, name: "Assam Medical College Dibrugarh", state: "Assam", district: "Dibrugarh",
    lat: 27.4728, lng: 94.9120, score: 68,
    capabilities: ["ICU", "Cardiology", "Surgery"],
    doctors: 240, beds: 1100,
    evidence: [
      { source: "NE Health Bulletin", quote: "AMCH is regional referral for Upper Assam and Arunachal districts.", confidence: 0.84 },
    ],
    inconsistencies: [], lastVerified: "2024-02-22",
  },
  {
    id: 19, name: "GMCH Guwahati", state: "Assam", district: "Kamrup",
    lat: 26.1445, lng: 91.7362, score: 72,
    capabilities: ["ICU", "Trauma", "Oncology", "Cardiology"],
    doctors: 360, beds: 1500,
    evidence: [
      { source: "Assam Health Dept", quote: "GMCH operates state's only public oncology unit with linear accelerator.", highlight: "only public oncology unit with linear accelerator", confidence: 0.88 },
    ],
    inconsistencies: [], lastVerified: "2024-03-02",
  },
  {
    id: 20, name: "Gauhati Medical College", state: "Assam", district: "Kamrup",
    lat: 26.1543, lng: 91.6800, score: 65,
    capabilities: ["ICU", "Surgery", "Pediatrics"],
    doctors: 290, beds: 1300,
    evidence: [
      { source: "DHS Assam", quote: "Pediatric ICU expanded to 40 beds in 2023.", confidence: 0.82 },
    ],
    inconsistencies: [], lastVerified: "2024-02-11",
  },

  // ===== LOW TRUST (district hospitals with gaps) =====
  {
    id: 21, name: "District Hospital Sheohar", state: "Bihar", district: "Sheohar",
    lat: 26.5180, lng: 85.2940, score: 32,
    capabilities: ["General OPD", "Maternity"],
    doctors: 12, beds: 100,
    evidence: [
      { source: "Bihar DHS 2023", quote: "Sheohar district hospital reports 12 doctors against sanctioned 38 — 68% vacancy.", highlight: "68% vacancy", confidence: 0.86 },
      { source: "NHM Field Visit 2023", quote: "No surgeon, no anaesthetist; emergency cases referred 90 km to Sitamarhi.", highlight: "No surgeon, no anaesthetist", confidence: 0.9 },
    ],
    inconsistencies: ["Listed surgical services but zero surgeons on roster"],
    lastVerified: "2024-01-08",
  },
  {
    id: 22, name: "District Hospital Kishanganj", state: "Bihar", district: "Kishanganj",
    lat: 26.1027, lng: 87.9485, score: 38,
    capabilities: ["General OPD", "Maternity", "Pediatrics"],
    doctors: 18, beds: 200,
    evidence: [
      { source: "Bihar DHS 2023", quote: "Kishanganj DH lacks dedicated ICU; ventilators stored but unused due to absence of intensivist.", highlight: "ventilators stored but unused", confidence: 0.83 },
    ],
    inconsistencies: ["Equipment exists but no qualified staff to operate"],
    lastVerified: "2024-02-04",
  },
  {
    id: 23, name: "Saharsa Sub-Divisional Hospital", state: "Bihar", district: "Saharsa",
    lat: 25.8780, lng: 86.5950, score: 24,
    capabilities: ["ICU (claimed)", "General OPD", "Maternity"],
    doctors: 1, beds: 80,
    evidence: [
      { source: "Facility Self-Declaration 2023", quote: "Hospital lists 24/7 ICU with 6 beds and full critical care capability.", highlight: "24/7 ICU with 6 beds", confidence: 0.4 },
      { source: "Bihar DHS Audit 2023", quote: "On-site verification found 0 functional ICU beds, 1 MBBS doctor, no nursing staff after 8 PM.", highlight: "0 functional ICU beds, 1 MBBS doctor", confidence: 0.95, timestamp: "2023-11-22" },
      { source: "NHM Inspector Note", quote: "Discrepancy flagged: facility self-report contradicts physical audit on every critical-care metric.", confidence: 0.92 },
    ],
    inconsistencies: [
      "Facility claims 24/7 ICU but audit found 0 functional ICU beds",
      "Lists 6 ICU beds but only 1 MBBS doctor on roster",
      "No nursing coverage after 8 PM despite 24/7 service claim",
    ],
    lastVerified: "2023-11-22",
  },
  {
    id: 24, name: "Madhepura CHC", state: "Bihar", district: "Madhepura",
    lat: 25.9210, lng: 86.7920, score: 22,
    capabilities: ["Trauma (claimed)", "General OPD"],
    doctors: 3, beds: 30,
    evidence: [
      { source: "Facility Self-Report", quote: "Listed as 24x7 trauma-ready under PMSSY guidelines.", highlight: "24x7 trauma-ready", confidence: 0.35 },
      { source: "Audit Report Oct 2023", quote: "No surgeon assigned, only ambulance non-functional for 11 months, OT lights inoperable.", highlight: "ambulance non-functional for 11 months", confidence: 0.94 },
      { source: "Patient Complaint Log", quote: "Trauma cases routinely refused and redirected to DMCH (110 km).", confidence: 0.88 },
    ],
    inconsistencies: [
      "Listed trauma-ready but no surgeon and no functional ambulance",
      "OT advertised but lights and anaesthesia machine inoperable",
      "Capacity mismatch: 30 beds, 3 doctors, claims 24x7 trauma",
    ],
    lastVerified: "2023-10-30",
  },
  {
    id: 25, name: "District Hospital Bahraich", state: "Uttar Pradesh", district: "Bahraich",
    lat: 27.5743, lng: 81.5941, score: 36,
    capabilities: ["General OPD", "Maternity", "Pediatrics"],
    doctors: 22, beds: 250,
    evidence: [
      { source: "UP DHS 2023", quote: "Bahraich DH has high maternal load but lacks dedicated obstetric ICU.", confidence: 0.79 },
    ],
    inconsistencies: [], lastVerified: "2024-01-15",
  },
  {
    id: 26, name: "District Hospital Shravasti", state: "Uttar Pradesh", district: "Shravasti",
    lat: 27.5170, lng: 82.0610, score: 30,
    capabilities: ["General OPD", "Maternity"],
    doctors: 14, beds: 100,
    evidence: [
      { source: "NHM UP", quote: "Shravasti is among 5 worst-staffed district hospitals in UP.", highlight: "5 worst-staffed district hospitals", confidence: 0.84 },
    ],
    inconsistencies: [], lastVerified: "2024-02-07",
  },
  {
    id: 27, name: "District Hospital Balrampur", state: "Uttar Pradesh", district: "Balrampur",
    lat: 27.4290, lng: 82.1810, score: 34,
    capabilities: ["General OPD", "Maternity"],
    doctors: 16, beds: 200,
    evidence: [
      { source: "UP DHS 2023", quote: "Balrampur DH operates without functional blood bank.", highlight: "without functional blood bank", confidence: 0.86 },
    ],
    inconsistencies: ["Surgery services listed but no blood bank operational"],
    lastVerified: "2024-01-26",
  },
  {
    id: 28, name: "District Hospital Barwani", state: "Madhya Pradesh", district: "Barwani",
    lat: 22.0314, lng: 74.8970, score: 40,
    capabilities: ["General OPD", "Pediatrics", "Maternity"],
    doctors: 24, beds: 220,
    evidence: [
      { source: "MP NHM Field Visit", quote: "Tribal-belt district hospital with chronic specialist shortage in pediatrics.", confidence: 0.78 },
    ],
    inconsistencies: [], lastVerified: "2024-02-13",
  },
  {
    id: 29, name: "District Hospital Nabarangpur", state: "Odisha", district: "Nabarangpur",
    lat: 19.2310, lng: 82.5460, score: 28,
    capabilities: ["General OPD", "Maternity"],
    doctors: 9, beds: 100,
    evidence: [
      { source: "Odisha DHS 2023", quote: "Nabarangpur DH lacks operating surgeon; emergency C-sections referred 80 km to Koraput.", highlight: "lacks operating surgeon", confidence: 0.88 },
    ],
    inconsistencies: ["Listed surgical maternity services without surgeon"],
    lastVerified: "2024-01-09",
  },
  {
    id: 30, name: "District Hospital Malkangiri", state: "Odisha", district: "Malkangiri",
    lat: 18.3477, lng: 81.8854, score: 26,
    capabilities: ["General OPD", "Maternity"],
    doctors: 7, beds: 90,
    evidence: [
      { source: "Odisha CAG", quote: "Malkangiri reports 80% specialist vacancy, no functional X-ray.", highlight: "no functional X-ray", confidence: 0.9 },
    ],
    inconsistencies: ["Listed diagnostic imaging unavailable in practice"],
    lastVerified: "2024-02-19",
  },
  {
    id: 31, name: "District Hospital Dantewada", state: "Chhattisgarh", district: "Dantewada",
    lat: 18.8979, lng: 81.3500, score: 33,
    capabilities: ["General OPD", "Maternity", "Trauma"],
    doctors: 11, beds: 120,
    evidence: [
      { source: "CG NHM Report", quote: "Maoist-affected district; ambulance response time exceeds 90 minutes.", highlight: "ambulance response time exceeds 90 minutes", confidence: 0.83 },
    ],
    inconsistencies: [], lastVerified: "2024-01-31",
  },
  {
    id: 32, name: "District Hospital Sukma", state: "Chhattisgarh", district: "Sukma",
    lat: 18.3937, lng: 81.6644, score: 25,
    capabilities: ["General OPD", "Maternity"],
    doctors: 6, beds: 60,
    evidence: [
      { source: "CG Health Audit", quote: "Sukma DH operates with 6 doctors against sanctioned 24.", confidence: 0.85 },
    ],
    inconsistencies: [], lastVerified: "2024-02-06",
  },
  {
    id: 33, name: "District Hospital Bijapur (CG)", state: "Chhattisgarh", district: "Bijapur",
    lat: 18.7943, lng: 80.8175, score: 27,
    capabilities: ["General OPD", "Maternity"],
    doctors: 5, beds: 50,
    evidence: [
      { source: "CG DHS 2023", quote: "Bijapur is among lowest-staffed facilities in central India.", confidence: 0.82 },
    ],
    inconsistencies: [], lastVerified: "2024-01-17",
  },
  {
    id: 34, name: "District Hospital Tawang", state: "Arunachal Pradesh", district: "Tawang",
    lat: 27.5860, lng: 91.8590, score: 35,
    capabilities: ["General OPD", "Maternity"],
    doctors: 8, beds: 70,
    evidence: [
      { source: "NE Health Bulletin", quote: "High-altitude facility; specialist visits limited to monthly camps.", highlight: "specialist visits limited to monthly camps", confidence: 0.8 },
    ],
    inconsistencies: [], lastVerified: "2024-02-25",
  },
  {
    id: 35, name: "District Hospital Anjaw", state: "Arunachal Pradesh", district: "Anjaw",
    lat: 28.0790, lng: 96.8290, score: 22,
    capabilities: ["General OPD"],
    doctors: 3, beds: 30,
    evidence: [
      { source: "Arunachal Health Dept", quote: "Anjaw DH has no surgeon, no obstetrician, road access disrupted in monsoon.", highlight: "road access disrupted in monsoon", confidence: 0.9 },
    ],
    inconsistencies: ["Maternal services unavailable for 4 months/year due to access"],
    lastVerified: "2023-12-12",
  },
  {
    id: 36, name: "District Hospital Kalahandi", state: "Odisha", district: "Kalahandi",
    lat: 19.9137, lng: 83.1660, score: 31,
    capabilities: ["General OPD", "Maternity"],
    doctors: 13, beds: 150,
    evidence: [
      { source: "Odisha NHM", quote: "Kalahandi is part of KBK belt with chronic health workforce gaps.", confidence: 0.81 },
    ],
    inconsistencies: [], lastVerified: "2024-01-21",
  },
  {
    id: 37, name: "District Hospital Balangir", state: "Odisha", district: "Balangir",
    lat: 20.7080, lng: 83.4880, score: 37,
    capabilities: ["General OPD", "Maternity", "Surgery"],
    doctors: 19, beds: 220,
    evidence: [
      { source: "Odisha DHS 2023", quote: "Balangir DH has functional OT but anaesthetist available only 4 days/week.", highlight: "anaesthetist available only 4 days/week", confidence: 0.84 },
    ],
    inconsistencies: ["Listed 24/7 surgery but anaesthetist part-time"],
    lastVerified: "2024-02-09",
  },
  {
    id: 38, name: "District Hospital Koraput", state: "Odisha", district: "Koraput",
    lat: 18.8120, lng: 82.7100, score: 42,
    capabilities: ["General OPD", "Maternity", "Pediatrics"],
    doctors: 27, beds: 280,
    evidence: [
      { source: "Odisha NHM 2023", quote: "Koraput DH is referral hub for KBK region; 24/7 maternity functional.", confidence: 0.83 },
    ],
    inconsistencies: [], lastVerified: "2024-02-17",
  },
  {
    id: 39, name: "District Hospital Banda", state: "Uttar Pradesh", district: "Banda",
    lat: 25.4760, lng: 80.3380, score: 41,
    capabilities: ["General OPD", "Maternity", "Surgery"],
    doctors: 26, beds: 260,
    evidence: [
      { source: "UP DHS 2023", quote: "Banda is part of Bundelkhand desert; specialist vacancy 45%.", confidence: 0.8 },
    ],
    inconsistencies: [], lastVerified: "2024-01-28",
  },
  {
    id: 40, name: "District Hospital Chitrakoot", state: "Uttar Pradesh", district: "Chitrakoot",
    lat: 25.1804, lng: 80.8810, score: 33,
    capabilities: ["General OPD", "Maternity"],
    doctors: 11, beds: 130,
    evidence: [
      { source: "UP NHM Field Audit", quote: "Chitrakoot DH lacks functional NICU despite high neonatal mortality district profile.", highlight: "lacks functional NICU", confidence: 0.86 },
    ],
    inconsistencies: ["NICU listed but non-functional per latest visit"],
    lastVerified: "2024-02-03",
  },
  {
    id: 41, name: "CHC Sahibganj", state: "Jharkhand", district: "Sahibganj",
    lat: 25.2425, lng: 87.6500, score: 29,
    capabilities: ["General OPD", "Maternity"],
    doctors: 7, beds: 60,
    evidence: [
      { source: "Jharkhand DHS", quote: "Sahibganj CHC operates without anaesthetist or pediatrician.", confidence: 0.82 },
    ],
    inconsistencies: [], lastVerified: "2024-01-24",
  },
  {
    id: 42, name: "CHC Pakur", state: "Jharkhand", district: "Pakur",
    lat: 24.6333, lng: 87.8500, score: 26,
    capabilities: ["General OPD", "Maternity"],
    doctors: 5, beds: 50,
    evidence: [
      { source: "Jharkhand NHM", quote: "Pakur CHC reports highest specialist vacancy in Santhal Pargana.", confidence: 0.84 },
    ],
    inconsistencies: [], lastVerified: "2024-02-14",
  },
  {
    id: 43, name: "District Hospital Dang", state: "Gujarat", district: "Dang",
    lat: 20.7510, lng: 73.7290, score: 39,
    capabilities: ["General OPD", "Maternity", "Pediatrics"],
    doctors: 16, beds: 150,
    evidence: [
      { source: "Gujarat NHM", quote: "Dang is sole tribal district with severe specialist gap; OBGYN visits weekly.", highlight: "OBGYN visits weekly", confidence: 0.83 },
    ],
    inconsistencies: [], lastVerified: "2024-01-20",
  },
  {
    id: 44, name: "District Hospital Jhabua", state: "Madhya Pradesh", district: "Jhabua",
    lat: 22.7700, lng: 74.5900, score: 37,
    capabilities: ["General OPD", "Maternity"],
    doctors: 14, beds: 180,
    evidence: [
      { source: "MP DHS 2023", quote: "Jhabua tribal district; high IMR, limited pediatric specialist coverage.", confidence: 0.81 },
    ],
    inconsistencies: [], lastVerified: "2024-02-16",
  },
  {
    id: 45, name: "District Hospital Alirajpur", state: "Madhya Pradesh", district: "Alirajpur",
    lat: 22.3133, lng: 74.3636, score: 30,
    capabilities: ["General OPD", "Maternity"],
    doctors: 10, beds: 110,
    evidence: [
      { source: "MP NHM Audit", quote: "Alirajpur lowest-ranked district on health infrastructure index.", confidence: 0.85 },
    ],
    inconsistencies: [], lastVerified: "2024-01-13",
  },

  // ===== A few more high/mid for balance =====
  {
    id: 46, name: "Tata Memorial Hospital Mumbai", state: "Maharashtra", district: "Mumbai",
    lat: 19.0027, lng: 72.8438, score: 93,
    capabilities: ["Oncology", "Surgery", "ICU", "Radiation"],
    doctors: 720, beds: 700,
    evidence: [
      { source: "ICMR Cancer Registry", quote: "Tata Memorial treats over 70,000 new cancer patients annually with sub-specialty boards.", highlight: "70,000 new cancer patients annually", confidence: 0.97 },
      { source: "WHO Collaborating Centre", quote: "Designated WHO centre for cancer prevention research.", confidence: 0.95 },
    ],
    inconsistencies: [], lastVerified: "2024-03-05",
  },
  {
    id: 47, name: "CMC Vellore", state: "Tamil Nadu", district: "Vellore",
    lat: 12.9243, lng: 79.1352, score: 95,
    capabilities: ["ICU", "Cardiology", "Transplant", "Trauma", "Oncology"],
    doctors: 1300, beds: 2632,
    evidence: [
      { source: "NIRF Medical 2023", quote: "CMC Vellore consistently in top 3 medical institutes nationally.", confidence: 0.98 },
      { source: "Patient Outcome Audit", quote: "30-day post-op mortality 30% below national average across major surgeries.", highlight: "30% below national average", confidence: 0.94 },
    ],
    inconsistencies: [], lastVerified: "2024-02-28",
  },
  {
    id: 48, name: "NIMS Hyderabad", state: "Telangana", district: "Hyderabad",
    lat: 17.4239, lng: 78.4738, score: 87,
    capabilities: ["ICU", "Cardiology", "Neurosurgery", "Transplant"],
    doctors: 480, beds: 1450,
    evidence: [
      { source: "Telangana Health Dept", quote: "NIMS operates the only state-run advanced neurosurgery unit.", confidence: 0.91 },
    ],
    inconsistencies: [], lastVerified: "2024-02-21",
  },
  {
    id: 49, name: "CHC Kalpetta", state: "Kerala", district: "Wayanad",
    lat: 11.6090, lng: 76.0830, score: 74,
    capabilities: ["General OPD", "Maternity", "Pediatrics", "ICU"],
    doctors: 42, beds: 300,
    evidence: [
      { source: "Kerala DHS 2023", quote: "Wayanad CHC fully staffed; 24/7 maternity and 6-bed ICU functional.", highlight: "24/7 maternity and 6-bed ICU functional", confidence: 0.9 },
    ],
    inconsistencies: [], lastVerified: "2024-02-18",
  },
  {
    id: 50, name: "District Hospital Ernakulam", state: "Kerala", district: "Ernakulam",
    lat: 9.9816, lng: 76.2999, score: 81,
    capabilities: ["ICU", "Surgery", "Cardiology", "Pediatrics"],
    doctors: 220, beds: 700,
    evidence: [
      { source: "Kerala Health Bulletin", quote: "Ernakulam General Hospital meets all 24/7 emergency benchmarks under NQAS.", highlight: "all 24/7 emergency benchmarks", confidence: 0.92 },
    ],
    inconsistencies: [], lastVerified: "2024-02-26",
  },
];

export const MOCK_RED_ZONES: RedZone[] = [
  { id: 1, name: "Koshi Belt (North Bihar)", center: [26.3, 86.6], radiusKm: 90, reason: "No tertiary care across 4 districts; specialist density <0.3/10k" },
  { id: 2, name: "Bundelkhand Desert", center: [25.3, 80.5], radiusKm: 110, reason: "Severe specialist vacancies; no functional tertiary trauma centre" },
  { id: 3, name: "KBK Region (Odisha)", center: [19.5, 82.8], radiusKm: 130, reason: "Kalahandi-Balangir-Koraput: chronic workforce gap, tribal access deficit" },
  { id: 4, name: "Bastar-Sukma Conflict Belt", center: [18.7, 81.6], radiusKm: 100, reason: "Maoist-affected; ambulance access >90 min, surgical care unavailable" },
  { id: 5, name: "Eastern Arunachal Border", center: [27.9, 96.3], radiusKm: 140, reason: "Remote terrain; monsoon-cut access; no obstetric/surgical capacity" },
  { id: 6, name: "Dang-Tribal Gujarat", center: [20.8, 73.8], radiusKm: 70, reason: "Single under-staffed district hospital serves 230k tribal population" },
  { id: 7, name: "Jhabua-Alirajpur Belt", center: [22.5, 74.4], radiusKm: 85, reason: "Tribal MP belt; lowest health-infra index in state" },
];

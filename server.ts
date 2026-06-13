import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { initializeApp, getApps } from "firebase-admin/app";
import { getFirestore, Firestore } from "firebase-admin/firestore";
import firebaseConfig from "./firebase-applet-config.json" assert { type: "json" };
import * as ss from "simple-statistics";

const PORT = 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "SleepAdmin2026";

// Interfaces for database record
interface SleepAssessment {
  id: string;
  deletion_code: string;
  timestamp: string;
  age_group: string;
  gender: string;
  occupation: string;
  occupation_other: string;
  chronic_diseases: string[];
  chronic_diseases_other: string;
  isi_score: number;
  severity: string;
  answers: number[];
}

interface StatsBreakdown {
  name: string;
  count: number;
  averageIsi: number;
  stdDev?: number;
}

interface StatsResult {
  totalCount: number;
  averageIsi: number;
  stdDev: number;
  anovaPValue: number;
  ageGroupBreakdown: StatsBreakdown[];
  genderBreakdown: StatsBreakdown[];
  occupationBreakdown: StatsBreakdown[];
  diseaseBreakdown: StatsBreakdown[];
  severityByAge: {
    age_group: string;
    none: number;
    mild: number;
    moderate: number;
    severe: number;
  }[];
  trendData: {
    date: string;
    count: number;
    averageIsi: number;
  }[];
}

// ========== Statistics helpers ==========
function variance(values: number[]): number {
  if (values.length === 0) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const sqDiffs = values.map(v => (v - mean) ** 2);
  return sqDiffs.reduce((a, b) => a + b, 0) / values.length;
}

function stdDev(values: number[]): number {
  return Math.sqrt(variance(values));
}

// ========== Custom ANOVA mathematical computations ==========
function logGamma(x: number): number {
  if (x <= 0) return 0;
  const c = [
    57.1562356658629235, -59.5979603554754912,
    14.1360977747413571, -0.491913816097620199,
    0.339946499848118887e-4, 0.465236289270485756e-4,
    -0.983744753048795646e-4, 0.158088703224912488e-3,
    -0.210264441724114407e-3, 0.217439618115212623e-3,
    -0.164318106536763890e-3, 0.844182239838527432e-4,
    -0.261908384015814087e-4, 0.368991826595316227e-5
  ];
  let sum = 0.99999999999999709182;
  const g = 607/128;
  for (let i = 0; i < c.length; i++) {
    sum += c[i] / (x + i + 1);
  }
  const tmp = x + g + 0.5;
  return (x + 0.5) * Math.log(tmp) - tmp + Math.log(2.5066282746310005 * sum / x);
}

function continuedFraction(x: number, a: number, b: number): number {
  const max_iter = 100;
  const epsilon = 3e-15;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - qab * x / qap;
  if (Math.abs(d) < epsilon) d = epsilon;
  d = 1 / d;
  let h = d;

  for (let m = 1; m <= max_iter; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < epsilon) d = epsilon;
    c = 1 + aa / c;
    if (Math.abs(c) < epsilon) c = epsilon;
    d = 1 / d;
    h *= d * c;

    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < epsilon) d = epsilon;
    c = 1 + aa / c;
    if (Math.abs(c) < epsilon) c = epsilon;
    d = 1 / d;
    h *= d * c;
    
    if (Math.abs(d * c - 1) < epsilon) {
       break;
    }
  }
  return h;
}

function regularizedIncompleteBeta(x: number, a: number, b: number): number {
  if (x < 0 || x > 1) return NaN;
  if (x === 0) return 0;
  if (x === 1) return 1;

  const BT = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) +
    a * Math.log(x) + b * Math.log(1 - x)
  );

  if (x < (a + 1) / (a + b + 2)) {
    return BT * continuedFraction(x, a, b) / a;
  } else {
    return 1 - BT * continuedFraction(1 - x, b, a) / b;
  }
}

function fDistributionCDF(f: number, df1: number, df2: number): number {
  if (f <= 0) return 0;
  const x = (df1 * f) / (df1 * f + df2);
  return regularizedIncompleteBeta(x, df1 / 2, df2 / 2);
}

function computeAnova(groups: number[][]): { fStatistic: number; pValue: number } {
  const k = groups.length;
  const groupMeans = groups.map(g => g.reduce((a, b) => a + b, 0) / g.length);
  const groupSizes = groups.map(g => g.length);
  
  const totalN = groupSizes.reduce((a, b) => a + b, 0);
  const totalSum = groups.reduce((sum, g) => sum + g.reduce((a, b) => a + b, 0), 0);
  const grandMean = totalSum / totalN;

  let ssBetween = 0;
  for (let i = 0; i < k; i++) {
    ssBetween += groupSizes[i] * (groupMeans[i] - grandMean) ** 2;
  }

  let ssWithin = 0;
  for (let i = 0; i < k; i++) {
    const group = groups[i];
    const mean = groupMeans[i];
    for (let j = 0; j < group.length; j++) {
      ssWithin += (group[j] - mean) ** 2;
    }
  }

  const dfBetween = k - 1;
  const dfWithin = totalN - k;

  if (dfBetween <= 0 || dfWithin <= 0) {
    return { fStatistic: 0, pValue: 1.0 };
  }

  const msBetween = ssBetween / dfBetween;
  const msWithin = ssWithin / dfWithin;

  if (msWithin === 0) {
    return { fStatistic: 0, pValue: msBetween === 0 ? 1.0 : 0.0 };
  }

  const fStat = msBetween / msWithin;
  const pVal = 1 - fDistributionCDF(fStat, dfBetween, dfWithin);

  return {
    fStatistic: fStat,
    pValue: isNaN(pVal) ? 1.0 : pVal
  };
}

function anovaPValue(groups: number[][]): number {
  if (groups.length < 2) return 1.0;
  if (groups.some(g => g.length < 2)) return 1.0;
  try {
    const res = computeAnova(groups);
    return Number(res.pValue.toFixed(4));
  } catch (e) {
    console.warn("ANOVA calculation failed:", e);
    return 1.0;
  }
}

function computeStats(records: SleepAssessment[]): StatsResult {
  const totalCount = records.length;
  if (totalCount === 0) {
    return {
      totalCount: 0,
      averageIsi: 0,
      stdDev: 0,
      anovaPValue: 1,
      ageGroupBreakdown: [],
      genderBreakdown: [],
      occupationBreakdown: [],
      diseaseBreakdown: [],
      severityByAge: [],
      trendData: []
    };
  }

  const allScores = records.map(r => r.isi_score);
  const averageIsi = Number((allScores.reduce((a,b)=>a+b,0) / totalCount).toFixed(1));
  const overallStdDev = Number(stdDev(allScores).toFixed(2));

  const standardAges = ["<24", "25-34", "35-44", "45-54", "55-64", "65-74", ">74"];
  const ageScoresMap: Record<string, number[]> = {};
  const ageSumMap: Record<string, number> = {};
  standardAges.forEach(age => { ageScoresMap[age] = []; ageSumMap[age] = 0; });

  const genderMap: Record<string, { count: number; sum: number }> = {};
  const occMap: Record<string, { count: number; sum: number }> = {};
  const diseaseMap: Record<string, { count: number; sum: number }> = {};
  const severityAgeMap: Record<string, { none: number; mild: number; moderate: number; severe: number }> = {};
  standardAges.forEach(age => {
    severityAgeMap[age] = { none: 0, mild: 0, moderate: 0, severe: 0 };
  });
  const trendMap: Record<string, { count: number; sum: number }> = {};

  for (const r of records) {
    const age = r.age_group;
    if (ageScoresMap[age]) {
      ageScoresMap[age].push(r.isi_score);
      ageSumMap[age] += r.isi_score;
    } else {
      ageScoresMap[age] = [r.isi_score];
      ageSumMap[age] = r.isi_score;
    }

    if (severityAgeMap[age]) {
      if (r.severity === "ไม่มีนอนไม่หลับ") severityAgeMap[age].none++;
      else if (r.severity === "เล็กน้อย") severityAgeMap[age].mild++;
      else if (r.severity === "ปานกลาง") severityAgeMap[age].moderate++;
      else if (r.severity === "รุนแรง") severityAgeMap[age].severe++;
    }

    const gKey = r.gender || "ไม่ระบุ";
    if (!genderMap[gKey]) genderMap[gKey] = { count: 0, sum: 0 };
    genderMap[gKey].count++;
    genderMap[gKey].sum += r.isi_score;

    const occKey = r.occupation || "อื่นๆ";
    if (!occMap[occKey]) occMap[occKey] = { count: 0, sum: 0 };
    occMap[occKey].count++;
    occMap[occKey].sum += r.isi_score;

    const diseases = r.chronic_diseases && r.chronic_diseases.length > 0 ? r.chronic_diseases : ["ไม่มีโรคประจำตัว"];
    diseases.forEach(d => {
      let dKey = d;
      if (d === "อื่นๆ" && r.chronic_diseases_other) {
        dKey = `อื่นๆ (${r.chronic_diseases_other})`;
      }
      if (!diseaseMap[dKey]) diseaseMap[dKey] = { count: 0, sum: 0 };
      diseaseMap[dKey].count++;
      diseaseMap[dKey].sum += r.isi_score;
    });

    const dateStr = r.timestamp ? r.timestamp.split("T")[0] : new Date().toISOString().split("T")[0];
    if (!trendMap[dateStr]) trendMap[dateStr] = { count: 0, sum: 0 };
    trendMap[dateStr].count++;
    trendMap[dateStr].sum += r.isi_score;
  }

  const ageGroupBreakdown = Object.entries(ageScoresMap)
    .map(([name, scores]) => {
      const count = scores.length;
      const avg = count > 0 ? Number((ageSumMap[name] / count).toFixed(1)) : 0;
      const stdev = count > 0 ? Number(stdDev(scores).toFixed(2)) : 0;
      return { name, count, averageIsi: avg, stdDev: stdev };
    })
    .sort((a,b) => standardAges.indexOf(a.name) - standardAges.indexOf(b.name));

  const ageGroupsForAnova = Object.values(ageScoresMap).filter(g => g.length >= 2);
  const anovaP = ageGroupsForAnova.length >= 2 ? anovaPValue(ageGroupsForAnova) : 1.0;

  const genderBreakdown = Object.entries(genderMap).map(([name, val]) => ({
    name, count: val.count, averageIsi: Number((val.sum / val.count).toFixed(1))
  }));

  const occupationBreakdown = Object.entries(occMap)
    .map(([name, val]) => ({ name, count: val.count, averageIsi: Number((val.sum / val.count).toFixed(1)) }))
    .sort((a,b) => b.count - a.count);

  const diseaseBreakdown = Object.entries(diseaseMap)
    .map(([name, val]) => ({ name, count: val.count, averageIsi: Number((val.sum / val.count).toFixed(1)) }))
    .sort((a,b) => b.count - a.count);

  const severityByAge = Object.entries(severityAgeMap).map(([age_group, counts]) => ({
    age_group, none: counts.none, mild: counts.mild, moderate: counts.moderate, severe: counts.severe
  }));

  const trendData = Object.entries(trendMap)
    .map(([date, val]) => ({ date, count: val.count, averageIsi: Number((val.sum / val.count).toFixed(1)) }))
    .sort((a,b) => a.date.localeCompare(b.date));

  return {
    totalCount, averageIsi, stdDev: overallStdDev, anovaPValue: anovaP,
    ageGroupBreakdown, genderBreakdown, occupationBreakdown, diseaseBreakdown,
    severityByAge, trendData
  };
}

// ========== Mock initial data ==========
const INITIAL_FALLBACK_ASSESSMENTS: SleepAssessment[] = [
  {
    id: "f1", deletion_code: "A32",
    timestamp: new Date(Date.now() - 5*24*60*60*1000).toISOString(),
    age_group: "25-34", gender: "ชาย", occupation: "พนักงานบริษัทเอกชน", occupation_other: "",
    chronic_diseases: ["ไม่มีโรคประจำตัว"], chronic_diseases_other: "",
    isi_score: 9, severity: "เล็กน้อย", answers: [2,1,1,2,1,1,1]
  },
  {
    id: "f2", deletion_code: "Y87",
    timestamp: new Date(Date.now() - 4*24*60*60*1000).toISOString(),
    age_group: "35-44", gender: "หญิง", occupation: "พนักงานบริษัทเอกชน", occupation_other: "",
    chronic_diseases: ["ความดันโลหิตสูง", "โรคซึมเศร้า/วิตกกังวล"], chronic_diseases_other: "",
    isi_score: 18, severity: "ปานกลาง", answers: [3,2,3,3,2,3,2]
  },
  {
    id: "f3", deletion_code: "M56",
    timestamp: new Date(Date.now() - 3*24*60*60*1000).toISOString(),
    age_group: "45-54", gender: "หญิง", occupation: "ค้าขาย/ธุรกิจส่วนตัว", occupation_other: "",
    chronic_diseases: ["ไม่มีโรคประจำตัว"], chronic_diseases_other: "",
    isi_score: 6, severity: "ไม่มีนอนไม่หลับ", answers: [1,1,0,1,1,1,1]
  },
  {
    id: "f4", deletion_code: "Q23",
    timestamp: new Date(Date.now() - 2*24*60*60*1000).toISOString(),
    age_group: "55-64", gender: "ชาย", occupation: "ข้าราชการ/พนักงานรัฐวิสาหกิจ", occupation_other: "",
    chronic_diseases: ["เบาหวาน", "ภาวะหยุดหายใจขณะหลับ (OSA)"], chronic_diseases_other: "",
    isi_score: 23, severity: "รุนแรง", answers: [4,4,3,3,3,3,3]
  },
  {
    id: "f5", deletion_code: "K67",
    timestamp: new Date().toISOString(),
    age_group: "25-34", gender: "ไม่ระบุ", occupation: "ฟรีแลนซ์/อาชีพอิสระ", occupation_other: "",
    chronic_diseases: ["โรคซึมเศร้า/วิตกกังวล"], chronic_diseases_other: "",
    isi_score: 15, severity: "ปานกลาง", answers: [2,3,2,2,2,2,2]
  }
];

// ========== Database Engine Interface ==========
interface DatabaseEngine {
  verifyConnection(): Promise<boolean>;
  addAssessment(assessment: Omit<SleepAssessment, "id" | "deletion_code" | "timestamp" | "severity" | "isi_score">): Promise<{ id: string; deletion_code: string; isi_score: number; severity: string }>;
  getStats(): Promise<StatsResult>;
  deleteAssessment(deletionCode: string): Promise<{ success: boolean; countDeleted: number }>;
  deleteAssessmentsByIds(ids: string[]): Promise<number>;
  clearAll(password: string): Promise<{ success: boolean }>;
  getAllRawData(limit: number): Promise<Omit<SleepAssessment, "answers">[]>;
}

// ========== Firestore Engine ==========
class FirestoreEngine implements DatabaseEngine {
  private firestoreDb: Firestore;

  constructor() {
    if (getApps().length === 0) {
      initializeApp({ projectId: firebaseConfig.projectId });
    }
    this.firestoreDb = getFirestore(firebaseConfig.firestoreDatabaseId);
    console.log(`[FirestoreEngine] Connected to db: ${firebaseConfig.firestoreDatabaseId}`);
  }

  async verifyConnection(): Promise<boolean> {
    try {
      await this.firestoreDb.collection("sleep_assessments").limit(1).get();
      return true;
    } catch (e) {
      console.error("[FirestoreEngine] Verification failed:", e);
      return false;
    }
  }

  private calculateIsiAndSeverity(answers: number[]) {
    const sum = answers.reduce((a,b)=>a+b,0);
    let severity = "ไม่มีนอนไม่หลับ";
    if (sum >= 8 && sum <= 14) severity = "เล็กน้อย";
    else if (sum >= 15 && sum <= 21) severity = "ปานกลาง";
    else if (sum >= 22) severity = "รุนแรง";
    return { sum, severity };
  }

  private generateDeletionCode(): string {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const digits = "0123456789";
    const randLetter = letters.charAt(Math.floor(Math.random() * letters.length));
    const randDigit1 = digits.charAt(Math.floor(Math.random() * digits.length));
    const randDigit2 = digits.charAt(Math.floor(Math.random() * digits.length));
    return randLetter + randDigit1 + randDigit2;
  }

  async addAssessment(assessment: Omit<SleepAssessment, "id" | "deletion_code" | "timestamp" | "severity" | "isi_score">) {
    const { sum, severity } = this.calculateIsiAndSeverity(assessment.answers);
    const delCode = this.generateDeletionCode();
    const timestamp = new Date().toISOString();
    const docRef = this.firestoreDb.collection("sleep_assessments").doc();
    const docData: SleepAssessment = {
      id: docRef.id, deletion_code: delCode, timestamp,
      age_group: assessment.age_group, gender: assessment.gender,
      occupation: assessment.occupation, occupation_other: assessment.occupation_other || "",
      chronic_diseases: assessment.chronic_diseases || [], chronic_diseases_other: assessment.chronic_diseases_other || "",
      isi_score: sum, severity, answers: assessment.answers
    };
    await docRef.set(docData);
    return { id: docRef.id, deletion_code: delCode, isi_score: sum, severity };
  }

  async getStats(): Promise<StatsResult> {
    const snapshot = await this.firestoreDb.collection("sleep_assessments").get();
    let records: SleepAssessment[] = [];
    snapshot.forEach(doc => records.push(doc.data() as SleepAssessment));
    if (records.length === 0) {
      for (const mock of INITIAL_FALLBACK_ASSESSMENTS) {
        const docRef = this.firestoreDb.collection("sleep_assessments").doc();
        const data = { ...mock, id: docRef.id };
        await docRef.set(data);
        records.push(data);
      }
    }
    return computeStats(records);
  }

  async deleteAssessment(deletionCode: string) {
    const clean = deletionCode.trim().toUpperCase();
    const snapshot = await this.firestoreDb.collection("sleep_assessments").where("deletion_code", "==", clean).get();
    if (snapshot.empty) return { success: false, countDeleted: 0 };
    const batch = this.firestoreDb.batch();
    snapshot.forEach(doc => batch.delete(doc.ref));
    await batch.commit();
    return { success: true, countDeleted: snapshot.size };
  }

  async deleteAssessmentsByIds(ids: string[]): Promise<number> {
    if (ids.length === 0) return 0;
    let count = 0;
    const batchSize = 100;
    for (let i = 0; i < ids.length; i += batchSize) {
      const chunk = ids.slice(i, i + batchSize);
      const batch = this.firestoreDb.batch();
      for (const id of chunk) {
        const docRef = this.firestoreDb.collection("sleep_assessments").doc(id);
        batch.delete(docRef);
        count++;
      }
      await batch.commit();
    }
    return count;
  }

  async clearAll(password: string) {
    if (password !== ADMIN_PASSWORD) throw new Error("UNAUTHORIZED");
    const snapshot = await this.firestoreDb.collection("sleep_assessments").get();
    if (snapshot.empty) return { success: true };
    const batchSize = 100;
    const docs = snapshot.docs;
    for (let i=0;i<docs.length;i+=batchSize) {
      const batch = this.firestoreDb.batch();
      docs.slice(i,i+batchSize).forEach(d => batch.delete(d.ref));
      await batch.commit();
    }
    return { success: true };
  }

  async getAllRawData(limit: number): Promise<Omit<SleepAssessment, "answers">[]> {
    const snapshot = await this.firestoreDb.collection("sleep_assessments")
      .orderBy("timestamp", "desc")
      .limit(limit)
      .get();
    const records: Omit<SleepAssessment, "answers">[] = [];
    snapshot.forEach(doc => {
      const data = doc.data() as SleepAssessment;
      const { answers, ...rest } = data;
      records.push(rest);
    });
    return records;
  }
}

// ========== Fallback JSON Engine ==========
class FallbackEngine implements DatabaseEngine {
  private records: SleepAssessment[] = [];
  private filePath = path.join(process.cwd(), "src", "fallback_db.json");

  constructor() {
    this.loadData();
    console.log("[FallbackEngine] Initialized.");
  }

  async verifyConnection(): Promise<boolean> {
    return true;
  }

  private loadData() {
    try {
      if (fs.existsSync(this.filePath)) {
        this.records = JSON.parse(fs.readFileSync(this.filePath, "utf-8"));
      } else {
        this.records = [...INITIAL_FALLBACK_ASSESSMENTS];
        this.saveData();
      }
    } catch(e) {
      console.error("Error loading fallback DB:", e);
      this.records = [...INITIAL_FALLBACK_ASSESSMENTS];
    }
  }

  private saveData() {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(this.filePath, JSON.stringify(this.records, null, 2));
    } catch(e) { console.error("Error saving fallback DB:", e); }
  }

  private calculateIsiAndSeverity(answers: number[]) {
    const sum = answers.reduce((a,b)=>a+b,0);
    let severity = "ไม่มีนอนไม่หลับ";
    if (sum >= 8 && sum <= 14) severity = "เล็กน้อย";
    else if (sum >= 15 && sum <= 21) severity = "ปานกลาง";
    else if (sum >= 22) severity = "รุนแรง";
    return { sum, severity };
  }

  private generateDeletionCode(): string {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const digits = "0123456789";
    const randLetter = letters.charAt(Math.floor(Math.random() * letters.length));
    const randDigit1 = digits.charAt(Math.floor(Math.random() * digits.length));
    const randDigit2 = digits.charAt(Math.floor(Math.random() * digits.length));
    return randLetter + randDigit1 + randDigit2;
  }

  async addAssessment(assessment: Omit<SleepAssessment, "id" | "deletion_code" | "timestamp" | "severity" | "isi_score">) {
    const { sum, severity } = this.calculateIsiAndSeverity(assessment.answers);
    const delCode = this.generateDeletionCode();
    const timestamp = new Date().toISOString();
    const newRec: SleepAssessment = {
      id: "rec_" + Math.random().toString(36).substring(2,9),
      deletion_code: delCode, timestamp,
      age_group: assessment.age_group, gender: assessment.gender,
      occupation: assessment.occupation, occupation_other: assessment.occupation_other || "",
      chronic_diseases: assessment.chronic_diseases || [], chronic_diseases_other: assessment.chronic_diseases_other || "",
      isi_score: sum, severity, answers: assessment.answers
    };
    this.records.push(newRec);
    this.saveData();
    return { id: newRec.id, deletion_code: delCode, isi_score: sum, severity };
  }

  async getStats(): Promise<StatsResult> {
    return computeStats(this.records);
  }

  async deleteAssessment(deletionCode: string) {
    const clean = deletionCode.trim().toUpperCase();
    const before = this.records.length;
    this.records = this.records.filter(r => r.deletion_code !== clean);
    const deleted = before - this.records.length;
    if (deleted > 0) this.saveData();
    return { success: deleted > 0, countDeleted: deleted };
  }

  async deleteAssessmentsByIds(ids: string[]): Promise<number> {
    const before = this.records.length;
    this.records = this.records.filter(r => !ids.includes(r.id));
    const deleted = before - this.records.length;
    if (deleted > 0) this.saveData();
    return deleted;
  }

  async clearAll(password: string) {
    if (password !== ADMIN_PASSWORD) throw new Error("UNAUTHORIZED");
    this.records = [];
    this.saveData();
    return { success: true };
  }

  async getAllRawData(limit: number): Promise<Omit<SleepAssessment, "answers">[]> {
    const sorted = [...this.records].sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    const limited = sorted.slice(0, limit);
    return limited.map(({ answers, ...rest }) => rest);
  }
}

// ========== Select database engine ==========
let dbEngine: DatabaseEngine;
try {
  dbEngine = new FirestoreEngine();
} catch(error) {
  console.warn("Firestore unavailable, using fallback JSON engine.", error);
  dbEngine = new FallbackEngine();
}

// ========== Express Server ==========
async function startServer() {
  const app = express();
  app.use(express.json());

  // Verify and ensure database engine is fully active on start
  if (dbEngine instanceof FirestoreEngine) {
    try {
      console.log("[Server] Verifying Firestore connection...");
      const isConnected = await dbEngine.verifyConnection();
      if (!isConnected) {
        console.warn("[Server] Firestore connection verification failed. Swapping to Fallback JSON engine.");
        dbEngine = new FallbackEngine();
      } else {
        console.log("[Server] Firestore connection verified successfully!");
      }
    } catch (e) {
      console.error("[Server] Exception verifying firestore connection, using Fallback JSON engine.", e);
      dbEngine = new FallbackEngine();
    }
  }

  // API Routes
  app.post("/api/assessment", async (req, res) => {
    try {
      const { age_group, gender, occupation, occupation_other, chronic_diseases, chronic_diseases_other, answers } = req.body;
      if (!age_group || !gender || !occupation || !answers || answers.length !== 7) {
        return res.status(400).json({ error: "ข้อมูลไม่ครบถ้วน" });
      }
      const result = await dbEngine.addAssessment({
        age_group, gender, occupation, occupation_other: occupation_other || "",
        chronic_diseases: chronic_diseases || [], chronic_diseases_other: chronic_diseases_other || "",
        answers: answers.map(Number)
      });
      res.status(201).json(result);
    } catch(e: any) {
      console.error(e);
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await dbEngine.getStats();
      res.json(stats);
    } catch(e: any) {
      console.error(e);
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/assessment", async (req, res) => {
    try {
      const { deletion_code } = req.body;
      if (!deletion_code) return res.status(400).json({ error: "กรุณาระบุรหัสลบ" });
      const result = await dbEngine.deleteAssessment(deletion_code);
      if (result.success) {
        res.json({ success: true, message: `ลบข้อมูล ${result.countDeleted} รายการสำเร็จ` });
      } else {
        res.status(404).json({ error: "ไม่พบรหัสลบข้อมูล" });
      }
    } catch(e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/admin/clear", async (req, res) => {
    try {
      const { password, confirmation } = req.body;
      if (!password || !confirmation) return res.status(400).json({ error: "กรุณากรอกรหัสผ่านและยืนยัน" });
      if (password !== ADMIN_PASSWORD) return res.status(401).json({ error: "รหัสผ่านไม่ถูกต้อง" });
      if (confirmation !== "DELETE ALL") return res.status(400).json({ error: "ต้องพิมพ์ DELETE ALL" });
      await dbEngine.clearAll(password);
      res.json({ success: true, message: "ล้างฐานข้อมูลทั้งหมดเรียบร้อย" });
    } catch(e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/raw-data/delete", async (req, res) => {
    try {
      const { ids, passcode } = req.body;
      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ error: "กรุณาเลือกรายการที่ต้องการลบ" });
      }
      if (passcode !== "0000") {
        return res.status(401).json({ error: "รหัสผ่านลบข้อมูลไม่ถูกต้อง" });
      }
      const countDeleted = await dbEngine.deleteAssessmentsByIds(ids);
      res.json({ success: true, message: `ลบข้อมูล ${countDeleted} รายการสำเร็จ` });
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/raw-data", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 1000;
      const rawData = await dbEngine.getAllRawData(limit);
      res.json(rawData);
    } catch(e: any) {
      console.error("Raw data error:", e);
      res.status(500).json({ error: e.message });
    }
  });

  // Vite middleware (dev) or static files (prod)
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => res.sendFile(path.join(distPath, "index.html")));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Sleep Assessment engine running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
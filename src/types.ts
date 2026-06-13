export interface SleepAssessmentData {
  age_group: string;
  gender: string;
  occupation: string;
  occupation_other?: string;
  chronic_diseases: string[];
  chronic_diseases_other?: string;
  answers: number[];
}

export interface AssessmentResult {
  id: string;
  deletion_code: string;
  isi_score: number;
  severity: string;
}

export interface StatsBreakdown {
  name: string;
  count: number;
  averageIsi: number;
  stdDev?: number;
}

export interface StatsResult {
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

export const AGE_GROUPS = [
  "<24",
  "25-34",
  "35-44",
  "45-54",
  "55-64",
  "65-74",
  ">74"
];

export const GENDERS = [
  "ชาย",
  "หญิง",
  "ไม่ระบุ",
  "อื่นๆ"
];

export const OCCUPATIONS = [
  "นักเรียน/นักศึกษา",
  "ข้าราชการ/พนักงานรัฐวิสาหกิจ",
  "พนักงานบริษัทเอกชน",
  "รับจ้างทั่วไป/แรงงาน",
  "ค้าขาย/ธุรกิจส่วนตัว",
  "เกษตรกร/ประมง",
  "แม่บ้าน/พ่อบ้าน",
  "เกษียณอายุ",
  "ว่างงาน",
  "ฟรีแลนซ์/อาชีพอิสระ",
  "อื่นๆ"
];

export const CHRONIC_DISEASES = [
  "ไม่มีโรคประจำตัว",
  "ความดันโลหิตสูง",
  "เบาหวาน",
  "โรคหัวใจ",
  "โรคหอบหืด/ปอด",
  "โรคไทรอยด์",
  "โรคข้อ/กระดูก/ปวดเรื้อรัง",
  "โรคซึมเศร้า/วิตกกังวล",
  "นอนไม่หลับเรื้อรัง (เคยวินิจฉัย)",
  "ภาวะหยุดหายใจขณะหลับ (OSA)",
  "อื่นๆ"
];

export interface ISIQuestion {
  id: number;
  text: string;
  options: { value: number; label: string }[];
}

export const ISI_QUESTIONS: ISIQuestion[] = [
  {
    id: 0,
    text: "ความยากลำบากในการเริ่มนอนหลับ (ใช้เวลาเข้านานกว่าปกติ)",
    options: [
      { value: 0, label: "ไม่มีเลย" },
      { value: 1, label: "เล็กน้อย" },
      { value: 2, label: "ปานกลาง" },
      { value: 3, label: "รุนแรง" },
      { value: 4, label: "รุนแรงมากที่สุด" }
    ]
  },
  {
    id: 1,
    text: "ความยากลำบากในการหลับให้ต่อเนื่อง (เช่น ตื่นกลางดึกบ่อยครั้ง หรือตื่นแล้วหลับต่อยาก)",
    options: [
      { value: 0, label: "ไม่มีเลย" },
      { value: 1, label: "เล็กน้อย" },
      { value: 2, label: "ปานกลาง" },
      { value: 3, label: "รุนแรง" },
      { value: 4, label: "รุนแรงมากที่สุด" }
    ]
  },
  {
    id: 2,
    text: "ปัญหาการตื่นนอนเช้ากว่าปกติมากเกินไป (และตื่นแล้วกลับไปนอนต่อไม่ได้อีก)",
    options: [
      { value: 0, label: "ไม่มีเลย" },
      { value: 1, label: "เล็กน้อย" },
      { value: 2, label: "ปานกลาง" },
      { value: 3, label: "รุนแรง" },
      { value: 4, label: "รุนแรงมากที่สุด" }
    ]
  },
  {
    id: 3,
    text: "ความพึงพอใจต่อลักษณะ/คุณภาพการนอนของท่านในปัจจุบัน",
    options: [
      { value: 0, label: "พึงพอใจมาก" },
      { value: 1, label: "พึงพอใจ" },
      { value: 2, label: "ปานกลาง" },
      { value: 3, label: "ไม่พึงพอใจ" },
      { value: 4, label: "ไม่พึงพอใจอย่างยิ่ง" }
    ]
  },
  {
    id: 4,
    text: "ปัญหาการนอนส่งผลรบกวนต่อระบบกิจกรรมวันปกติในปัจจุบัน (เช่น ความเหนื่อยล้า สมาธิ ความจำ อารมณ์ และการทำงาน)",
    options: [
      { value: 0, label: "ไม่รบกวนเลย" },
      { value: 1, label: "รบกวนเล็กน้อย" },
      { value: 2, label: "รบกวนปานกลาง" },
      { value: 3, label: "รบกวนอย่างมาก" },
      { value: 4, label: "รบกวนรุนแรงมาก" }
    ]
  },
  {
    id: 5,
    text: "ท่านคิดว่าความเครียดหรือความเดือดร้อนที่แสดงออกเนื่องจากปัญหาการนอนของท่าน สังเกตเห็นได้ชัดเจนโดยผู้อื่น",
    options: [
      { value: 0, label: "ไม่สังเกตเห็นเลย" },
      { value: 1, label: "สังเกตเห็นเล็กน้อย" },
      { value: 2, label: "สังเกตเห็นปานกลาง" },
      { value: 3, label: "สังเกตเห็นได้ชัดเจน" },
      { value: 4, label: "สังเกตเห็นชัดเจนมากที่สุด" }
    ]
  },
  {
    id: 6,
    text: "ความกังวลหรือความทุกข์ใจเกี่ยวกับปัญหาการนอนของท่านในปัจจุบัน",
    options: [
      { value: 0, label: "ไม่กังวลเลย" },
      { value: 1, label: "กังวลเล็กน้อย" },
      { value: 2, label: "กังวลปานกลาง" },
      { value: 3, label: "กังวลอย่างมาก" },
      { value: 4, label: "กังวลมากที่สุด" }
    ]
  }
];
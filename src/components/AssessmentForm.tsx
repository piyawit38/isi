import React, { useState } from "react";
import { 
  AGE_GROUPS, 
  GENDERS, 
  OCCUPATIONS, 
  CHRONIC_DISEASES, 
  ISI_QUESTIONS, 
  SleepAssessmentData 
} from "../types";
import { HelpCircle, Sparkles, ClipboardCheck } from "lucide-react";

interface AssessmentFormProps {
  onSubmit: (data: SleepAssessmentData) => Promise<void>;
  isSubmitting: boolean;
}

export default function AssessmentForm({ onSubmit, isSubmitting }: AssessmentFormProps) {
  // Demographic State
  const [ageGroup, setAgeGroup] = useState<string>("");
  const [gender, setGender] = useState<string>("");
  const [genderOther, setGenderOther] = useState<string>("");
  
  const [selectedOccupations, setSelectedOccupations] = useState<string>("");
  const [occupationOther, setOccupationOther] = useState<string>("");

  const [selectedDiseases, setSelectedDiseases] = useState<string[]>([]);
  const [chronicDiseasesOther, setChronicDiseasesOther] = useState<string>("");

  // Quiz State
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [consent, setConsent] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string>("");

  const handleDiseaseToggle = (disease: string) => {
    if (disease === "ไม่มีโรคประจำตัว") {
      setSelectedDiseases(["ไม่มีโรคประจำตัว"]);
      setChronicDiseasesOther("");
      return;
    }

    let updated = [...selectedDiseases].filter(d => d !== "ไม่มีโรคประจำตัว");
    if (updated.includes(disease)) {
      updated = updated.filter(d => d !== disease);
    } else {
      updated.push(disease);
    }

    if (updated.length === 0) {
      updated = ["ไม่มีโรคประจำตัว"];
    }
    setSelectedDiseases(updated);
  };

  const currentSelectionHasOtherDisease = selectedDiseases.includes("อื่นๆ");

  const handleAnswerSelect = (questionId: number, value: number) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");

    // Validate demography
    if (!ageGroup) {
      setValidationError("กรุณาเลือกช่วงอายุของท่าน");
      return;
    }
    if (!gender) {
      setValidationError("กรุณาเลือกเพศของท่าน");
      return;
    }
    if (gender === "อื่นๆ" && !genderOther.trim()) {
      setValidationError("กรุณากรอกระบุเพศวิถีของท่าน");
      return;
    }
    if (!selectedOccupations) {
      setValidationError("กรุณาเลือกอาชีพหลักของท่าน");
      return;
    }
    if (selectedOccupations === "อื่นๆ" && !occupationOther.trim()) {
      setValidationError("กรุณากรอกระบุอาชีพของท่าน");
      return;
    }
    if (selectedDiseases.length === 0) {
      setValidationError("กรุณาเลือกข้อมูลโรคประจำตัวของท่าน (หากไม่มี ให้ขีด 'ไม่มีโรคประจำตัว')");
      return;
    }
    if (currentSelectionHasOtherDisease && !chronicDiseasesOther.trim()) {
      setValidationError("กรุณาระบุรายละเอียดโรคประจำตัวในช่องอื่นๆ");
      return;
    }

    // Validate ISI
    const answeredCount = Object.keys(answers).length;
    if (answeredCount < 7) {
      setValidationError(`กรุณาตอบคำถามพิจารณาการนอนหลับให้ครบ 7 ข้อ (ตอบแล้ว ${answeredCount}/7 ข้อ)`);
      return;
    }

    // Consent
    if (!consent) {
      setValidationError("กรุณากดยินยอมให้นำสถิติเข้าระบบเพื่อประโยชน์ในการวิเคราะห์แบบไม่เปิดเผยตัวตน");
      return;
    }

    const compiledAnswers = Array.from({ length: 7 }, (_, i) => answers[i] ?? 0);

    const submissionData: SleepAssessmentData = {
      age_group: ageGroup,
      gender: gender === "อื่นๆ" ? genderOther.trim() : gender,
      occupation: selectedOccupations,
      occupation_other: selectedOccupations === "อื่นๆ" ? occupationOther.trim() : "",
      chronic_diseases: selectedDiseases,
      chronic_diseases_other: currentSelectionHasOtherDisease ? chronicDiseasesOther.trim() : "",
      answers: compiledAnswers
    };

    try {
      await onSubmit(submissionData);
    } catch (err: any) {
      setValidationError(err.message || "เกิดข้อผิดพลาดในการนำส่งข้อมูลการนอน");
    }
  };

  const getOptionColorClass = (val: number, isSelected: boolean) => {
    if (!isSelected) {
      return "border-slate-200 hover:bg-indigo-50/20 text-slate-600 hover:border-indigo-300 bg-white hover:-translate-y-[1px]";
    }
    if (val === 0) return "border-emerald-500 bg-emerald-500 text-white font-semibold shadow-md shadow-emerald-100";
    if (val === 1) return "border-teal-500 bg-teal-500 text-white font-semibold shadow-md shadow-teal-100";
    if (val === 2) return "border-amber-500 bg-amber-500 text-white font-semibold shadow-md shadow-amber-100";
    if (val === 3) return "border-orange-500 bg-orange-500 text-white font-semibold shadow-md shadow-orange-100";
    return "border-rose-500 bg-rose-500 text-white font-semibold shadow-md shadow-rose-100";
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-8 pb-12 animate-fade-in text-slate-850">
      {/* Introduction Card */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0c1024] via-[#10142f] to-[#1e1b4b] text-white rounded-3xl p-6 md:p-8 border border-white/[0.04] shadow-2xl shadow-indigo-950/15">
        <div className="absolute top-[-40px] right-[-40px] w-48 h-48 rounded-full bg-indigo-500/10 blur-2xl pointer-events-none" />
        <div className="absolute bottom-[-20px] left-[-20px] w-36 h-36 rounded-full bg-emerald-400/5 blur-xl pointer-events-none" />
        
        <div className="flex items-center space-x-3 mb-4">
          <div className="bg-white/[0.06] p-2.5 rounded-2xl border border-white/[0.08] backdrop-blur-md shadow-inner">
            <Sparkles className="h-6 w-6 text-indigo-300" />
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-black font-display tracking-tight text-white">
              แบบประเมินประเด็นการนอนไม่หลับ
            </h2>
            <p className="text-[10px] text-indigo-300/80 font-bold uppercase tracking-wider mt-0.5 font-mono">
              Insomnia Severity Index (ISI) • มาตรฐานสากล
            </p>
          </div>
        </div>
        <p className="text-slate-350 text-xs md:text-sm leading-relaxed mb-6 max-w-3xl">
          แบบประเมินมาตรฐานระดับสากลเพื่อเป็นเครื่องมือช่วยสำรวจ ตรวจวิเคราะห์ และคัดกรองสัญญาณปัญหานอนไม่หลับเบื้องต้น 
          ใช้ประกอบงานวิจัยทางสถิติสาธารณสุขและสุขลักษณะการนอน (Sleep Hygiene) ด้วยข้อคำถามเชิงลึกและกระชับเพียง 7 ข้อ 
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs text-indigo-200 bg-white/[0.03] p-4 md:p-5 rounded-2xl border border-white/[0.05]">
          <div className="flex items-center space-x-2.5">
            <span className="text-indigo-400 font-bold shrink-0 text-md">✔</span>
            <span>ประหยัดเวลา: ได้เวลาคัดกรองแม่นยำภายใน 3 นาที</span>
          </div>
          <div className="flex items-center space-x-2.5">
            <span className="text-indigo-400 font-bold shrink-0 text-md">✔</span>
            <span>ส่วนบุคคลสูงสุด: มั่นใจ ปลอดภัย ไม่ระบุตัวตน 100%</span>
          </div>
          <div className="flex items-center space-x-2.5">
            <span className="text-indigo-400 font-bold shrink-0 text-md">✔</span>
            <span>เสรีสิทธิ์คนทำ: สามารถขอลบข้อมูลตนอย่างสมบูรณ์แบบได้ตลอดศก</span>
          </div>
          <div className="flex items-center space-x-2.5">
            <span className="text-indigo-400 font-bold shrink-0 text-md">✔</span>
            <span>เกณฑ์ประเมินกลุ่มประชากร: นำส่งสมาธิเปรียบเทียบสถิติแบบกลุ่มได้สมบูรณ์</span>
          </div>
        </div>
      </div>

      {/* Part 1: Demographic data */}
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-100 shadow-md shadow-slate-100/40 space-y-6">
        <div className="flex items-center space-x-2.5 pb-3 border-b border-slate-100">
          <ClipboardCheck className="h-5 w-5 text-indigo-600" />
          <h3 className="text-md md:text-lg font-black text-slate-900 font-display">ส่วนที่ 1: ข้อมูลทั่วไปสถิติตัวอย่างประชากร</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Age selection */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
              ช่วงอายุ <span className="text-rose-500">*</span>
            </label>
            <select
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3.5 text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 focus:outline-hidden bg-slate-50/50 hover:bg-slate-50 transition duration-150 cursor-pointer"
            >
              <option value="">-- เลือกช่วงอายุของท่าน --</option>
              {AGE_GROUPS.map((group) => (
                <option key={group} value={group}>
                  {group === "<24" ? "น้อยกว่า 24 ปี" : group === ">74" ? "มากกว่า 74 ปี" : `${group} ปี`}
                </option>
              ))}
            </select>
          </div>

          {/* Gender selection */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
              เพศสภาพ <span className="text-rose-500">*</span>
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3.5 text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 focus:outline-hidden bg-slate-50/50 hover:bg-slate-50 transition duration-150 cursor-pointer"
            >
              <option value="">-- เลือกเพศสภาพ --</option>
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            {gender === "อื่นๆ" && (
              <input
                type="text"
                value={genderOther}
                onChange={(e) => setGenderOther(e.target.value)}
                placeholder="โปรดระบุเพศสภาพของท่าน"
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 focus:outline-hidden transition duration-150"
              />
            )}
          </div>
        </div>

        {/* Occupation selector */}
        <div className="space-y-3">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
            อาชีพหลักปัจจุบัน <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {OCCUPATIONS.map((occ) => (
              <button
                key={occ}
                type="button"
                onClick={() => setSelectedOccupations(occ)}
                className={`text-left px-4 py-3 rounded-2xl border text-xs md:text-sm transition-all duration-150 flex items-center justify-between cursor-pointer ${
                  selectedOccupations === occ
                    ? "border-indigo-650 bg-indigo-50/40 text-indigo-900 font-bold ring-1 ring-indigo-600"
                    : "border-slate-200 hover:border-slate-300 hover:bg-indigo-50/10 text-slate-600 bg-white"
                }`}
              >
                <span>{occ}</span>
                <span className={`h-2.5 w-2.5 rounded-full transition-all ${
                  selectedOccupations === occ ? "bg-indigo-650 scale-100" : "bg-transparent scale-50"
                }`}></span>
              </button>
            ))}
          </div>
          {selectedOccupations === "อื่นๆ" && (
            <input
              type="text"
              value={occupationOther}
              onChange={(e) => setOccupationOther(e.target.value)}
              placeholder="ระบุอาชีพหลักของคุณ..."
              className="w-full max-w-md rounded-2xl border border-slate-205 px-4 py-3 text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 focus:outline-hidden transition duration-150"
            />
          )}
        </div>

        {/* Chronic diseases selection */}
        <div className="space-y-3">
          <div className="flex items-center space-x-1.5 pb-1">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
              โรคความสัมพันธ์เกี่ยวเนื่องกับการนอน <span className="text-rose-500">*</span> 
            </label>
            <span className="text-[10px] text-slate-400 font-bold">(เลือกตอบได้มากกว่า 1 ข้อ)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {CHRONIC_DISEASES.map((disease) => {
              const isSelected = selectedDiseases.includes(disease);
              return (
                <button
                  key={disease}
                  type="button"
                  onClick={() => handleDiseaseToggle(disease)}
                  className={`text-left px-4 py-3 rounded-2xl border text-xs md:text-sm transition-all duration-150 flex items-center justify-between cursor-pointer ${
                    isSelected
                      ? "border-indigo-650 bg-indigo-50/45 text-indigo-900 font-bold ring-1 ring-indigo-600"
                      : "border-slate-200 hover:border-slate-350 text-slate-600 bg-white"
                  }`}
                >
                  <span className="truncate pr-2">{disease}</span>
                  <div className={`h-4.5 w-4.5 shrink-0 rounded-lg flex items-center justify-center border transition-all ${
                    isSelected ? "border-indigo-600 bg-indigo-650 text-white" : "border-slate-300 bg-white"
                  }`}>
                    {isSelected && <span className="text-[9px] font-black">✓</span>}
                  </div>
                </button>
              );
            })}
          </div>
          {currentSelectionHasOtherDisease && (
            <input
              type="text"
              value={chronicDiseasesOther}
              onChange={(e) => setChronicDiseasesOther(e.target.value)}
              placeholder="ระบุชื่อเรียกหรืออธิบายอาการโรคเด่นอื่นๆ..."
              className="w-full max-w-md rounded-2xl border border-slate-205 px-4 py-3 text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 focus:outline-hidden transition duration-150"
            />
          )}
        </div>
      </div>

      {/* Part 2: ISI Questions */}
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-100 shadow-md shadow-slate-100/40 space-y-8">
        <div className="flex items-center space-x-2.5 pb-3 border-b border-slate-100">
          <HelpCircle className="h-5 w-5 text-indigo-600" />
          <h3 className="text-md md:text-lg font-black text-slate-900 font-display">ส่วนที่ 2: ดัชนีความรุนแรงของนอนไม่หลับ (7 ข้อสำคัญ)</h3>
        </div>

        <p className="text-slate-500 text-xs md:text-sm leading-relaxed max-w-2xl bg-indigo-50/40 p-4 rounded-2xl border border-indigo-100/40 font-medium">
          💡 คำเตือนเพื่อความแม่นยำสูงสุด: โปรดพิจารณาประเมินตามพฤติกรรมและการรับรู้ของท่านในช่วง 
          <span className="font-bold text-indigo-800 underline decoration-indigo-200 decoration-2 mx-1">2 สัปดาห์ล่าสุด</span> ที่ผ่านมานี้เท่านั้น
        </p>

        <div className="space-y-10 divide-y divide-slate-100">
          {ISI_QUESTIONS.map((q, qIndex) => (
            <div key={q.id} className={`pt-8 ${qIndex === 0 ? "pt-0" : ""}`}>
              <div className="flex items-start mb-5">
                <span className="flex items-center justify-center bg-indigo-100/80 text-indigo-850 font-extrabold font-mono text-xs md:text-sm h-7 w-7 rounded-2xl mr-3.5 shrink-0 mt-0.5">
                  {qIndex + 1}
                </span>
                <p className="text-slate-800 font-semibold text-sm md:text-base leading-relaxed pt-0.5">
                  {q.text}
                </p>
              </div>

              {/* Enhanced Answers selector grid */}
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                {q.options.map((opt) => {
                  const isSelected = answers[q.id] === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleAnswerSelect(q.id, opt.value)}
                      className={`py-3.5 px-3 rounded-2xl border text-xs text-center transition-all duration-300 flex flex-col justify-center items-center gap-2 cursor-pointer ${getOptionColorClass(opt.value, isSelected)}`}
                    >
                      <span className={`text-lg font-black font-mono transition-colors ${isSelected ? "text-white" : "text-indigo-650"}`}>
                        {opt.value}
                      </span>
                      <span className="leading-tight font-medium opacity-90">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Consent Part & Submit button */}
      <div className="bg-slate-50 rounded-3xl p-6 md:p-8 border border-slate-200/60 space-y-6">
        <label className="flex items-start space-x-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1 h-5 w-5 shrink-0 text-indigo-650 border-slate-300 rounded-lg focus:ring-indigo-500 cursor-pointer"
          />
          <div className="text-xs md:text-sm leading-relaxed text-slate-700">
            <span className="font-extrabold text-slate-900 font-display block mb-1">การยินยอมวิเคราะห์สถิติปกปิดตัวตน (Anonymous Consent):</span>
            ข้าพเจ้ายินยอมให้ระบบนำส่งความวิเคราะห์สถิติดิจิทัลชุดนี้ เพื่อประกอบสถิติมิติมวลชนสะสม 
            <strong> ปราศจากการระบุข้อมูลอัตลักษณ์ เช่น ชื่อ ที่อยู่ หรือประวัติส่วนบุคคลใดๆ ทั้งสิ้น</strong> 
            และเข้าใจดีว่าตนสามารถคัดข้อมูล 'Anonymous Delete Key' ที่ได้รับหลังทำประเมินมาเพิกถอนและลบข้อมูลจากคลังอย่างถาวรได้ด้วยตนเอง
            <span className="text-rose-500 ml-1 font-bold">*</span>
          </div>
        </label>

        {validationError && (
          <div className="p-4 bg-rose-50 border border-rose-100 text-rose-800 rounded-2xl text-xs md:text-sm font-semibold flex items-center space-x-2">
            <span>⚠️</span>
            <span>{validationError}</span>
          </div>
        )}

        <div className="flex justify-center md:justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full md:w-auto px-8 py-4 text-white rounded-2xl shadow-xl shadow-indigo-150 font-bold tracking-wide transition-all duration-200 hover:scale-[1.01] active:translate-y-[1px] cursor-pointer text-xs md:text-sm ${
              isSubmitting
                ? "bg-slate-400 cursor-not-allowed"
                : "bg-indigo-650 hover:bg-indigo-700 active:bg-indigo-850"
            }`}
          >
            {isSubmitting ? (
              <span className="flex items-center space-x-2.5 justify-center">
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>กำลังนำส่งข้อมูลร่วมวิจัยอย่างปลอดภัย...</span>
              </span>
            ) : (
              "ประมวลผลลัพธ์และส่งข้อมูลปลอดภัย"
            )}
          </button>
        </div>
      </div>
    </form>
  );
}

import React, { useRef, useEffect } from "react";
import { AssessmentResult, SleepAssessmentData, StatsResult } from "../types";
import { Download, Copy, Check, Info, Share2, HelpCircle, Heart, User, Clock } from "lucide-react";

interface ResultPanelProps {
  result: AssessmentResult;
  inputData: SleepAssessmentData;
  globalStats: StatsResult | null;
  onRetake: () => void;
}

export default function ResultPanel({ result, inputData, globalStats, onRetake }: ResultPanelProps) {
  const [copied, setCopied] = React.useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const scoreColorClass = (score: number) => {
    if (score <= 7) return "text-emerald-650 bg-emerald-50/50 border-emerald-200 shadow-emerald-50";
    if (score <= 14) return "text-amber-650 bg-amber-50/50 border-amber-200 shadow-amber-50";
    if (score <= 21) return "text-orange-655 bg-orange-50/50 border-orange-200 shadow-orange-50";
    return "text-rose-650 bg-rose-50/50 border-rose-220 shadow-rose-50";
  };

  const getSeverityRingColor = (score: number) => {
    if (score <= 7) return "border-emerald-500 from-emerald-50 to-emerald-100/30 text-emerald-700 shadow-sm";
    if (score <= 14) return "border-amber-500 from-amber-50 to-amber-100/30 text-amber-700 shadow-sm";
    if (score <= 21) return "border-orange-500 from-orange-50 to-orange-100/30 text-orange-700 shadow-sm";
    return "border-rose-500 from-rose-50 to-rose-100/30 text-rose-700 shadow-sm";
  };

  const getSeverityLevelText = (score: number) => {
    if (score <= 7) return "ไม่มีอาการนอนไม่หลับทางคลินิก (No clinically significant insomnia)";
    if (score <= 14) return "นอนไม่หลับระดับเล็กน้อย (Subthreshold insomnia)";
    if (score <= 21) return "นอนไม่หลับในระดับปานกลาง (Clinical insomnia - moderate)";
    return "นอนไม่หลับในระดับรุนแรง (Clinical insomnia - severe)";
  };

  const scoreDescription = (score: number) => {
    if (score <= 7) return "ยอดเยี่ยมมาก! การนอนหลับของท่านอยู่ในเกณฑ์ดีเยี่ยม ไม่พบบัญหานอนไม่หลับที่มีนัยสำคัญทางคลินิก ควรดูแลรูปแบบพฤติกรรมการนอนและรักษาศีลสุขลักษณะการนอน (Sleep hygiene) ที่ดีนี้ไว้ต่อไป";
    if (score <= 14) return "ท่านอยู่ในกลุ่มผู้มีอาการนอนไม่หลับในลักษณะคาบเกี่ยว หรือเริ่มต้นระดับต่ำ อาจมีปัญหาตึงกระสับกระส่ายก่อนนอนเป็นบางคืน แนะนำให้ผ่อนคลายความเครียด ลดการดื่มคาเฟอีนหรือเล่นโทรศัพท์ใกล้เวลาเข้านอน เพื่อป้องกันการยกระดับความรุนแรง";
    if (score <= 21) return "ท่านกำลังเผชิญกับการนอนไม่หลับในระดับคลินิกปานกลาง อาจส่งผลเสียต่อการทำงาน สมาธิ ความจำ และความอุ่นใจในการทำงานตอนกลางวัน ควรหาเวลาปรึกษาแพทย์ ทานอาหารที่ช่วยเรื่องนอน ปฏิบัติตารางการเข้านอนที่สม่ำเสมอ หรือทำจิตบำบัดรักษาพฤติกรรมคิด (CBT-I)";
    return "ท่านมีอาการนอนไม่หลับในระดับรุนแรง มีผลกระทบรบกวนต่อความสุข ความปลอดภัย และคุณภาพชีวิตของท่านอย่างเด่นชัด แนะนำให้เข้ารับคัดกรองกับแพทย์ผู้ชำนาญสาขาเวชศาสตร์การนอนหลับทันที เพื่อสืบค้นพยาธิสภาพหรืองดรักษายาที่ถูกวิธี ปรับความอุ่นใจโดยด่วนที่สุด";
  };

  const recommendations = (score: number) => {
    if (score <= 7) {
      return [
        "เข้านอนและตื่นนอนให้ตรงเวลาทุกวัน ช่วยจัดระเบียบนาฬิกาชีวิต",
        "จัดห้องนอนให้มืด เงียบสนิท และเย็นสบายอุณหภูมิที่เหมาะสม",
        "งดเล่นสื่อสังคมออนไลน์ โทรศัพท์ หรือทำงานบนที่นอนเด็ดขาด"
      ];
    } else if (score <= 14) {
      return [
        "หลีกเลี่ยงการดื่มกาแฟ ชา หรือคาเฟอีนอย่างน้อย 6 ชั่วโมงก่อนเวลาเข้านอน",
        "ปรับความคิดด้วยการเขียนเรื่องกังวล (Worry box) ลงกระดาษก่อนเข้ามุ้งนอน",
        "ฝึกหายใจเข้า-ออกลึกๆ ช้าๆ ประเมิน 5-10 นาทีก่อนนอนเพื่อคลายเครียด"
      ];
    } else if (score <= 21) {
      return [
        "ใช้วิธีควบคุมสิ่งเร้า: หากยังนอนไม่หลับใน 20 นาที ให้ลุกขึ้นไปทำกิจกรรมที่ผ่อนคลายเบาๆ นอกเตียง เมื่อเริ่มง่วงหนักจึงค่อยกลับมานอน",
        "งดการงีบหลับในตอนกลางวัน เพื่อสะสมแรงดันการนอน (Sleep drive) ในเวลากลางคืน",
        "ออกกำลังกายอย่างสม่ำเสมอในตอนเช้าหรือบ่าย เลี่ยงการเหนื่อยจัดก่อนเข้านอน 3 ชั่วโมง"
      ];
    } else {
      return [
        "ติดต่อประเมินอาการกับแพทย์ผู้เชี่ยวชาญ คลินิกผู้มีปัญหานอนไม่หลับ (Sleep Clinic)",
        "ศึกษาและประเมิน CBT-I (Cognitive Behavioral Therapy for Insomnia) ภายใต้การควบคุมของนักจิตวิทยา",
        "หลีกเลี่ยงการไปซื้อยานอนหลับมาทานด้วยตนเองโดยเด็ดขาด เนื่องจากอาจส่งผลต่อการเสพติดยากรอบระยะยาว"
      ];
    }
  };

  // Compare with averages
  const getComparisons = () => {
    if (!globalStats) return null;

    const matchedAge = globalStats.ageGroupBreakdown.find(a => a.name === inputData.age_group);
    
    // Find matched disease
    let matchedDiseaseScore: number | null = null;
    const reportedDiseases = inputData.chronic_diseases.filter(d => d !== "ไม่มีโรคประจำตัว");
    if (reportedDiseases.length > 0) {
      // average of the first disease found with stats
      const dName = reportedDiseases[0];
      const found = globalStats.diseaseBreakdown.find(d => d.name.startsWith(dName));
      if (found) matchedDiseaseScore = found.averageIsi;
    } else {
      const found = globalStats.diseaseBreakdown.find(d => d.name === "ไม่มีโรคประจำตัว");
      if (found) matchedDiseaseScore = found.averageIsi;
    }

    return {
      generalAvg: globalStats.averageIsi,
      ageAvg: matchedAge ? matchedAge.averageIsi : null,
      diseaseAvg: matchedDiseaseScore,
    };
  };

  const comparisons = getComparisons();

  const handleCopyCode = () => {
    navigator.clipboard.writeText(result.deletion_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Canvas drawing for Report Download
  const generateCanvasImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Dimensions for highly sharp layout (2x for retina)
    const scale = 2;
    canvas.width = 600 * scale;
    canvas.height = 700 * scale;
    ctx.scale(scale, scale);

    // Background Gradient Slate/Emerald/Indigo
    const gradient = ctx.createLinearGradient(0, 0, 600, 700);
    gradient.addColorStop(0, "#0f172a"); // slate-900
    gradient.addColorStop(1, "#1e1b4b"); // indigo-950
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 600, 700);

    // Frame borders
    ctx.strokeStyle = "rgba(99, 102, 241, 0.2)"; // indigo-500 @ 20%
    ctx.lineWidth = 1;
    ctx.strokeRect(15, 15, 570, 670);

    // Decorative graphics
    ctx.fillStyle = "rgba(99, 102, 241, 0.05)";
    ctx.beginPath();
    ctx.arc(0, 0, 200, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(16, 185, 129, 0.03)";
    ctx.beginPath();
    ctx.arc(600, 700, 250, 0, Math.PI * 2);
    ctx.fill();

    // App Header Title
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 24px Helvetica, Arial, sans-serif";
    ctx.fillText("ผลประเมินสุขภาวะการนอน (ISI Index)", 40, 65);

    ctx.fillStyle = "#818cf8"; // indigo-400
    ctx.font = "normal 12px Courier, monospace";
    ctx.fillText("ANONYMOUS SLEEP ASSESSMENT REPORT", 40, 90);

    // Score Circle Background
    ctx.fillStyle = "#1e293b"; // slate-800
    ctx.strokeStyle = "rgba(99, 102, 241, 0.5)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(300, 200, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Score Text inside circle
    ctx.fillStyle = result.isi_score <= 7 ? "#10b981" : result.isi_score <= 14 ? "#f59e0b" : result.isi_score <= 21 ? "#f97316" : "#ef4444";
    ctx.font = "bold 44px Helvetica, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(result.isi_score.toString(), 300, 195);
    
    ctx.fillStyle = "#94a3b8"; // slate-400
    ctx.font = "normal 14px Helvetica, Arial, sans-serif";
    ctx.fillText("เต็ม 28 คะแนน", 300, 230);
    ctx.textAlign = "left"; // reset

    // Severity Box
    const sevText = result.severity;
    ctx.fillStyle = result.isi_score <= 7 ? "rgba(16, 185, 129, 0.1)" : result.isi_score <= 14 ? "rgba(245, 158, 11, 0.1)" : result.isi_score <= 21 ? "rgba(249, 115, 22, 0.1)" : "rgba(239, 68, 68, 0.1)";
    ctx.strokeStyle = result.isi_score <= 7 ? "#10b981" : result.isi_score <= 14 ? "#f59e0b" : result.isi_score <= 21 ? "#f97316" : "#ef4444";
    ctx.lineWidth = 1;

    // Draw Rounded Severity Card
    const cardX = 100;
    const cardY = 295;
    const cardW = 400;
    const cardH = 50;
    const radius = 8;
    ctx.beginPath();
    ctx.moveTo(cardX + radius, cardY);
    ctx.lineTo(cardX + cardW - radius, cardY);
    ctx.quadraticCurveTo(cardX + cardW, cardY, cardX + cardW, cardY + radius);
    ctx.lineTo(cardX + cardW, cardY + cardH - radius);
    ctx.quadraticCurveTo(cardX + cardW, cardY + cardH, cardX + cardW - radius, cardY + cardH);
    ctx.lineTo(cardX + radius, cardY + cardH);
    ctx.quadraticCurveTo(cardX, cardY + cardH, cardX, cardY + cardH - radius);
    ctx.lineTo(cardX, cardY + radius);
    ctx.quadraticCurveTo(cardX, cardY, cardX + radius, cardY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Severity Text inside card
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 15px Helvetica, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`ระดับความรุนแรง: ${sevText}`, 300, 325);
    ctx.textAlign = "left";

    // Split Line
    ctx.strokeStyle = "rgba(148, 163, 184, 0.1)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(40, 375);
    ctx.lineTo(560, 375);
    ctx.stroke();

    // General demographic data
    ctx.fillStyle = "#94a3b8"; // slate-400
    ctx.font = "normal 13px Helvetica, Arial, sans-serif";
    ctx.fillText("กลุ่มวิเคราะห์ประชากรของท่าน:", 40, 410);

    ctx.fillStyle = "#ffffff";
    ctx.font = "medium 14px Helvetica, Arial, sans-serif";
    const diseaseLabel = inputData.chronic_diseases.includes("ไม่มีโรคประจำตัว") ? "ไม่มีโรค" : `${inputData.chronic_diseases[0]}...`;
    ctx.fillText(`อายุ: ${inputData.age_group} ปี  |  อาชีพ: ${inputData.occupation}  |  โรค: ${diseaseLabel}`, 40, 435);

    // Deletion key reminder
    ctx.fillStyle = "rgba(244, 63, 94, 0.05)";
    ctx.fillRect(40, 470, 520, 60);
    ctx.strokeStyle = "rgba(244, 63, 94, 0.2)";
    ctx.strokeRect(40, 470, 520, 60);

    ctx.fillStyle = "#fb7185"; // rose-400
    ctx.font = "bold 13px Helvetica, Arial, sans-serif";
    ctx.fillText("สิทธิ์เข้าถึงคุณค่าเสรีการลบข้อมูลออกระบบ", 55, 492);
    ctx.fillStyle = "#e2e8f0"; // slate-200
    ctx.font = "normal 12px Helvetica, Arial, sans-serif";
    ctx.fillText(`รหัสลบข้อมูลตนเองของท่าน: ${result.deletion_code} (จดบันทึกไว้เพื่อลบข้อมูลภายหลัง)`, 55, 515);

    // Advice text
    ctx.fillStyle = "#94a3b8";
    ctx.font = "normal 12px Helvetica, Arial, sans-serif";
    ctx.fillText("คำพิจารณาแพทย์สุขภาพ: ทบทวนพฤติกรรมการนอนและสำรองสมาธิสม่ำเสมอ", 40, 570);

    const recs = recommendations(result.isi_score).slice(0, 2);
    ctx.fillStyle = "#cbd5e1"; // slate-300
    ctx.font = "italic 13px Helvetica, Arial, sans-serif";
    ctx.fillText(`• ${recs[0]}`, 40, 600);
    if (recs[1]) {
      ctx.fillText(`• ${recs[1]}`, 40, 622);
    }

    // Watermark
    ctx.fillStyle = "rgba(148, 163, 184, 0.3)";
    ctx.font = "italic 11px Courier, monospace";
    ctx.fillText("INSOMNIA SEVERITY PORTAL (ISI) - ANONYMOUS SYSTEM", 40, 660);

    // Trigger Download
    const dataURL = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `ISI-Report-${result.deletion_code}.png`;
    link.href = dataURL;
    link.click();
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Invisible Canvas for Graphics Generation */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Main Result Card */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-md p-6 md:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center space-x-1 px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-650 animate-pulse"></span>
            <span>บันทึกแบบประเมินสำเร็จแล้ว</span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-slate-900">ผลการประเมินสุขภาวะการนอนของท่าน</h2>
          <p className="text-slate-400 text-xs md:text-sm">วิเคราะห์อ้างอิงตามดัชนีชี้วัดความรุนแรงของปัญหานอนไม่หลับ (ISI)</p>
        </div>

        {/* Big Score visualizer */}
        <div className="flex flex-col items-center justify-center py-6">
          <div className={`w-32 h-32 md:w-40 md:h-40 rounded-full border-4 flex flex-col items-center justify-center transition-all ${scoreColorClass(result.isi_score)}`}>
            <span className="text-4xl md:text-5xl font-extrabold font-mono tracking-tight leading-none">
              {result.isi_score}
            </span>
            <span className="text-xs md:text-sm font-medium mt-1 opacity-80">เต็ม 28 คะแนน</span>
          </div>

          <div className="mt-5 text-center px-4 max-w-xl">
            <h3 className="text-lg md:text-xl font-extrabold text-slate-800">
              {result.severity}
            </h3>
            <p className="text-slate-400 text-xs mt-1 italic font-sans">
              {getSeverityLevelText(result.isi_score)}
            </p>
          </div>
        </div>

        {/* Diagnosis explanation box */}
        <div className="bg-slate-50 border border-slate-150 rounded-2xl p-5 md:p-6 space-y-3">
          <div className="flex items-center space-x-2 text-indigo-750 font-bold text-sm md:text-base">
            <Info className="h-5 w-5 shrink-0" />
            <span>ความเห็นและบทวิเคราะห์จากแบบทดสอบ</span>
          </div>
          <p className="text-slate-600 text-sm leading-relaxed">
            {scoreDescription(result.isi_score)}
          </p>
        </div>

        {/* Demographic Tags & Deletion Key Card */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Tag Info */}
          <div className="bg-slate-50/50 rounded-2xl p-5 border border-slate-150 space-y-3">
            <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wide">กลุ่มตัวอย่างของท่าน</span>
            <div className="space-y-2 text-sm text-slate-700">
              <div className="flex items-center space-x-2">
                <User className="h-4 w-4 text-slate-400 shrink-0" />
                <span>อายุ: <strong className="text-slate-900">{inputData.age_group} ปี</strong></span>
              </div>
              <div className="flex items-center space-x-2">
                <Heart className="h-4 w-4 text-slate-400 shrink-0" />
                <span>เพศวิถี: <strong className="text-slate-900">{inputData.gender}</strong></span>
              </div>
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                <span>อาชีพหลัก: <strong className="text-slate-900">{inputData.occupation}</strong></span>
              </div>
              <div className="flex items-start space-x-2">
                <Info className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                <span>โรคประจำตัว: <strong className="text-slate-900">{inputData.chronic_diseases.join(", ")}</strong></span>
              </div>
            </div>
          </div>

          {/* Deletion Code Panel (HIGHEST PRIORITY REQ 3) */}
          <div className="bg-rose-50/20 rounded-2xl p-5 border border-rose-100/60 flex flex-col justify-between space-y-4">
            <div>
              <span className="text-xs font-bold text-rose-500 block uppercase tracking-wide">สิทธิ์ลบข้อมูลตนเอง (Anonymous Delete Key)</span>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                เนื่องจากเป็นระบบเก็บสถิติแบบไม่ระบุชื่อ หากท่านประสงค์จะขอลบประวัติการทำแบบทดสอบร่วมวิเคราะห์ชุดนี้ทิ้งในอนาคต สามารถนำรหัสรหัสผ่านนี้ไปแจ้งเพื่อเพิกถอนสิทธิได้ตลอดกาล
              </p>
            </div>

            <div className="bg-white border border-rose-100 rounded-xl p-3 flex items-center justify-between shadow-xs">
              <div className="space-y-0.5">
                <span className="text-[10px] text-slate-400 block font-semibold leading-none">รหัสสำหรับการลบข้อมูล</span>
                <span className="text-base font-extrabold text-indigo-750 font-mono tracking-wider">
                  {result.deletion_code}
                </span>
              </div>
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="p-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition duration-150 tooltip cursor-pointer"
                  title="คัดลอกรหัสลบ"
                >
                  {copied ? <Check className="h-4.5 w-4.5 text-emerald-500" /> : <Copy className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>
            {copied && <span className="text-[10px] text-emerald-600 font-medium text-right -mt-2">คัดลอกใส่คลิปบอร์ด เรียบร้อย!</span>}
            <span className="text-[11px] text-rose-600/95 font-medium block">📢 กรุณาจดรหัสนี้ไว้ หากต้องการลบข้อมูลของตนเองออกจากระบบสถิติในอนาคต</span>
          </div>
        </div>
      </div>

      {/* Comparison Chart Cards */}
      {comparisons && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-md p-6 md:p-8 space-y-5">
          <div className="flex items-center space-x-2">
            <Share2 className="h-5 w-5 text-indigo-600" />
            <h3 className="text-lg font-bold text-slate-800">เปรียบเทียบระดับอาการนอนไม่หลับของท่าน</h3>
          </div>
          <p className="text-xs text-slate-400 -mt-2">
            เปรียบเทียบคะแนน ISI ของท่านกับค่าเฉลี่ยสถิติของประชาชนช่วงอายุและกลุ่มโรคประจำตัวเดียวกัน
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            {/* General Avg */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-150/60 text-center space-y-1">
              <span className="text-xs text-slate-400 font-medium">คะแนนเฉลี่ย ทั่วประเทศ</span>
              <div className="text-2xl font-bold font-mono text-slate-700">{comparisons.generalAvg}</div>
              <span className="text-[10px] text-slate-400 leading-none block">จากผู้เข้าร่วมทดสอบทั้งหมด</span>
            </div>

            {/* Age bracket Avg */}
            {comparisons.ageAvg !== null && (
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-150/60 text-center space-y-1">
                <span className="text-xs text-slate-400 font-medium">คะแนนเฉลี่ย ช่วงอายุ {inputData.age_group} ปี</span>
                <div className="text-2xl font-bold font-mono text-indigo-650">{comparisons.ageAvg}</div>
                <span className="text-[10px] text-slate-400 leading-none block">
                  {result.isi_score > (comparisons.ageAvg || 0) 
                    ? "ท่านนอนหลับแย่กว่าค่าเฉลี่ยกลุ่มอายุ" 
                    : "การนอนของท่านดีกว่าเกณฑ์เฉลี่ยกลุ่มอายุ!"}
                </span>
              </div>
            )}

            {/* Disease Avg */}
            {comparisons.diseaseAvg !== null && (
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-150/60 text-center space-y-1">
                <span className="text-xs text-slate-400 font-medium">
                  กลุ่มที่มีอาการ/โรค : {inputData.chronic_diseases[0].length > 15 
                    ? inputData.chronic_diseases[0].substring(0, 15) + "..." 
                    : inputData.chronic_diseases[0]}
                </span>
                <div className="text-2xl font-bold font-mono text-indigo-650">{comparisons.diseaseAvg}</div>
                <span className="text-[10px] text-slate-400 leading-none block">คะแนนเฉลี่ย ISI กลุ่มภาวะสุขภาพนี้</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recommended Habits / Sleep Hygiene Card */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-md p-6 md:p-8 space-y-4">
        <h3 className="text-lg font-bold text-slate-800">คำแนะนำการเข้านอนที่ถูกสุขลักษณะ (Sleep Hygiene Guidelines)</h3>
        <p className="text-xs text-slate-400 leading-relaxed">คำแนะนำเฉพาะกลุ่มอิงตามผลคะแนนของคุณเพื่อส่งเสริมความพอนหลับให้เหมาะสมขึ้น</p>
        
        <ul className="space-y-2.5">
          {recommendations(result.isi_score).map((rec, index) => (
            <li key={index} className="flex items-start text-sm text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-150/50">
              <span className="flex items-center justify-center h-5 w-5 rounded-full bg-indigo-50 text-indigo-600 text-xs font-bold font-sans mr-2.5 shrink-0 mt-0.5">
                {index + 1}
              </span>
              <span>{rec}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Bottom Actions Row */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 bg-slate-50 rounded-2xl border border-slate-200">
        <button
          type="button"
          onClick={onRetake}
          className="w-full sm:w-auto px-6 py-3 border border-slate-300 text-slate-600 rounded-xl text-sm font-medium hover:bg-white active:bg-slate-100 cursor-pointer text-center"
        >
          ทำแบบประเมินใหม่อีกครั้ง
        </button>

        <div className="flex w-full sm:w-auto items-center justify-center gap-3">
          <button
            type="button"
            onClick={generateCanvasImage}
            className="w-full sm:w-auto px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-medium flex items-center justify-center space-x-2 shadow-xs cursor-pointer shadow-slate-100"
          >
            <Download className="h-4.5 w-4.5" />
            <span>ดาวน์โหลดใบรายงานผล (PNG)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { SleepAssessmentData, AssessmentResult, StatsResult } from "./types";
import AssessmentForm from "./components/AssessmentForm";
import ResultPanel from "./components/ResultPanel";
import DashboardPanel from "./components/DashboardPanel";
import ManagePanel from "./components/ManagePanel";
import RawDataPanel from "./components/RawDataPanel";
import { Moon, Sparkles, BarChart2, ShieldAlert, Heart, RefreshCw, Database } from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState<"quiz" | "dashboard" | "manage" | "raw">("quiz");
  
  // Scoring / Submission states
  const [latestResult, setLatestResult] = useState<AssessmentResult | null>(null);
  const [submittedData, setSubmittedData] = useState<SleepAssessmentData | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Global Statistics representation
  const [stats, setStats] = useState<StatsResult | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState("");

  // Restore previous submission from localStorage on boot
  useEffect(() => {
    try {
      const storedResult = localStorage.getItem("isi_latest_result");
      const storedInput = localStorage.getItem("isi_submitted_payload");
      if (storedResult && storedInput) {
        setLatestResult(JSON.parse(storedResult));
        setSubmittedData(JSON.parse(storedInput));
      }
    } catch (e) {
      console.error("Error restoring local state:", e);
    }
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setStatsLoading(true);
    setStatsError("");
    try {
      const response = await fetch("/api/stats");
      if (!response.ok) {
        throw new Error("ล้มเหลวในการเชื่อมต่อเพื่อดึงสถิติมวลรวม");
      }
      const data: StatsResult = await response.json();
      setStats(data);
    } catch (err: any) {
      console.error("Error loading stats:", err);
      setStatsError(err.message || "เกิดอุปสรรคในการสื่อสารเพื่อดาวน์โหลดปริมาณสถิติ");
    } finally {
      setStatsLoading(false);
    }
  };

  const handleSubmitAssessment = async (data: SleepAssessmentData) => {
    setIsSubmitting(true);
    try {
      const resp = await fetch("/api/assessment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });

      if (!resp.ok) {
        const errorData = await resp.json();
        throw new Error(errorData.error || "เกิดข้อผิดพลาดในการประมวลผลบนเซิร์ฟเวอร์");
      }

      const result: AssessmentResult = await resp.json();
      
      // Update state and persistent storage
      setLatestResult(result);
      setSubmittedData(data);
      localStorage.setItem("isi_latest_result", JSON.stringify(result));
      localStorage.setItem("isi_submitted_payload", JSON.stringify(data));

      // Refresh public stats silently
      fetchStats();
    } catch (err: any) {
      console.error("Error submitting quiz:", err);
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetake = () => {
    setLatestResult(null);
    setSubmittedData(null);
    localStorage.removeItem("isi_latest_result");
    localStorage.removeItem("isi_submitted_payload");
  };

  // User deletes their own data
  const handleDeleteSelf = async (code: string) => {
    const resp = await fetch("/api/assessment", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deletion_code: code })
    });

    if (!resp.ok) {
      const errorData = await resp.json();
      throw new Error(errorData.error || "รหัสลบข้อมูลที่ป้อนไม่อยู่ในระบบ หรือดำเนินการล้มเหลว");
    }

    const payload = await resp.json();

    // If deleted matches user's active localStorage result, clear it
    if (latestResult && latestResult.deletion_code.trim().toUpperCase() === code.trim().toUpperCase()) {
      handleRetake();
    }

    // Refresh dashboard statistics
    fetchStats();
    return { success: true, message: payload.message || "ลบประวัติของคุณออกจากระบบสถิติสำเร็จ" };
  };

  // Admin clears all systems databases
  const handleAdminClearAll = async (password: string, confirmation: string) => {
    const resp = await fetch("/api/admin/clear", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password, confirmation })
    });

    if (!resp.ok) {
      const errorData = await resp.json();
      throw new Error(errorData.error || "เกิดข้อผิดพลาดในการกวาดล้างฐานข้อมูลระบบ");
    }

    const payload = await resp.json();

    // Clean active states for the local user as well
    handleRetake();

    // Sync stats from the empty backend database
    fetchStats();
    return { success: true, message: payload.message || "ฐานข้อมูลทั้งหมดได้รับการกวาดล้างลบประวัติเกลี้ยงแล้ว" };
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans flex flex-col justify-between relative overflow-x-hidden">
      {/* Serene nocturnal ambient lights in background */}
      <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-200/20 blur-3xl pointer-events-none" />
      <div className="absolute bottom-[20%] left-[-10%] w-[400px] h-[400px] rounded-full bg-emerald-100/30 blur-3xl pointer-events-none" />

      {/* Top Header Navigation bar */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-xs sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer group" onClick={() => setActiveTab("quiz")}>
            <div className="bg-gradient-to-tr from-indigo-650 to-indigo-500 h-10 w-10 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-100 group-hover:scale-105 transition-all duration-300">
              <Moon className="h-5 w-5 fill-white" />
            </div>
            <div>
              <h1 className="text-lg font-black text-slate-900 font-display tracking-tight leading-none group-hover:text-indigo-650 transition">
                SleepAssessment
              </h1>
              <span className="text-[10px] text-indigo-600/80 font-semibold tracking-wide block mt-0.5">
                ศาสตร์คัดกรองระดับสากล • ดัชนี ISI
              </span>
            </div>
          </div>

          {/* Tactical Tabs menu with enhanced visuals */}
          <nav className="flex space-x-1 bg-slate-100/70 p-1 rounded-xl border border-slate-105/30">
            <button
              onClick={() => setActiveTab("quiz")}
              className={`px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-semibold transition-all duration-200 select-none cursor-pointer ${
                activeTab === "quiz"
                  ? "bg-white text-indigo-700 shadow-sm border border-slate-200/40"
                  : "text-slate-500 hover:text-slate-900 hover:bg-white/50"
              }`}
            >
              <span className="flex items-center space-x-1.5 justify-center">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                <span className="hidden xs:inline">ทำประเมิน</span>
                <span className="xs:hidden">ประเมิน</span>
              </span>
            </button>

            <button
              onClick={() => setActiveTab("dashboard")}
              className={`px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-semibold transition-all duration-200 select-none cursor-pointer ${
                activeTab === "dashboard"
                  ? "bg-white text-indigo-700 shadow-sm border border-slate-200/40"
                  : "text-slate-500 hover:text-slate-900 hover:bg-white/50"
              }`}
            >
              <span className="flex items-center space-x-1.5 justify-center">
                <BarChart2 className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                <span>แดชบอร์ด</span>
              </span>
            </button>

            <button
              onClick={() => setActiveTab("raw")}
              className={`px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-semibold transition-all duration-200 select-none cursor-pointer ${
                activeTab === "raw"
                  ? "bg-white text-indigo-700 shadow-sm border border-slate-200/40"
                  : "text-slate-500 hover:text-slate-900 hover:bg-white/50"
              }`}
            >
              <span className="flex items-center space-x-1.5 justify-center">
                <Database className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                <span>คลังข้อมูล</span>
              </span>
            </button>

            <button
              onClick={() => setActiveTab("manage")}
              className={`px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-semibold transition-all duration-200 select-none cursor-pointer ${
                activeTab === "manage"
                  ? "bg-white text-indigo-700 shadow-sm border border-slate-200/40"
                  : "text-slate-500 hover:text-slate-900 hover:bg-white/50"
              }`}
            >
              <span className="flex items-center space-x-1.5 justify-center">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                <span>สิทธิขอลบ</span>
              </span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Container Content */}
      <main className="grow max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 md:py-10 z-10">
        {activeTab === "quiz" ? (
          latestResult && submittedData ? (
            <ResultPanel
              result={latestResult}
              inputData={submittedData}
              globalStats={stats}
              onRetake={handleRetake}
            />
          ) : (
            <AssessmentForm
              onSubmit={handleSubmitAssessment}
              isSubmitting={isSubmitting}
            />
          )
        ) : activeTab === "dashboard" ? (
          <DashboardPanel
            stats={stats}
            loading={statsLoading}
            onRefresh={fetchStats}
          />
        ) : activeTab === "manage" ? (
          <ManagePanel
            onDeleteSelf={handleDeleteSelf}
            onClearAll={handleAdminClearAll}
          />
        ) : (
          <RawDataPanel />
        )}
      </main>

      {/* Styled Footer */}
      <footer className="bg-white border-t border-slate-100 py-6 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center space-x-1.5 font-medium">
            <span>© 2026 SleepAssessment Portal.</span>
            <span className="text-slate-300">•</span>
            <span>ความลับปลอดภัยระดับสูงสุด มั่นใจในสิทธิ์การถูกลืม</span>
          </div>
          <div className="flex items-center space-x-1.5 text-indigo-600 font-semibold bg-indigo-50/70 py-1 px-3 rounded-full border border-indigo-100/50">
            <Heart className="h-3 w-3 fill-indigo-600 animate-pulse text-indigo-600" />
            <span>ดูแลสุขภาวะการนอนและสมาธิของท่านอย่างใส่ใจ</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
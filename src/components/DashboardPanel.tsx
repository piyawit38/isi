import React from "react";
import { StatsResult } from "../types";
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts";
import { 
  Users, 
  Activity, 
  Award, 
  RefreshCw, 
  ChevronRight, 
  AlertTriangle,
  HelpCircle,
  TrendingUp,
  Sigma
} from "lucide-react";

interface DashboardPanelProps {
  stats: StatsResult | null;
  loading: boolean;
  onRefresh: () => void;
}

export default function DashboardPanel({ stats, loading, onRefresh }: DashboardPanelProps) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-indigo-600 border-t-transparent"></div>
        <p className="text-slate-500 text-sm font-medium">กำลังโหลดวิเคราะห์สถิติมวลรวม...</p>
      </div>
    );
  }

  if (!stats || stats.totalCount === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100 p-8 text-center space-y-4 shadow-xs">
        <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto" />
        <h3 className="text-lg font-bold text-slate-800">ยังไม่มีข้อมูลการประเมินในระบบสถิติ</h3>
        <p className="text-slate-400 text-sm max-w-md mx-auto">
          เนื่องจากยังไม่มีผู้ใช้ประเมินหรือพึ่งรีเซ็ตระบบไป จึงไม่มีฐานข้อมูลเพียงพอสำหรับการนำมาสรุปสถิติ
          ร่วมส่งแบบประเมินเป็นคนแรกเพื่อจัดรูปแบบสถิติได้เลย!
        </p>
        <button
          onClick={onRefresh}
          className="mx-auto px-5 py-2.5 bg-indigo-600 active:bg-indigo-700 hover:bg-indigo-550 text-white rounded-xl text-sm font-medium inline-flex items-center space-x-1 cursor-pointer transition"
        >
          <RefreshCw className="h-4 w-4" />
          <span>ดึงข้อมูลอีกครั้ง</span>
        </button>
      </div>
    );
  }

  // Color constants for charts
  const INSOMNIA_SEVERITY_COLORS = {
    none: "#10b981",
    mild: "#fbbf24",
    moderate: "#f97316",
    severe: "#ef4444"
  };

  // Custom tooltip ที่รองรับการแสดง StdDev ของกลุ่มอายุ
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const ageData = stats.ageGroupBreakdown.find(a => a.name === label);
      return (
        <div className="bg-slate-900 text-white px-3 py-2 rounded-lg text-xs shadow-md border border-slate-800 space-y-1">
          <p className="font-bold">{label}</p>
          <p>คะแนนเฉลี่ย ISI: {payload[0].value}</p>
          {ageData && ageData.stdDev !== undefined && (
            <p>ส่วนเบี่ยงเบนมาตรฐาน: {ageData.stdDev}</p>
          )}
          <p className="text-slate-400 text-[10px]">จำนวน: {ageData?.count || 0} คน</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8 animate-fade-in text-slate-800">
      {/* Dashboard Top Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-black font-display tracking-tight text-slate-900">
            ระบบวิเคราะห์และแสดงผลสถิติมวลชนสะสม
          </h2>
          <p className="text-xs md:text-sm text-slate-400 mt-1 font-medium">
            แดชบอร์ดสาธารณะรายงานสถิติสุขภาวะการนอนและคัดกรองปัญหานอนไม่หลับ (ISI Index) แบบไม่ระบุตัวตน
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-2xl text-xs font-bold flex items-center space-x-1.5 transition select-none cursor-pointer hover:border-slate-300 shadow-xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-indigo-600 ${loading ? "animate-spin" : ""}`} />
          <span>รีเฟรชสถิติสด</span>
        </button>
      </div>

      {/* Stats Cards - now 4 cards for better analytics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total submissions card */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xl shadow-slate-100/30 flex items-center space-x-4">
          <div className="bg-indigo-50/50 p-3.5 rounded-2xl border border-indigo-100/50 text-indigo-650 shrink-0">
            <Users className="h-6 w-6" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">การประเมินสะสม</span>
            <div className="text-3xl font-black font-mono text-slate-900 leading-none">
              {stats.totalCount} <span className="text-xs font-normal text-slate-500">ครั้ง</span>
            </div>
            <span className="text-[10px] text-indigo-650/80 font-bold leading-none block">ผู้ส่งสถิติทั้งหมด</span>
          </div>
        </div>

        {/* Average ISI score card */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xl shadow-slate-100/30 flex items-center space-x-4">
          <div className="bg-emerald-50/50 p-3.5 rounded-2xl border border-emerald-100/50 text-emerald-650 shrink-0">
            <Activity className="h-6 w-6" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">คะแนน ISI เฉลี่ยรวม</span>
            <div className="text-3xl font-black font-mono text-slate-900 leading-none">
              {stats.averageIsi} <span className="text-xs font-normal text-slate-500">/ 28</span>
            </div>
            <span className="text-[10px] text-emerald-650/85 font-bold leading-none block">
              {stats.averageIsi <= 7 
                ? "เฉลี่ยเกณฑ์มีสุขดีเยี่ยม" 
                : stats.averageIsi <= 14 
                ? "เฉลี่ยพบเริ่มมีประเด็น" 
                : "เฉลี่ยอาการระดับปานกลาง"}
            </span>
          </div>
        </div>

        {/* Standard Deviation Card */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xl shadow-slate-100/30 flex items-center space-x-4">
          <div className="bg-purple-50/50 p-3.5 rounded-2xl border border-purple-100/50 text-purple-600 shrink-0">
            <Sigma className="h-6 w-6" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">ส่วนเบี่ยงเบนมาตรฐาน (SD)</span>
            <div className="text-3xl font-black font-mono text-slate-900 leading-none">
              {stats.stdDev} <span className="text-xs font-normal text-slate-500">คะแนน</span>
            </div>
            <span className="text-[10px] text-purple-600/85 font-bold leading-none block">ความคงรูปของฐานข้อมูล</span>
          </div>
        </div>

        {/* ANOVA p-value Card */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xl shadow-slate-100/30 flex items-center space-x-4">
          <div className="bg-amber-50/50 p-3.5 rounded-2xl border border-amber-100/50 text-amber-600 shrink-0">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1">
              นัยสำคัญทางอายุ (ANOVA)
              <HelpCircle className="h-3 w-3 text-slate-400" />
            </span>
            <div className="text-3xl font-black font-mono text-slate-900 leading-none">
              p = {stats.anovaPValue < 0.001 ? "<0.001" : stats.anovaPValue.toFixed(4)}
            </div>
            <span className="text-[10px] text-slate-500 font-bold leading-none">
              {stats.anovaPValue < 0.05 ? "✅ มีนัยสำคัญทางสถิติ" : "❌ ไม่มีนัยสำคัญร่วม"}
            </span>
          </div>
        </div>
      </div>

      {/* Main Charts area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Average ISI by Age Group with StdDev in tooltip */}
        <div className="bg-white p-5 md:p-6 rounded-3xl border border-slate-100 shadow-xl shadow-slate-100/30 space-y-4">
          <div className="space-y-0.5">
            <h4 className="text-sm md:text-base font-black tracking-tight text-slate-800 font-display">ค่าเฉลี่ยคะแนนสถิติ ISI แบ่งตามช่วงอายุ</h4>
            <p className="text-[11px] text-slate-400 font-medium">แสดงคะแนนเฉลี่ยในแต่ละกลุ่มอายุ พร้อมส่วนเบี่ยงเบนมาตรฐาน (ดูเมื่อชี้เมาส์)</p>
          </div>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.ageGroupBreakdown} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 28]} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="averageIsi" fill="#6366f1" radius={[6, 6, 0, 0]} name="คะแนนเฉลี่ย ISI" maxBarSize={45}>
                  {stats.ageGroupBreakdown.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.averageIsi <= 7 ? "#10b981" : entry.averageIsi <= 14 ? "#fbbf24" : entry.averageIsi <= 21 ? "#f97316" : "#ef4444"} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Proportion of Severity levels by Age Group */}
        <div className="bg-white p-5 md:p-6 rounded-3xl border border-slate-100 shadow-xl shadow-slate-100/30 space-y-4">
          <div className="space-y-0.5">
            <h4 className="text-sm md:text-base font-black tracking-tight text-slate-800 font-display">สัดส่วนระดับความรุนแรง แยกตามอายุ (จำนวนกรณี)</h4>
            <p className="text-[11px] text-slate-400 font-medium">เปรียบเทียบสัดส่วนและจำนวนผู้ประเมินแต่ละระดับความรุนแรงในแต่ละช่วงอายุ</p>
          </div>
          <div className="h-[285px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.severityByAge} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} stackOffset="none">
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="age_group" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend iconSize={10} wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                <Bar dataKey="none" stackId="a" fill={INSOMNIA_SEVERITY_COLORS.none} name="ไม่มีนอนไม่หลับ" />
                <Bar dataKey="mild" stackId="a" fill={INSOMNIA_SEVERITY_COLORS.mild} name="เริ่มเล็กน้อย" />
                <Bar dataKey="moderate" stackId="a" fill={INSOMNIA_SEVERITY_COLORS.moderate} name="ปานกลาง" />
                <Bar dataKey="severe" stackId="a" fill={INSOMNIA_SEVERITY_COLORS.severe} name="รุนแรง" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Disease-carrier vs Non-disease-carrier Comparison */}
        <div className="bg-white p-5 md:p-6 rounded-3xl border border-slate-100 shadow-xl shadow-slate-100/30 space-y-4 lg:col-span-2">
          <div className="space-y-0.5">
            <h4 className="text-sm md:text-base font-black tracking-tight text-slate-800 font-display">สถิติเปรียบเทียบคะแนนการนอนตามโรค/ภาวะสุขภาพประจำตัว</h4>
            <p className="text-[11px] text-slate-400 font-medium">
              วิเคราะห์ความเชื่อมโยง ยิ่งคะแนนสูงกว่าช่อง 'ไม่มีโรคประจำตัว' มีส่วนพะอุปสรรคของการนอนหลับกับโรคนั้นๆ สูง
            </p>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.diseaseBreakdown} layout="vertical" margin={{ top: 10, right: 10, left: 30, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" domain={[0, 28]} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: "#334155" }} axisLine={false} tickLine={false} width={130} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="averageIsi" fill="#818cf8" radius={[0, 6, 6, 0]} name="คะแนนเฉลี่ย ISI" barSize={16}>
                  {stats.diseaseBreakdown.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.name === "ไม่มีโรคประจำตัว" ? "#10b981" : "#4f46e5"} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Occupation vs ISI score */}
        <div className="bg-white p-5 md:p-6 rounded-3xl border border-slate-100 shadow-xl shadow-slate-100/30 space-y-4">
          <div className="space-y-0.5">
            <h4 className="text-sm md:text-base font-black tracking-tight text-slate-800 font-display">สถิติมลภาวะการนอนตามกลุ่มอาชีพ</h4>
            <p className="text-[11px] text-slate-400 font-medium">แสดงคะแนนเฉลี่ยแต่ละวิชาชีพ เรียงแถวตามลำดับคะแนนเฉลี่ย</p>
          </div>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.occupationBreakdown.slice(0, 8)} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  tick={{ fontSize: 9, fill: "#64748b" }} 
                  axisLine={false} 
                  tickLine={false}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis domain={[0, 28]} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="averageIsi" fill="#06b6d4" radius={[6, 6, 0, 0]} name="คะแนนเฉลี่ย ISI" maxBarSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 5: Trend of Sleep assessments over time & score */}
        <div className="bg-white p-5 md:p-6 rounded-3xl border border-slate-100 shadow-xl shadow-slate-100/30 space-y-4">
          <div className="space-y-0.5">
            <h4 className="text-sm md:text-base font-black tracking-tight text-slate-800 font-display">แนวโน้มจำแนกตามลำดับเวลา (Daily Trend)</h4>
            <p className="text-[11px] text-slate-400 font-medium">วิเคราะห์รูปแบบแนวโน้มปริมาณการทำใบประเมินร่วมกันแกนเฉลี่ยคะแนน</p>
          </div>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.trendData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" domain={[0, 28]} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend iconSize={10} wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                <Line yAxisId="left" type="monotone" dataKey="count" stroke="#4f46e5" strokeWidth={2.5} activeDot={{ r: 6 }} name="จำนวนการประเมิน (ครั้ง)" />
                <Line yAxisId="right" type="monotone" dataKey="averageIsi" stroke="#f59e0b" strokeWidth={2.5} name="คะแนนเฉลี่ย ISI" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Public health recommendation note */}
      <div className="bg-gradient-to-r from-emerald-500/10 to-indigo-500/10 border border-emerald-500/15 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-emerald-900 flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
            วิชาเวชศาสตร์การนอนร่วมสร้างสุขภาพ
          </h4>
          <p className="text-xs text-slate-650 leading-relaxed max-w-3xl">
            จากสถิติที่ประเมินร่วม ปัจจัยที่ส่งผลต่อปัญหาการนอนอย่างโดดเด่นมักเกิดจากพฤติกรรมและความเครียดสะสม 
            การจัดเวลาย้ายเครื่องมือสื่อสารห่างที่นอนอย่างน้อย 30 นาทีก่อนเข้านอน 
            เป็นวิธีการแก้ไขประเด็นนอนไม่หลับโดยไม่พึ่งพายาที่ได้ผลสูงสุดอันดับหนึ่ง
          </p>
        </div>
        <ChevronRight className="h-5 w-5 text-slate-400 shrink-0 hidden sm:block" />
      </div>
    </div>
  );
}
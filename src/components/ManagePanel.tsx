import React, { useState } from "react";
import { Trash2, ShieldAlert, KeyRound, CheckCircle, Database } from "lucide-react";

interface ManagePanelProps {
  onDeleteSelf: (code: string) => Promise<{ success: boolean; message: string }>;
  onClearAll: (password: string, confirmation: string) => Promise<{ success: boolean; message: string }>;
}

export default function ManagePanel({ onDeleteSelf, onClearAll }: ManagePanelProps) {
  // Self Deletion State
  const [delCode, setDelCode] = useState("");
  const [selfLoading, setSelfLoading] = useState(false);
  const [selfMessage, setSelfMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Admin Clearing State
  const [adminPassword, setAdminPassword] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminMessage, setAdminMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [showAdminConfirm, setShowAdminConfirm] = useState(false);

  const handleSelfDeleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSelfMessage(null);

    const cleanCode = delCode.trim().toUpperCase();
    if (!cleanCode) {
      setSelfMessage({ type: "error", text: "กรุณาระบุรหัสลบข้อมูลของท่าน" });
      return;
    }

    setSelfLoading(true);
    try {
      const result = await onDeleteSelf(cleanCode);
      if (result.success) {
        setSelfMessage({ type: "success", text: result.message });
        setDelCode("");
      } else {
        setSelfMessage({ type: "error", text: "ไม่พบรหัสทดสอบที่ระบุในระบบ หรือเกิดรายงานลบผิดพลาด" });
      }
    } catch (err: any) {
      setSelfMessage({
        type: "error",
        text: err.response?.data?.error || err.message || "เกิดข้อผิดพลาดในการเรียกใช้คำสั่งลบข้อมูล"
      });
    } finally {
      setSelfLoading(false);
    }
  };

  const handleAdminStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMessage(null);

    if (!adminPassword.trim()) {
      setAdminMessage({ type: "error", text: "กรุณาระบุรหัสผ่านผู้ดูแลระบบ" });
      return;
    }

    // Toggle confirm section
    setShowAdminConfirm(true);
  };

  const handleAdminClearAllSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMessage(null);

    if (!adminPassword.trim()) {
      setAdminMessage({ type: "error", text: "กรุณาระบุรหัสผ่านผู้ดูแลระบบ" });
      setShowAdminConfirm(false);
      return;
    }

    if (confirmText.trim() !== "DELETE ALL") {
      setAdminMessage({ type: "error", text: "โปรดป้อนยืนยันข้อความสอดคล้อง 'DELETE ALL' ตัวใหญ่ให้ถูกต้อง" });
      return;
    }

    setAdminLoading(true);
    try {
      const result = await onClearAll(adminPassword.trim(), confirmText.trim());
      if (result.success) {
        setAdminMessage({ type: "success", text: result.message });
        setAdminPassword("");
        setConfirmText("");
        setShowAdminConfirm(false);
      }
    } catch (err: any) {
      setAdminMessage({
        type: "error",
        text: err.response?.data?.error || err.message || "เกิดข้อผิดพลาดในการตรวจสอบหรือขอล้างฐานข้อมูล"
      });
    } finally {
      setAdminLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pb-12 animate-fade-in text-slate-800">
      {/* Panel 1: User Self Deletion */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-xl shadow-slate-100/30 p-6 md:p-8 flex flex-col justify-between space-y-6">
        <div className="space-y-3">
          <div className="flex items-center space-x-2.5">
            <div className="bg-rose-50/50 p-2.5 rounded-2xl border border-rose-100/50 text-rose-500">
              <Trash2 className="h-5.5 w-5.5" />
            </div>
            <h3 className="text-lg font-black text-slate-900 font-display tracking-tight">ลบข้อมูลผลประเมินของฉัน</h3>
          </div>
          <p className="text-slate-505 text-xs md:text-sm leading-relaxed font-medium">
            หากคุณเคยทำแบบประเมินสุขภาวะการนอน (ISI) และได้รับการบันทึกรหัสลบข้อมูล (เช่น A12) ไป 
            คุณสามารถนำรหัสเข้ามาป้อนในฟอร์มเพื่อสั่งให้ระบบตรวจสอบและล้างข้อมูลส่วนบุคคลของคุณพ้นระบบได้อย่างถาวร
          </p>
        </div>

        <form onSubmit={handleSelfDeleteSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 block uppercase tracking-wide">
              ป้อนรหัสลบส่วนตัว (เช่น A12)
            </label>
            <input
              type="text"
              value={delCode}
              onChange={(e) => setDelCode(e.target.value)}
              placeholder="แปะพิมพ์รหัสลบที่ได้รับ..."
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm font-bold text-rose-700 font-mono focus:border-rose-500 focus:ring-2 focus:ring-rose-100 focus:outline-none bg-slate-50/50 uppercase tracking-widest transition"
            />
          </div>

          {selfMessage && (
            <div className={`p-4 rounded-2xl text-xs md:text-sm flex items-start space-x-2 ${
              selfMessage.type === "success" 
                ? "bg-emerald-50 border border-emerald-100 text-emerald-800" 
                : "bg-red-50 border border-red-100 text-red-800"
            }`}>
              {selfMessage.type === "success" ? (
                <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
              )}
              <span>{selfMessage.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={selfLoading}
            className={`w-full py-3 px-4 text-white rounded-2xl shadow-md font-bold text-sm transition-all duration-155 select-none ${
              selfLoading 
                ? "bg-slate-400 cursor-not-allowed" 
                : "bg-rose-650 hover:bg-rose-600 active:bg-rose-700 cursor-pointer shadow-rose-100/50"
            }`}
          >
            {selfLoading ? "กำลังดำเนินการลบข้อมูลของฉัน..." : "ลบข้อมูลทั้งหมดของฉัน"}
          </button>
        </form>
      </div>

      {/* Panel 2: System-wide admin clearing */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-xl shadow-slate-100/30 p-6 md:p-8 flex flex-col justify-between space-y-6">
        <div className="space-y-3">
          <div className="flex items-center space-x-2.5">
            <div className="bg-slate-100/50 p-2.5 rounded-2xl border border-slate-200/50 text-slate-800">
              <KeyRound className="h-5.5 w-5.5" />
            </div>
            <h3 className="text-lg font-black text-slate-900 font-display tracking-tight">พื้นที่ผู้ดูแลระบบ (Admin)</h3>
          </div>
          <p className="text-slate-50c text-xs md:text-sm leading-relaxed font-medium">
            ระนาบปลอดภัยสำหรับเจ้าของระบบในการกวาดล้างและรีเซ็ตศูนย์รวมสถิติทิ้งทั้งหมด 
            (ต้องพิมพ์ยืนยันและป้อนรหัสเพื่อป้องกันภัยหลงผิดพลาดในการทำลายล้าง)
          </p>
        </div>

        {/* Form area depending on state */}
        {!showAdminConfirm ? (
          <form onSubmit={handleAdminStep1Submit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 block uppercase tracking-wide">
                ป้อนรหัสผ่านผู้ดูแลระบบ (Admin Password)
              </label>
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="••••••••••••••"
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none bg-slate-50/50 transition font-mono"
              />
            </div>

            {adminMessage && (
              <div className={`p-4 rounded-2xl text-xs md:text-sm flex items-start space-x-2 ${
                adminMessage.type === "success" 
                  ? "bg-emerald-50 border border-emerald-100 text-emerald-800" 
                  : "bg-red-50 border border-red-100 text-red-800"
              }`}>
                {adminMessage.type === "success" ? (
                  <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                )}
                <span>{adminMessage.text}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-sm font-bold transition select-none cursor-pointer shadow-md"
            >
              ตรวจสอบสิทธิ์ความปลอดภัย
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdminClearAllSubmit} className="space-y-4 animate-fade-in bg-rose-50/30 p-5 rounded-2xl border border-rose-200/50">
            <div className="flex items-center space-x-2 text-rose-700">
              <ShieldAlert className="h-5 w-5 shrink-0" />
              <span className="text-sm font-bold">กรุณายืนยันความปลอดภัยขั้นสุดท้าย!</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-normal">
              คำเตือน: การลบฐานข้อมูลทั้งหมดจะส่งผลให้ข้อมูล ISI และรายละเอียดสถิติประชากรของทุกคนหายลับไปตลอดกาล 
              เพื่อความปลอดภัยโปรดพิมพ์คำว่า <strong className="text-rose-600 font-mono font-black">'DELETE ALL'</strong> ลงในช่องด้านล่างเพื่อประมวลผลล้างบาง
            </p>

            <div className="space-y-1.5">
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="พิมพ์ย้ำอักษร DELETE ALL ตัวพิมพ์ใหญ่"
                className="w-full rounded-2xl border border-rose-200 px-4 py-3 text-sm font-black font-mono tracking-widest focus:border-rose-500 focus:ring-2 focus:ring-rose-100 focus:outline-none bg-white uppercase text-center text-rose-700"
              />
            </div>

            {adminMessage && (
              <div className="p-4 rounded-xl text-xs md:text-sm bg-red-50 border border-red-100 text-red-850">
                ⚠️ {adminMessage.text}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-xs md:text-sm">
              <button
                type="button"
                onClick={() => {
                  setShowAdminConfirm(false);
                  setConfirmText("");
                  setAdminMessage(null);
                }}
                className="py-2.5 px-4 bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 rounded-xl font-medium cursor-pointer"
              >
                ยกเลิกคำสั่ง
              </button>
              <button
                type="submit"
                disabled={adminLoading}
                className={`py-2.5 px-4 text-white rounded-xl font-bold ${
                  adminLoading 
                    ? "bg-slate-400 cursor-not-allowed" 
                    : "bg-red-650 hover:bg-red-600 active:bg-red-800 cursor-pointer"
                }`}
              >
                {adminLoading ? "กำลังทำลายล้าง..." : "ลบข้อมูลวิจัยถาวร"}
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 md:col-span-2 flex items-center space-x-3 text-slate-505">
        <Database className="h-6 w-6 text-slate-400 shrink-0" />
        <p className="text-xs leading-relaxed">
          ความโปร่งใสเป็นเสาหลักทางจริยธรรม: ฐานข้อมูลของเราทำงานสอดคล้องกับระเบียบกฎหมายคุ้มครองข้อมูลส่วนบุคคล (PDPA) 
          สิทธิในการเพิกถอน (Right to be Forgotten) ถูกจัดเตรียมให้ทุกคนอย่างปลอดภัยผ่านรหัสลับส่วนบุคคล ISI Code ทันทีโดยไม่ต้องมีเจ้าหน้าที่มาเกี่ยวข้อง
        </p>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { Download, Search, Database, ChevronLeft, ChevronRight, RefreshCw, Trash2 } from "lucide-react";

interface RawDataRecord {
  id: string;
  deletion_code: string;
  timestamp: string;
  age_group: string;
  gender: string;
  occupation: string;
  chronic_diseases: string[];
  isi_score: number;
  severity: string;
}

export default function RawDataPanel() {
  const [data, setData] = useState<RawDataRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const pageSize = 20;

  // Bulk deletion states
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [passcode, setPasscode] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleteSuccess, setDeleteSuccess] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchRawData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/raw-data?limit=1000");
      if (!res.ok) throw new Error("ไม่สามารถโหลดข้อมูลดิบได้");
      const records = await res.json();
      setData(records);
      setTotalRecords(records.length);
      setCurrentPage(1);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRawData();
  }, []);

  // Filter by search term (all fields)
  const filteredData = data.filter(record => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      record.age_group.toLowerCase().includes(term) ||
      record.gender.toLowerCase().includes(term) ||
      record.occupation.toLowerCase().includes(term) ||
      record.severity.toLowerCase().includes(term) ||
      record.chronic_diseases.some(d => d.toLowerCase().includes(term)) ||
      record.isi_score.toString().includes(term) ||
      record.id.toLowerCase().includes(term)
    );
  });

  const totalPages = Math.ceil(filteredData.length / pageSize);
  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleSelectRow = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (currentPageIds: string[]) => {
    const allSelectedOnPage = currentPageIds.every(id => selectedIds.includes(id));
    if (allSelectedOnPage) {
      setSelectedIds(prev => prev.filter(id => !currentPageIds.includes(id)));
    } else {
      setSelectedIds(prev => {
        const union = new Set([...prev, ...currentPageIds]);
        return Array.from(union);
      });
    }
  };

  const handleDeleteSelected = async () => {
    if (passcode !== "0000") {
      setDeleteError("รหัสผ่านลบข้อมูลไม่ถูกต้อง (กรุณาระบุ '0000')");
      return;
    }
    setDeleteError("");
    setDeleteSuccess("");
    setIsDeleting(true);

    try {
      const res = await fetch("/api/raw-data/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds, passcode })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "เกิดข้อผิดพลาดในการลบข้อมูลที่เลือก");
      }

      setDeleteSuccess(`ทำลายข้อมูลเรียบร้อย ลบรายการที่เลือกทั้งหมด ${selectedIds.length} รายการพ้นระบบแล้ว`);
      setSelectedIds([]);
      setPasscode("");
      setShowDeleteConfirm(false);
      
      // Refresh database records
      await fetchRawData();
      
      setTimeout(() => {
        setDeleteSuccess("");
      }, 3000);
    } catch (err: any) {
      setDeleteError(err.message || "เกิดอุปสรรคระบบในการทำลายฐานข้อมูลย่อย");
    } finally {
      setIsDeleting(false);
    }
  };

  const exportToCSV = () => {
    const headers = ["ID", "วันที่", "ช่วงอายุ", "เพศ", "อาชีพ", "โรคประจำตัว", "คะแนน ISI", "ระดับความรุนแรง"];
    const rows = filteredData.map(record => [
      record.id,
      new Date(record.timestamp).toLocaleString("th-TH"),
      record.age_group,
      record.gender,
      record.occupation,
      record.chronic_diseases.join(", "),
      record.isi_score,
      record.severity
    ]);
    const csvContent = [headers, ...rows].map(row => row.join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `raw_data_${new Date().toISOString().slice(0,19)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-indigo-600 border-t-transparent"></div>
        <p className="text-slate-500 text-sm font-medium">กำลังติดต่อฐานข้อมูลดิบ...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 text-red-700 p-6 rounded-3xl text-center space-y-3">
        <p className="font-semibold">เกิดข้อผิดพลาดในการเรียกดูระเบียนข้อมูล: {error}</p>
        <button onClick={fetchRawData} className="px-5 py-2 bg-red-100 hover:bg-red-200 transition text-xs font-bold rounded-xl cursor-pointer">ลองอีกครั้ง</button>
      </div>
    );
  }

  const currentPageRecordIds = paginatedData.map(r => r.id);

  return (
    <div className="space-y-6 animate-fade-in text-slate-800">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2.5 font-display tracking-tight">
            <Database className="h-5 w-5 text-indigo-600" />
            ฐานข้อมูลดิบวิเคราะห์เชิงลึก (Raw Data Sheets)
          </h2>
          <p className="text-xs text-slate-400 mt-1 font-medium">แสดงข้อมูลดิบสรุปทั้งหมด {totalRecords} รายการ (ใช้เพื่อวิเคราะห์ทางสถิติวิทยา)</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button
            onClick={fetchRawData}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-2xl text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw className="h-4 w-4 text-indigo-650" />
            รีเฟรชชีต
          </button>
          <button
            onClick={exportToCSV}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 hover:scale-[1.01] transition duration-150 cursor-pointer shadow-md"
          >
            <Download className="h-4 w-4" />
            ดาวน์โหลดชีต (CSV)
          </button>
        </div>
      </div>

      {/* Select Deletion action bar */}
      {selectedIds.length > 0 && (
        <div className="bg-[#11132e] text-white p-5 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-4 border border-indigo-950 shadow-xl">
          <div className="flex items-center space-x-3.5">
            <div className="bg-indigo-600 h-7 w-7 rounded-lg flex items-center justify-center font-bold text-xs shadow-md">
              {selectedIds.length}
            </div>
            <div>
              <p className="text-sm font-black tracking-wide font-display">ต้องการทำลายระเบียนข้อมูลที่เลือกหรือไม่?</p>
              <p className="text-[10px] text-indigo-300 font-medium">รายการเหล่านี้จะถูกเพิกถอนและล้างพ้นเครื่องแม่ข่ายย้อนกลับไม่ได้</p>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full md:w-auto">
            {!showDeleteConfirm ? (
              <button
                onClick={() => { setShowDeleteConfirm(true); setDeleteError(""); }}
                className="w-full sm:w-auto px-5 py-2.5 bg-rose-600 hover:bg-rose-750 text-xs text-white font-bold rounded-xl transition flex items-center justify-center gap-1 cursor-pointer hover:shadow-lg"
              >
                <Trash2 className="h-3.5 w-3.5" />
                ลบรายการย่อย ({selectedIds.length} แถว)
              </button>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
                <input
                  type="password"
                  placeholder="ป้อนรหัสลบ '0000' เพื่อยืนยัน"
                  className="text-slate-900 bg-white border border-slate-350 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none w-full sm:w-48 placeholder-slate-400"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                />
                <div className="flex gap-2 w-full sm:w-auto">
                  <button
                    onClick={handleDeleteSelected}
                    disabled={isDeleting}
                    className="flex-1 sm:flex-initial px-5 py-2 bg-rose-600 hover:bg-rose-700 text-xs text-white font-bold rounded-xl disabled:bg-slate-605 cursor-pointer"
                  >
                    {isDeleting ? "กำลังลบ..." : "ลบพ้นคลังถาวร"}
                  </button>
                  <button
                    onClick={() => { setShowDeleteConfirm(false); setPasscode(""); setDeleteError(""); }}
                    className="flex-1 sm:flex-initial px-5 py-2 bg-slate-700 hover:bg-slate-600 text-xs text-white font-semibold rounded-xl cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Messages */}
      {deleteError && (
        <div className="p-4 bg-rose-50 text-rose-800 text-xs rounded-2xl border border-rose-100 font-semibold animate-pulse">
          ⚠️ {deleteError}
        </div>
      )}
      {deleteSuccess && (
        <div className="p-4 bg-emerald-50/80 text-emerald-800 text-xs rounded-2xl border border-emerald-100 font-semibold animate-fade-in">
          ✓ {deleteSuccess}
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="พิมพ์ค้นหาคัดกรองข้อมูลดิบเชิงลึก (เช่น ช่วงอายุ, เพศสภาพ, กลุ่มตำแหน่งอาชีพ, ระดับคะแนน)..."
          className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-2xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100 bg-white/70 shadow-xs"
          value={searchTerm}
          onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto bg-white rounded-3xl border border-slate-100 shadow-xl shadow-slate-100/40">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <th className="w-10 px-4 py-4 text-left">
                <input
                  type="checkbox"
                  className="rounded border-slate-350 text-indigo-650 h-4 w-4 cursor-pointer"
                  checked={currentPageRecordIds.length > 0 && currentPageRecordIds.every(id => selectedIds.includes(id))}
                  onChange={() => handleSelectAll(currentPageRecordIds)}
                />
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">วันที่คัดกรอง</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">ช่วงอายุ</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">เพศสภาพ</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">อาชีพหลัก</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">โรคประจำตัวเด่น</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">คะแนนคัดกรอง ISI</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">ระดับความรุนแรงปัญหานอน</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-400">ไม่พบข้อมูลตัวอย่างตามข้อกำหนดที่ค้นหา</td>
              </tr>
            ) : (
              paginatedData.map(record => {
                const isSelected = selectedIds.includes(record.id);
                return (
                  <tr key={record.id} className={`hover:bg-slate-50/50 transition-colors ${isSelected ? "bg-indigo-50/30" : ""}`}>
                    <td className="w-10 px-4 py-2">
                      <input
                        type="checkbox"
                        className="rounded border-slate-350 text-indigo-650 h-4 w-4 cursor-pointer"
                        checked={isSelected}
                        onChange={() => handleSelectRow(record.id)}
                      />
                    </td>
                    <td className="px-4 py-2 text-slate-600 text-xs">
                      {new Date(record.timestamp).toLocaleDateString("th-TH")}
                    </td>
                    <td className="px-4 py-2 font-medium">{record.age_group}</td>
                    <td className="px-4 py-2">{record.gender}</td>
                    <td className="px-4 py-2 max-w-[200px] truncate">{record.occupation}</td>
                    <td className="px-4 py-2 max-w-[250px] truncate">
                      {record.chronic_diseases.join(", ") || "ไม่มี"}
                    </td>
                    <td className="px-4 py-2 font-mono font-bold">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${
                        record.isi_score <= 7 ? "bg-emerald-100 text-emerald-700" :
                        record.isi_score <= 14 ? "bg-amber-100 text-amber-700" :
                        record.isi_score <= 21 ? "bg-orange-100 text-orange-700" : "bg-rose-100 text-rose-700"
                      }`}>
                        {record.isi_score}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-xs">{record.severity}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-100">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p-1))}
            disabled={currentPage === 1}
            className="px-3 py-1 border rounded-lg border-slate-205 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4 text-slate-600" />
          </button>
          <span className="text-sm text-slate-500">หน้า {currentPage} จาก {totalPages}</span>
          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))}
            disabled={currentPage === totalPages}
            className="px-3 py-1 border rounded-lg border-slate-205 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4 text-slate-600" />
          </button>
        </div>
      )}
    </div>
  );
}

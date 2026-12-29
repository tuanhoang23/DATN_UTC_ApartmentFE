import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  FileText,
  Download,
  RefreshCw,
  Building2,
  CreditCard,
  Home,
  Users,
  Wrench,
  Sparkles,
  Car,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Printer,
  Calendar,
  CalendarDays,
  Filter,
  RotateCcw,
  ChevronDown,
  FileSpreadsheet,
} from "lucide-react";
import { toast } from "react-toastify";
import buildingApi from "../../api/buildingApi";
import apartmentApi from "../../api/apartmentApi";
import residentApi from "../../api/residentApi";
import invoiceApi from "../../api/invoiceApi";
import maintenanceApi from "../../api/maintenanceApi";
import facilityApi from "../../api/facilityApi";
import vehicleApi, { calculateVehicleMonthlyFee } from "../../api/vehicleApi";
import dashboardApi from "../../api/dashboardApi";

const extractList = (res) => {
  const raw = res?.data;
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.content)) return raw.content;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.data?.content)) return raw.data.content;
  if (Array.isArray(raw?.result)) return raw.result;
  return [];
};

const formatVND = (val) => {
  const num = Number(val || 0);
  return `${num.toLocaleString("vi-VN")} ₫`;
};

const formatCompactVND = (val) => {
  const num = Number(val || 0);
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(2)} Tỷ ₫`;
  if (num >= 1_000_000) {
    const mil = num / 1_000_000;
    return `${mil >= 100 ? Math.round(mil) : mil.toFixed(1)} Tr ₫`;
  }
  return `${num.toLocaleString("vi-VN")} ₫`;
};

const extractInvoicePeriod = (inv) => {
  if (!inv) return { year: null, month: null };
  if (inv.year && inv.month) {
    return { year: Number(inv.year), month: Number(inv.month) };
  }
  if (inv.billingMonth) {
    const bm = String(inv.billingMonth).trim();
    const ymd = bm.match(/^(\d{4})[-/](\d{1,2})/);
    if (ymd) return { year: Number(ymd[1]), month: Number(ymd[2]) };
    const mdy = bm.match(/^(\d{1,2})[-/](\d{4})/);
    if (mdy) return { year: Number(mdy[2]), month: Number(mdy[1]) };
  }
  const dateStr = inv.createdAt || inv.dueDate;
  if (dateStr) {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return { year: d.getFullYear(), month: d.getMonth() + 1 };
    }
  }
  return { year: null, month: null };
};

export default function ReportStatistics() {
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [activeTab, setActiveTab] = useState("finance"); // "finance" | "apartments" | "operations"
  const [filterBuilding, setFilterBuilding] = useState("all");
  const [filterYear, setFilterYear] = useState("all");
  const [filterMonth, setFilterMonth] = useState("all");
  const [financeChartMode, setFinanceChartMode] = useState("paid"); // "paid" | "debt" | "total"

  // Dữ liệu thô từ các module
  const [buildings, setBuildings] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [residents, setResidents] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [requests, setRequests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  const loadAllReportData = useCallback(async () => {
    setLoading(true);
    try {
      const [
        bRes,
        aRes,
        rRes,
        iRes,
        mRes,
        fbRes,
        fRes,
        vRes,
      ] = await Promise.allSettled([
        buildingApi.getAll(),
        apartmentApi.getAll({ page: 0, size: 1000 }),
        residentApi.getAll({ page: 0, size: 1000 }),
        invoiceApi.getAll(),
        maintenanceApi.getAll(),
        facilityApi.getAllBookings(),
        facilityApi.getAll(),
        vehicleApi.getAll({ size: 1000 }),
      ]);

      if (bRes.status === "fulfilled") setBuildings(extractList(bRes.value));
      if (aRes.status === "fulfilled") setApartments(extractList(aRes.value));
      if (rRes.status === "fulfilled") setResidents(extractList(rRes.value));
      if (iRes.status === "fulfilled") setInvoices(extractList(iRes.value));
      if (mRes.status === "fulfilled") setRequests(extractList(mRes.value));
      if (fbRes.status === "fulfilled") setBookings(extractList(fbRes.value));
      if (fRes.status === "fulfilled") setFacilities(extractList(fRes.value));
      if (vRes.status === "fulfilled") setVehicles(extractList(vRes.value));
    } catch (err) {
      console.error("Lỗi tải dữ liệu báo cáo:", err);
      toast.error("Không thể tổng hợp dữ liệu báo cáo thống kê!");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllReportData();
  }, [loadAllReportData]);

  // Map căn hộ theo id & code để suy ra tòa nhà cho hóa đơn/cư dân/xe
  const apartmentMap = useMemo(() => {
    const mapById = new Map();
    const mapByCode = new Map();
    apartments.forEach((apt) => {
      if (apt.id != null) mapById.set(String(apt.id), apt);
      if (apt.apartmentCode) mapByCode.set(String(apt.apartmentCode).toUpperCase(), apt);
    });
    return { mapById, mapByCode };
  }, [apartments]);

  const resolveBuildingInfo = useCallback(
    (item) => {
      if (item?.buildingId != null) {
        const b = buildings.find((x) => String(x.id) === String(item.buildingId));
        if (b) return { buildingId: String(b.id), buildingName: b.name };
      }
      if (item?.buildingName) {
        const b = buildings.find(
          (x) =>
            x.name &&
            String(x.name).trim().toLowerCase() === String(item.buildingName).trim().toLowerCase()
        );
        if (b) return { buildingId: String(b.id), buildingName: b.name };
      }
      const apt =
        (item?.apartmentId != null && apartmentMap.mapById.get(String(item.apartmentId))) ||
        (item?.apartmentCode &&
          apartmentMap.mapByCode.get(String(item.apartmentCode).toUpperCase()));
      if (apt) {
        if (apt.buildingId != null) {
          const b = buildings.find((x) => String(x.id) === String(apt.buildingId));
          if (b) return { buildingId: String(b.id), buildingName: b.name };
        }
        if (apt.buildingName) {
          const b = buildings.find(
            (x) =>
              x.name &&
              String(x.name).trim().toLowerCase() === String(apt.buildingName).trim().toLowerCase()
          );
          if (b) return { buildingId: String(b.id), buildingName: b.name };
          return { buildingId: `name_${apt.buildingName}`, buildingName: apt.buildingName };
        }
      }
      return {
        buildingId: item?.buildingId != null ? String(item.buildingId) : "other",
        buildingName: item?.buildingName || "Khác",
      };
    },
    [buildings, apartmentMap]
  );

  // Kiểm tra điều kiện thời gian (tháng/năm)
  const matchesPeriod = useCallback(
    (dateStr, monthVal, yearVal) => {
      if (filterYear === "all" && filterMonth === "all") return true;
      let y = yearVal != null ? Number(yearVal) : null;
      let m = monthVal != null ? Number(monthVal) : null;

      if ((!y || !m) && dateStr) {
        const d = new Date(dateStr);
        if (!isNaN(d.getTime())) {
          if (!y) y = d.getFullYear();
          if (!m) m = d.getMonth() + 1;
        }
      }
      if (filterYear !== "all" && y !== Number(filterYear)) return false;
      if (filterMonth !== "all" && m !== Number(filterMonth)) return false;
      return true;
    },
    [filterYear, filterMonth]
  );

  // Tập dữ liệu đã lọc theo tòa nhà và kỳ báo cáo
  const filteredData = useMemo(() => {
    const matchBuilding = (item) => {
      if (filterBuilding === "all") return true;
      const { buildingId } = resolveBuildingInfo(item);
      return buildingId === String(filterBuilding);
    };

    const fApartments = apartments.filter(matchBuilding);
    const fResidents = residents.filter(matchBuilding);
    const fVehicles = vehicles.filter(matchBuilding);

    const fInvoices = invoices.filter((inv) => {
      const { year, month } = extractInvoicePeriod(inv);
      return (
        matchBuilding(inv) &&
        matchesPeriod(inv.createdAt || inv.dueDate, month, year)
      );
    });
    const fRequests = requests.filter(
      (req) => matchBuilding(req) && matchesPeriod(req.createdAt, null, null)
    );
    const fBookings = bookings.filter(
      (bk) =>
        matchBuilding(bk) &&
        matchesPeriod(bk.bookingDate || bk.createdAt, null, null)
    );

    return {
      apartments: fApartments,
      residents: fResidents,
      vehicles: fVehicles,
      invoices: fInvoices,
      requests: fRequests,
      bookings: fBookings,
    };
  }, [
    apartments,
    residents,
    vehicles,
    invoices,
    requests,
    bookings,
    filterBuilding,
    resolveBuildingInfo,
    matchesPeriod,
  ]);

  // Tính toán các chỉ số KPI tổng quan
  const kpi = useMemo(() => {
    let totalInvoiced = 0;
    let totalPaid = 0;
    let unpaidCount = 0;
    let overdueCount = 0;

    filteredData.invoices.forEach((inv) => {
      const total = Number(inv.totalAmount || 0);
      const st = String(inv.status || "").toUpperCase();
      let paid = Number(inv.paidAmount || 0);
      if (st === "PAID" && paid === 0) paid = total;
      if (paid > total) paid = total;

      totalInvoiced += total;
      totalPaid += paid;

      if (st !== "PAID") {
        unpaidCount++;
        if (st === "OVERDUE") overdueCount++;
      }
    });

    const totalDebt = Math.max(0, totalInvoiced - totalPaid);
    const collectionRate =
      totalInvoiced > 0 ? Math.round((totalPaid / totalInvoiced) * 100) : 0;

    const totalApts = filteredData.apartments.length;
    const livingApts = filteredData.apartments.filter((a) =>
      ["OCCUPIED", "LIVING", "RENTED", "IN_USE"].includes(
        String(a.status || "").toUpperCase()
      )
    ).length;
    const occupancyRate =
      totalApts > 0 ? Math.round((livingApts / totalApts) * 100) : 0;

    const activeResidents = filteredData.residents.filter(
      (r) => String(r.status || "ACTIVE").toUpperCase() === "ACTIVE"
    ).length;

    const totalReq = filteredData.requests.length;
    const completedReq = filteredData.requests.filter(
      (r) => String(r.status || "").toUpperCase() === "COMPLETED"
    ).length;
    const resolutionRate =
      totalReq > 0 ? Math.round((completedReq / totalReq) * 100) : 100;

    return {
      totalInvoiced,
      totalPaid,
      totalDebt,
      collectionRate,
      unpaidCount,
      overdueCount,
      totalApts,
      livingApts,
      occupancyRate,
      activeResidents,
      totalReq,
      completedReq,
      resolutionRate,
    };
  }, [filteredData]);

  // Thống kê doanh thu theo từng tháng (tối đa 6 tháng có dữ liệu gần nhất)
  const monthlyFinance = useMemo(() => {
    const map = new Map();
    filteredData.invoices.forEach((inv) => {
      const { year: y, month: m } = extractInvoicePeriod(inv);
      if (!y || !m) return;
      const key = `${y}-${String(m).padStart(2, "0")}`;
      const label = `T${m}/${y}`;
      const cur = map.get(key) || { key, label, paid: 0, debt: 0, total: 0 };

      const total = Number(inv.totalAmount || 0);
      const st = String(inv.status || "").toUpperCase();
      let paid = Number(inv.paidAmount || 0);
      if (st === "PAID" && paid === 0) paid = total;
      if (paid > total) paid = total;

      cur.paid += paid;
      cur.debt += Math.max(0, total - paid);
      cur.total += total;
      map.set(key, cur);
    });

    const list = Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
    return list.slice(-8);
  }, [filteredData.invoices]);

  // Thống kê tài chính & căn hộ theo từng Tòa nhà
  const buildingBreakdown = useMemo(() => {
    const map = new Map();
    const ensureRow = (bId, bName) => {
      if (!map.has(bId)) {
        map.set(bId, {
          buildingId: bId,
          buildingName: bName,
          totalApts: 0,
          livingApts: 0,
          emptyApts: 0,
          maintApts: 0,
          residentsCount: 0,
          invoiceCount: 0,
          totalBilled: 0,
          totalPaid: 0,
          totalDebt: 0,
        });
      }
      return map.get(bId);
    };

    buildings.forEach((b) => {
      if (filterBuilding === "all" || String(b.id) === String(filterBuilding)) {
        ensureRow(String(b.id), b.name || `Tòa #${b.id}`);
      }
    });

    filteredData.apartments.forEach((apt) => {
      const { buildingId, buildingName } = resolveBuildingInfo(apt);
      const row = ensureRow(buildingId, buildingName);
      row.totalApts++;
      const st = String(apt.status || "").toUpperCase();
      if (["OCCUPIED", "LIVING", "RENTED", "IN_USE"].includes(st)) {
        row.livingApts++;
      } else if (st === "MAINTENANCE") {
        row.maintApts++;
      } else {
        row.emptyApts++;
      }
    });

    filteredData.residents.forEach((res) => {
      if (String(res.status || "ACTIVE").toUpperCase() !== "ACTIVE") return;
      const { buildingId, buildingName } = resolveBuildingInfo(res);
      const row = ensureRow(buildingId, buildingName);
      row.residentsCount++;
    });

    filteredData.invoices.forEach((inv) => {
      const { buildingId, buildingName } = resolveBuildingInfo(inv);
      const row = ensureRow(buildingId, buildingName);
      const total = Number(inv.totalAmount || 0);
      const st = String(inv.status || "").toUpperCase();
      let paid = Number(inv.paidAmount || 0);
      if (st === "PAID" && paid === 0) paid = total;
      if (paid > total) paid = total;

      row.invoiceCount++;
      row.totalBilled += total;
      row.totalPaid += paid;
      row.totalDebt += Math.max(0, total - paid);
    });

    return Array.from(map.values());
  }, [buildings, filteredData, filterBuilding, resolveBuildingInfo]);

  // Danh sách hóa đơn còn nợ cao nhất
  const topUnpaidInvoices = useMemo(() => {
    return filteredData.invoices
      .filter((inv) => String(inv.status || "").toUpperCase() !== "PAID")
      .map((inv) => {
        const total = Number(inv.totalAmount || 0);
        const paid = Number(inv.paidAmount || 0);
        const remaining = Math.max(0, total - paid);
        return { ...inv, remaining };
      })
      .filter((inv) => inv.remaining > 0)
      .sort((a, b) => b.remaining - a.remaining)
      .slice(0, 10);
  }, [filteredData.invoices]);

  // Thống kê cư dân theo loại cư trú
  const residentBreakdown = useMemo(() => {
    let permanent = 0;
    let temporary = 0;
    let unknown = 0;
    let active = 0;
    let inactive = 0;

    filteredData.residents.forEach((r) => {
      const st = String(r.status || "ACTIVE").toUpperCase();
      if (st === "ACTIVE") active++;
      else inactive++;

      const t = String(r.residenceType || "").toUpperCase();
      if (t === "PERMANENT_RESIDENCE" || t === "PERMANENT" || r.residenceType === "Thường trú") {
        permanent++;
      } else if (t === "TEMPORARY_RESIDENCE" || t === "TEMPORARY" || r.residenceType === "Tạm trú") {
        temporary++;
      } else {
        unknown++;
      }
    });

    return { permanent, temporary, unknown, active, inactive, total: filteredData.residents.length };
  }, [filteredData.residents]);

  // Thống kê Vận hành (Kỹ thuật, Tiện ích, Phương tiện)
  const operationsStats = useMemo(() => {
    const reqByStatus = { PENDING: 0, APPROVED: 0, IN_PROGRESS: 0, COMPLETED: 0, REJECTED: 0 };
    const reqByCategory = {};
    filteredData.requests.forEach((r) => {
      const st = String(r.status || "PENDING").toUpperCase();
      if (reqByStatus[st] !== undefined) reqByStatus[st]++;
      const cat = r.category || "Khác";
      reqByCategory[cat] = (reqByCategory[cat] || 0) + 1;
    });

    const facMap = new Map();
    facilities.forEach((f) => {
      facMap.set(String(f.id), {
        id: f.id,
        name: f.name,
        bookingsCount: 0,
        confirmedCount: 0,
        revenue: 0,
      });
    });
    filteredData.bookings.forEach((b) => {
      const key = String(b.facilityId || b.facilityName || "other");
      const cur = facMap.get(key) || {
        id: key,
        name: b.facilityName || "Tiện ích khác",
        bookingsCount: 0,
        confirmedCount: 0,
        revenue: 0,
      };
      cur.bookingsCount++;
      const st = String(b.status || "").toUpperCase();
      if (st === "CONFIRMED" || st === "APPROVED" || st === "COMPLETED") {
        cur.confirmedCount++;
        cur.revenue += Number(b.totalAmount || 0);
      }
      facMap.set(key, cur);
    });

    const vehicleTypes = {
      CAR: { label: "Xe Ô tô", count: 0, monthlyFee: 0 },
      MOTORBIKE: { label: "Xe máy", count: 0, monthlyFee: 0 },
      ELECTRIC_BIKE: { label: "Xe đạp điện", count: 0, monthlyFee: 0 },
      BICYCLE: { label: "Xe đạp", count: 0, monthlyFee: 0 },
    };
    let activeVehicles = 0;
    filteredData.vehicles.forEach((v) => {
      const vt = String(v.vehicleType || "MOTORBIKE").toUpperCase();
      const fee = calculateVehicleMonthlyFee(vt);
      if (!vehicleTypes[vt]) {
        vehicleTypes[vt] = { label: vt, count: 0, monthlyFee: 0 };
      }
      vehicleTypes[vt].count++;
      if (String(v.status || "").toUpperCase() === "ACTIVE") {
        activeVehicles++;
        vehicleTypes[vt].monthlyFee += fee;
      }
    });

    return {
      reqByStatus,
      reqByCategory: Object.entries(reqByCategory).sort((a, b) => b[1] - a[1]),
      facilityList: Array.from(facMap.values()),
      vehicleList: Object.values(vehicleTypes),
      activeVehicles,
      totalVehicleFee: Object.values(vehicleTypes).reduce((acc, x) => acc + x.monthlyFee, 0),
    };
  }, [filteredData, facilities]);

  // Xuất file Excel (.xlsx) báo cáo tổng hợp theo đúng format xuất báo cáo hóa đơn (Apache POI)
  const handleExportExcel = async () => {
    if (buildingBreakdown.length === 0) {
      toast.warning("Không có dữ liệu để xuất báo cáo!");
      return;
    }

    setExporting(true);
    try {
      const payload = buildingBreakdown.map((b) => {
        const occ = b.totalApts > 0 ? Math.round((b.livingApts / b.totalApts) * 100) : 0;
        const col = b.totalBilled > 0 ? Math.round((b.totalPaid / b.totalBilled) * 100) : 0;
        return {
          buildingName: b.buildingName,
          totalApts: b.totalApts,
          livingApts: b.livingApts,
          emptyApts: b.emptyApts,
          maintApts: b.maintApts,
          occupancyRate: occ,
          residentsCount: b.residentsCount,
          invoiceCount: b.invoiceCount,
          totalBilled: b.totalBilled,
          totalPaid: b.totalPaid,
          totalDebt: b.totalDebt,
          collectionRate: col,
        };
      });

      const res = await dashboardApi.exportExcel(payload);

      if (!res || !res.data) {
        toast.error("Không nhận được dữ liệu file Excel từ máy chủ!");
        return;
      }

      if (
        res.data.type === "application/json" ||
        (res.data.type && res.data.type.includes("json"))
      ) {
        const text = await res.data.text();
        try {
          const errObj = JSON.parse(text);
          toast.error(errObj.message || "Lỗi từ máy chủ khi xuất file Excel!");
        } catch {
          toast.error("Lỗi từ máy chủ khi xuất file Excel!");
        }
        return;
      }

      const blob = new Blob([res.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Bao_Cao_Thong_Ke_${new Date().toISOString().substring(0, 10)}.xlsx`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success("Xuất file Excel báo cáo thống kê thành công!");
    } catch (err) {
      console.error("Lỗi xuất file Excel báo cáo thống kê:", err);
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const errObj = JSON.parse(text);
          toast.error(
            errObj.message || "Không thể xuất file Excel. Vui lòng kiểm tra lại Backend!"
          );
          return;
        } catch {
          // Bỏ qua nếu response lỗi không phải JSON
        }
      }
      toast.error(
        err.response?.data?.message ||
          "Không thể xuất file Excel báo cáo thống kê! Vui lòng kiểm tra Backend đã được restart chưa."
      );
    } finally {
      setExporting(false);
    }
  };

  const maxMonthlyVal = useMemo(() => {
    const max = Math.max(...monthlyFinance.map((m) => Math.max(m.paid, m.debt, m.total)), 1);
    return max;
  }, [monthlyFinance]);

  const maxResidentsPerBuilding = useMemo(() => {
    return Math.max(...buildingBreakdown.map((b) => b.residentsCount), 1);
  }, [buildingBreakdown]);

  const totalResidentsInBreakdown = useMemo(() => {
    return buildingBreakdown.reduce((acc, b) => acc + b.residentsCount, 0);
  }, [buildingBreakdown]);

  const currentYear = new Date().getFullYear();
  const yearOptions = [currentYear, currentYear - 1, currentYear - 2];

  return (
    <div className="management-container">
      {/* ================= BANNER & TIÊU ĐỀ ================= */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Báo Cáo & Thống Kê Tổng Hợp</h1>
          <p className="dash-heading-subtitle">
            Phân tích chuyên sâu doanh thu, công nợ, tỷ lệ lấp đầy căn hộ và hiệu suất vận hành toàn khu chung cư.
          </p>
        </div>
        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={loadAllReportData}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
          </button>
          {/* <button
            type="button"
            className="btn-secondary"
            onClick={() => window.print()}
          >
            <Printer size={14} /> In Báo Cáo
          </button> */}
          <button
            type="button"
            className="btn-secondary"
            onClick={handleExportExcel}
            disabled={exporting}
            style={{
              backgroundColor: "#f0fdf4",
              borderColor: "#86efac",
              color: "#15803d",
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
            title="Xuất báo cáo thống kê tổng hợp ra file Excel (.xlsx)"
          >
            <FileSpreadsheet size={15} className={exporting ? "animate-pulse" : ""} />
            {exporting ? "Đang xuất..." : "Xuất Excel"}
          </button>
        </div>
      </div>

      {/* ================= BỘ LỌC BÁO CÁO & PHẠM VI DỮ LIỆU ================= */}
      <div className="report-filter-bar">
        {/* Nhóm Bộ Lọc */}
        <div className="report-filter-group">
          {/* Dropdown Tòa Nhà */}
          <div className="report-filter-select-wrapper">
            <span className="filter-icon-left">
              <Building2 size={15} />
            </span>
            <select
              className="report-filter-select"
              value={filterBuilding}
              onChange={(e) => setFilterBuilding(e.target.value)}
              style={{ minWidth: 200 }}
            >
              <option value="all">Tất cả tòa nhà ({buildings.length})</option>
              {buildings.map((b) => (
                <option key={b.id} value={String(b.id)}>
                  {b.name}
                </option>
              ))}
            </select>
            <span className="filter-icon-right">
              <ChevronDown size={14} />
            </span>
          </div>

          {/* Dropdown Tháng */}
          <div className="report-filter-select-wrapper">
            <span className="filter-icon-left">
              <Calendar size={15} />
            </span>
            <select
              className="report-filter-select"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              style={{ minWidth: 155 }}
            >
              <option value="all">Tất cả các tháng</option>
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                <option key={m} value={String(m)}>
                  Tháng {m}
                </option>
              ))}
            </select>
            <span className="filter-icon-right">
              <ChevronDown size={14} />
            </span>
          </div>

          {/* Dropdown Năm */}
          <div className="report-filter-select-wrapper">
            <span className="filter-icon-left">
              <CalendarDays size={15} />
            </span>
            <select
              className="report-filter-select"
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
              style={{ minWidth: 150 }}
            >
              <option value="all">Tất cả các năm</option>
              {yearOptions.map((y) => (
                <option key={y} value={String(y)}>
                  Năm {y}
                </option>
              ))}
            </select>
            <span className="filter-icon-right">
              <ChevronDown size={14} />
            </span>
          </div>

          {/* Nút Xóa bộ lọc */}
          {(filterBuilding !== "all" || filterMonth !== "all" || filterYear !== "all") && (
            <button
              type="button"
              className="report-filter-reset-btn"
              onClick={() => {
                setFilterBuilding("all");
                setFilterMonth("all");
                setFilterYear("all");
              }}
            >
              <RotateCcw size={13} />
              <span>Đặt lại</span>
            </button>
          )}
        </div>

        {/* Khối dữ liệu tổng hợp */}
        <div className="report-data-summary">
          <div className="report-summary-badge">
            <span className="pulse-dot" />
            <span>Phạm vi cập nhật:</span>
          </div>

          <div className="report-summary-chips">
            <span className="report-summary-metric">
              <FileText size={13} className="text-stone-400" />
              <strong>{filteredData.invoices.length}</strong> hóa đơn
            </span>

            <span className="report-summary-metric">
              <Home size={13} className="text-stone-400" />
              <strong>{filteredData.apartments.length}</strong> căn hộ
            </span>

            <span className="report-summary-metric">
              <Users size={13} className="text-stone-400" />
              <strong>{filteredData.residents.length}</strong> cư dân
            </span>
          </div>
        </div>
      </div>

      {/* ================= 4 THẺ KPI TỔNG HỢP ================= */}
      <div className="kpi-cards-grid">
        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Doanh Thu Đã Thu</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: "var(--ad-success-bg)",
                color: "var(--ad-success)",
                border: "1px solid var(--ad-success-border)",
              }}
            >
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="kpi-card-number" style={{ color: "var(--ad-success)" }}>
            {formatCompactVND(kpi.totalPaid)}
          </div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500">
              Tỷ lệ thu hồi: <strong className="text-emerald-700">{kpi.collectionRate}%</strong> trên{" "}
              {formatCompactVND(kpi.totalInvoiced)}
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Công Nợ Còn Lại</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: kpi.totalDebt > 0 ? "var(--ad-danger-bg)" : undefined,
                color: kpi.totalDebt > 0 ? "var(--ad-danger)" : undefined,
                border: kpi.totalDebt > 0 ? "1px solid var(--ad-danger-border)" : undefined,
              }}
            >
              <AlertCircle size={18} />
            </div>
          </div>
          <div
            className="kpi-card-number"
            style={{ color: kpi.totalDebt > 0 ? "var(--ad-danger)" : undefined }}
          >
            {formatCompactVND(kpi.totalDebt)}
          </div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500">
              {kpi.unpaidCount} hóa đơn chưa đóng ({kpi.overdueCount} quá hạn)
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Tỷ Lệ Lấp Đầy Căn Hộ</span>
            <div className="kpi-icon-pill">
              <Home size={18} />
            </div>
          </div>
          <div className="kpi-card-number">{kpi.occupancyRate}%</div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500">
              {kpi.livingApts}/{kpi.totalApts} căn đang ở •{" "}
              <strong className="text-stone-800">{kpi.activeResidents}</strong> cư dân
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Xử Lý Sự Cố & Vận Hành</span>
            <div className="kpi-icon-pill">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="kpi-card-number">{kpi.resolutionRate}%</div>
          <div className="kpi-card-meta">
            <span className="text-xs text-stone-500">
              {kpi.completedReq}/{kpi.totalReq} yêu cầu xong • {filteredData.vehicles.length} xe
            </span>
          </div>
        </div>
      </div>

      {/* ================= TABS CHUYÊN SÂU ================= */}
      <div className="table-section-card">
        <div className="facility-nav-wrapper">
          <div className="facility-segmented-tabs">
            <button
              type="button"
              className={`facility-tab-btn ${activeTab === "finance" ? "active" : ""}`}
              onClick={() => setActiveTab("finance")}
            >
              <CreditCard size={15} />
              <span>Tài Chính & Công Nợ</span>
            </button>

            <button
              type="button"
              className={`facility-tab-btn ${activeTab === "apartments" ? "active" : ""}`}
              onClick={() => setActiveTab("apartments")}
            >
              <Users size={15} />
              <span>Căn Hộ & Cư Dân</span>
            </button>

            <button
              type="button"
              className={`facility-tab-btn ${activeTab === "operations" ? "active" : ""}`}
              onClick={() => setActiveTab("operations")}
            >
              <Wrench size={15} />
              <span>Kỹ Thuật, Tiện Ích & Xe</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading-state-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tổng hợp số liệu báo cáo...</span>
          </div>
        ) : activeTab === "finance" ? (
          <div className="p-5 space-y-6">
            {/* Biểu đồ tương tác Doanh Thu & Công Nợ giống Thống Kê Vận Hành */}
            <div className="surface-box">
              <div className="surface-box-header">
                <div className="box-title-group">
                  <h3>Thống Kê Doanh Thu & Công Nợ</h3>
                  <p>Số liệu thu phí quản lý và công nợ tồn đọng theo chu kỳ</p>
                </div>
                <div className="segmented-pill-tabs">
                  <button
                    type="button"
                    className={`seg-tab-btn ${financeChartMode === "paid" ? "active" : ""}`}
                    onClick={() => setFinanceChartMode("paid")}
                  >
                    Doanh Thu Đã Thu
                  </button>
                  <button
                    type="button"
                    className={`seg-tab-btn ${financeChartMode === "debt" ? "active" : ""}`}
                    onClick={() => setFinanceChartMode("debt")}
                  >
                    Công Nợ Còn Nợ
                  </button>
                  <button
                    type="button"
                    className={`seg-tab-btn ${financeChartMode === "total" ? "active" : ""}`}
                    onClick={() => setFinanceChartMode("total")}
                  >
                    Tổng Phải Thu
                  </button>
                </div>
              </div>

              {monthlyFinance.length === 0 ? (
                <div className="py-12 text-center text-xs text-stone-400">
                  Chưa có dữ liệu hóa đơn trong kỳ đã chọn.
                </div>
              ) : (
                (() => {
                  const maxVal = Math.max(
                    ...monthlyFinance.map((m) =>
                      financeChartMode === "paid"
                        ? m.paid
                        : financeChartMode === "debt"
                        ? m.debt
                        : m.total
                    ),
                    100_000
                  );

                  return (
                    <div className="bar-chart-stage">
                      <div className="y-axis-labels">
                        <span>{formatCompactVND(maxVal)}</span>
                        <span>{formatCompactVND(maxVal * 0.75)}</span>
                        <span>{formatCompactVND(maxVal * 0.5)}</span>
                        <span>{formatCompactVND(maxVal * 0.25)}</span>
                        <span>0 ₫</span>
                      </div>

                      <div className="chart-bars-viewport">
                        <div className="chart-grid-line" style={{ top: "0%" }} />
                        <div className="chart-grid-line" style={{ top: "25%" }} />
                        <div className="chart-grid-line" style={{ top: "50%" }} />
                        <div className="chart-grid-line" style={{ top: "75%" }} />

                        {monthlyFinance.map((m, idx) => {
                          const val =
                            financeChartMode === "paid"
                              ? m.paid
                              : financeChartMode === "debt"
                              ? m.debt
                              : m.total;
                          const heightPercent =
                            maxVal > 0 ? Math.min(100, Math.round((val / maxVal) * 100)) : 0;
                          const isLast = idx === monthlyFinance.length - 1;

                          return (
                            <div
                              className={`bar-column-item ${isLast ? "highlight" : ""}`}
                              key={m.key}
                            >
                              <div
                                className="bar-fill-body"
                                style={{
                                  height: `${heightPercent}%`,
                                  ...(financeChartMode === "debt"
                                    ? { backgroundColor: "#ef4444" }
                                    : financeChartMode === "paid"
                                    ? { backgroundColor: "#10b981" }
                                    : {}),
                                }}
                              />
                              <div className="bar-tooltip">
                                {financeChartMode === "paid"
                                  ? `Đã thu: ${formatVND(m.paid)}`
                                  : financeChartMode === "debt"
                                  ? `Còn nợ: ${formatVND(m.debt)}`
                                  : `Tổng phải thu: ${formatVND(m.total)}`}
                                {isLast ? " (Hiện tại)" : ""}
                              </div>
                              <span className="bar-x-label">{m.label}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()
              )}
            </div>

            {/* Bảng tổng hợp doanh thu theo tòa */}
            <div>
              <h3 className="text-sm font-bold text-stone-900 mb-3">
                Chi Tiết Doanh Thu Theo Từng Tòa Nhà
              </h3>
              <div className="data-table-responsive">
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Tòa Nhà</th>
                      <th>Số Hóa Đơn</th>
                      <th>Tổng Phải Thu</th>
                      <th>Đã Thu</th>
                      <th>Còn Nợ</th>
                      <th>Tỷ Lệ Thu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {buildingBreakdown.map((b) => {
                      const rate =
                        b.totalBilled > 0
                          ? Math.round((b.totalPaid / b.totalBilled) * 100)
                          : 0;
                      return (
                        <tr key={b.buildingId}>
                          <td className="font-semibold text-stone-900">{b.buildingName}</td>
                          <td>{b.invoiceCount}</td>
                          <td className="font-mono">{formatVND(b.totalBilled)}</td>
                          <td className="font-mono text-emerald-700 font-semibold">
                            {formatVND(b.totalPaid)}
                          </td>
                          <td className="font-mono text-rose-600 font-semibold">
                            {formatVND(b.totalDebt)}
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <div className="w-24 h-2 bg-stone-200 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-stone-900 rounded-full"
                                  style={{ width: `${rate}%` }}
                                />
                              </div>
                              <span className="text-xs font-mono font-semibold">{rate}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Top hóa đơn còn nợ */}
            <div>
              <h3 className="text-sm font-bold text-stone-900 mb-3">
                Danh Sách Hóa Đơn Còn Nợ Cao Nhất (Top 10)
              </h3>
              {topUnpaidInvoices.length === 0 ? (
                <div className="p-6 text-center text-xs text-stone-500 bg-stone-50 border border-stone-200 rounded-xl">
                  Tất cả hóa đơn trong kỳ lọc đã được thanh toán đầy đủ!
                </div>
              ) : (
                <div className="data-table-responsive">
                  <table className="modern-table">
                    <thead>
                      <tr>
                        <th>Mã Hóa Đơn</th>
                        <th>Căn Hộ</th>
                        <th>Kỳ Thanh Toán</th>
                        <th>Tổng Tiền</th>
                        <th>Còn Nợ</th>
                        <th>Trạng Thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topUnpaidInvoices.map((inv) => (
                        <tr key={inv.id}>
                          <td className="font-mono font-semibold text-stone-800">
                            {inv.invoiceCode || `#INV-${inv.id}`}
                          </td>
                          <td>
                            <span className="apt-badge">{inv.apartmentCode || "N/A"}</span>
                          </td>
                          <td className="text-xs text-stone-600">
                            {(() => {
                              const p = extractInvoicePeriod(inv);
                              return p.month && p.year ? `Tháng ${p.month}/${p.year}` : "--";
                            })()}
                          </td>
                          <td className="font-mono">{formatVND(inv.totalAmount)}</td>
                          <td className="font-mono font-bold text-rose-600">
                            {formatVND(inv.remaining)}
                          </td>
                          <td>
                            <span
                              className={`status-pill ${
                                String(inv.status).toUpperCase() === "OVERDUE"
                                  ? "danger"
                                  : "warning"
                              }`}
                            >
                              {inv.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : activeTab === "apartments" ? (
          <div className="p-5 space-y-7" style={{ marginTop: 10 }}>
            {/* Phân bổ tỷ lệ căn hộ & cư dân giống Cơ Cấu Căn Hộ */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5" style={{ marginTop: 10 }}>
              {/* Box 1: Cơ Cấu Căn Hộ Theo Tòa Nhà */}
              <div className="surface-box">
                <div className="surface-box-header">
                  <div className="box-title-group">
                    <h3>Cơ Cấu Căn Hộ & Tỷ Lệ Lấp Đầy</h3>
                    <p>Tỷ lệ căn hộ đang có cư dân sinh sống theo từng tòa nhà</p>
                  </div>
                </div>

                <div className="occupancy-card-body" style={{ marginTop: 10 }}>
                  <div className="occupancy-hero-stat">
                    <div>
                      <div className="occupancy-hero-number">{kpi.occupancyRate}%</div>
                      <div className="occupancy-hero-sub">Tỷ lệ lấp đầy toàn chung cư</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="text-stone-900 font-bold text-sm">
                        {kpi.livingApts} / {kpi.totalApts} Căn Đang Ở
                      </div>
                      <div className="text-stone-500 text-xs">
                        {kpi.emptyApts} căn trống • {kpi.maintApts} căn bảo trì
                      </div>
                    </div>
                  </div>

                  {buildingBreakdown.length === 0 ? (
                    <div className="py-8 text-center text-xs text-stone-400">
                      Chưa có dữ liệu tòa nhà.
                    </div>
                  ) : (
                    buildingBreakdown.map((b) => {
                      const total = b.totalApts || 0;
                      const occPct = total > 0 ? Math.round((b.livingApts / total) * 100) : 0;
                      return (
                        <div className="breakdown-row" key={b.buildingId}>
                          <div className="breakdown-label-row">
                            <span>{b.buildingName}</span>
                            <span className="breakdown-count font-mono font-bold text-stone-800">
                              {b.livingApts} / {total} Căn ({occPct}%)
                            </span>
                          </div>
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{ width: `${occPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Box 2: Cơ Cấu Phân Bố Dân Cư Theo Tòa Nhà */}
              <div className="surface-box "style={{ marginTop: 10 }}>
                <div className="surface-box-header">
                  <div className="box-title-group">
                    <h3>Cơ Cấu Phân Bố Dân Cư</h3>
                    <p>Số lượng cư dân và tỷ trọng sinh sống tại mỗi tòa nhà</p>
                  </div>
                </div>

                <div className="occupancy-card-body" style={{ marginTop: 10 }}>
                  <div className="occupancy-hero-stat">
                    <div>
                      <div className="occupancy-hero-number">{totalResidentsInBreakdown}</div>
                      <div className="occupancy-hero-sub">Tổng cư dân sinh sống toàn khu</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="text-stone-900 font-bold text-sm">
                        {buildingBreakdown.length} Tòa Nhà Đang Quản Lý
                      </div>
                      <div className="text-stone-500 text-xs">
                        {kpi.activeResidents} cư dân có hồ sơ đang ở
                      </div>
                    </div>
                  </div>

                  {buildingBreakdown.length === 0 ? (
                    <div className="py-8 text-center text-xs text-stone-400">
                      Chưa có dữ liệu cư dân.
                    </div>
                  ) : (
                    buildingBreakdown.map((b) => {
                      const sharePct =
                        totalResidentsInBreakdown > 0
                          ? Math.round((b.residentsCount / totalResidentsInBreakdown) * 100)
                          : 0;
                      return (
                        <div className="breakdown-row" key={b.buildingId}>
                          <div className="breakdown-label-row">
                            <span>{b.buildingName}</span>
                            <span className="breakdown-count font-mono font-bold text-stone-800">
                              {b.residentsCount} Cư dân ({sharePct}%)
                            </span>
                          </div>
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{ width: `${sharePct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5" >
            {/* Bảng thống kê chi tiết căn hộ theo tòa */}
              <div style={{ marginTop: 10 }}>
                <h3 className="text-sm font-bold text-stone-900 mb-3">
                  Bảng Chi Tiết Tỷ Lệ Lấp Đầy & Dân Số Theo Tòa Nhà
                </h3>
                <div className="data-table-responsive">
                  <table className="modern-table">
                    <thead>
                      <tr>
                        <th>Tòa Nhà</th>
                        <th>Tổng Căn Hộ</th>
                        <th>Đang Ở</th>
                        <th>Còn Trống</th>
                        <th>Bảo Trì</th>
                        <th>Số Cư Dân</th>
                        <th>Tỷ Lệ Lấp Đầy</th>
                      </tr>
                    </thead>
                    <tbody>
                      {buildingBreakdown.map((b) => {
                        const occ =
                          b.totalApts > 0 ? Math.round((b.livingApts / b.totalApts) * 100) : 0;
                        return (
                          <tr key={b.buildingId}>
                            <td className="font-semibold text-stone-900">{b.buildingName}</td>
                            <td className="font-semibold">{b.totalApts}</td>
                            <td className="text-emerald-700 font-semibold">{b.livingApts}</td>
                            <td className="text-stone-600">{b.emptyApts}</td>
                            <td className="text-amber-600">{b.maintApts}</td>
                            <td className="font-semibold">{b.residentsCount}</td>
                            <td>
                              <div className="flex items-center gap-2">
                                <div className="w-24 h-2 bg-stone-200 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-emerald-600 rounded-full"
                                    style={{ width: `${occ}%` }}
                                  />
                                </div>
                                <span className="text-xs font-mono font-semibold">{occ}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Cơ cấu loại hình cư trú & Trạng thái hoạt động giống Cơ Cấu Căn Hộ */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5" style={{ marginTop: 10 }}>
                {/* Box 1: Cơ Cấu Loại Hình Cư Trú */}
                <div className="surface-box">
                  <div className="surface-box-header">
                    <div className="box-title-group">
                      <h3>Cơ Cấu Loại Hình Cư Trú</h3>
                      <p>Phân loại tình trạng cư trú thường trú, tạm trú và hồ sơ cập nhật</p>
                    </div>
                  </div>

                  <div className="occupancy-card-body" style={{ marginTop: 10 }}>
                    <div className="occupancy-hero-stat">
                      <div>
                        <div className="occupancy-hero-number">{residentBreakdown.total}</div>
                        <div className="occupancy-hero-sub">Tổng hồ sơ cư dân</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div className="text-stone-900 font-bold text-sm">
                          {residentBreakdown.permanent} Thường Trú (
                          {residentBreakdown.total > 0
                            ? Math.round((residentBreakdown.permanent / residentBreakdown.total) * 100)
                            : 0}
                          %)
                        </div>
                        <div className="text-stone-500 text-xs">
                          {residentBreakdown.temporary} tạm trú • {residentBreakdown.unknown} chưa phân loại
                        </div>
                      </div>
                    </div>

                    {[
                      { label: "Thường trú", count: residentBreakdown.permanent, color: "#0a0a0a" },
                      { label: "Tạm trú", count: residentBreakdown.temporary, color: "#2563eb" },
                      { label: "Chưa xác định", count: residentBreakdown.unknown, color: "#94a3b8" },
                    ].map((row) => {
                      const pct =
                        residentBreakdown.total > 0
                          ? Math.round((row.count / residentBreakdown.total) * 100)
                          : 0;
                      return (
                        <div className="breakdown-row" key={row.label}>
                          <div className="breakdown-label-row">
                            <span>{row.label}</span>
                            <span className="breakdown-count font-mono font-bold text-stone-800">
                              {row.count} Hồ sơ ({pct}%)
                            </span>
                          </div>
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{ width: `${pct}%`, backgroundColor: row.color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Box 2: Trạng Thái Hoạt Động Cư Dân */}
                <div className="surface-box" style={{ marginTop: 10 }}>
                  <div className="surface-box-header">
                    <div className="box-title-group">
                      <h3>Trạng Thái Hoạt Động Cư Dân</h3>
                      <p>Tỷ lệ cư dân đang sinh sống thực tế so với ngừng hoạt động</p>
                    </div>
                  </div>

                  <div className="occupancy-card-body" style={{ marginTop: 10 }}>
                    <div className="occupancy-hero-stat">
                      <div>
                        <div className="occupancy-hero-number">
                          {residentBreakdown.total > 0
                            ? Math.round((residentBreakdown.active / residentBreakdown.total) * 100)
                            : 0}
                          %
                        </div>
                        <div className="occupancy-hero-sub">Tỷ lệ cư dân đang sinh sống (Active)</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div className="text-stone-900 font-bold text-sm">
                          {residentBreakdown.active} / {residentBreakdown.total} Cư Dân
                        </div>
                        <div className="text-stone-500 text-xs">
                          {residentBreakdown.inactive} hồ sơ đã chuyển đi hoặc ngừng hoạt động
                        </div>
                      </div>
                    </div>

                    {[
                      { label: "Đang sinh sống (Active)", count: residentBreakdown.active, color: "#10b981" },
                      { label: "Ngừng hoạt động / Đã chuyển đi", count: residentBreakdown.inactive, color: "#ef4444" },
                    ].map((row) => {
                      const pct =
                        residentBreakdown.total > 0
                          ? Math.round((row.count / residentBreakdown.total) * 100)
                          : 0;
                      return (
                        <div className="breakdown-row" key={row.label}>
                          <div className="breakdown-label-row">
                            <span>{row.label}</span>
                            <span className="breakdown-count font-mono font-bold text-stone-800">
                              {row.count} Cư dân ({pct}%)
                            </span>
                          </div>
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{ width: `${pct}%`, backgroundColor: row.color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Hàng 1: Yêu Cầu Kỹ Thuật & Phương Tiện Bãi Xe */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Box 1: Yêu Cầu Kỹ Thuật Theo Trạng Thái */}
              <div className="surface-box">
                <div className="surface-box-header">
                  <div className="box-title-group">
                    <h3>Yêu Cầu Kỹ Thuật Theo Trạng Thái</h3>
                    <p>Theo dõi tiến độ tiếp nhận, xử lý phản ánh kỹ thuật từ cư dân</p>
                  </div>
                </div>

                <div className="occupancy-card-body" style={{ marginTop: 10 }}>
                  <div className="occupancy-hero-stat">
                    <div>
                      <div className="occupancy-hero-number">
                        {filteredData.requests.length > 0
                          ? Math.round(
                              ((operationsStats.reqByStatus["COMPLETED"] || 0) /
                                filteredData.requests.length) *
                                100
                            )
                          : 0}
                        %
                      </div>
                      <div className="occupancy-hero-sub">Tỷ lệ hoàn thành sự cố</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="text-stone-900 font-bold text-sm">
                        {operationsStats.reqByStatus["COMPLETED"] || 0} / {filteredData.requests.length} Yêu Cầu
                      </div>
                      <div className="text-stone-500 text-xs">
                        {(operationsStats.reqByStatus["PENDING"] || 0) +
                          (operationsStats.reqByStatus["IN_PROGRESS"] || 0) +
                          (operationsStats.reqByStatus["APPROVED"] || 0)}{" "}
                        đơn đang trong quy trình xử lý
                      </div>
                    </div>
                  </div>

                  {[
                    {
                      key: "COMPLETED",
                      label: "Đã hoàn thành",
                      pill: "success",
                      color: "#10b981",
                      count: operationsStats.reqByStatus["COMPLETED"] || 0,
                    },
                    {
                      key: "PENDING",
                      label: "Chờ tiếp nhận",
                      pill: "warning",
                      color: "#f59e0b",
                      count: operationsStats.reqByStatus["PENDING"] || 0,
                    },
                    {
                      key: "IN_PROGRESS",
                      label: "Đang xử lý",
                      pill: "purple",
                      color: "#8b5cf6",
                      count: operationsStats.reqByStatus["IN_PROGRESS"] || 0,
                    },
                    {
                      key: "APPROVED",
                      label: "Đã tiếp nhận",
                      pill: "info",
                      color: "#0ea5e9",
                      count: operationsStats.reqByStatus["APPROVED"] || 0,
                    },
                    {
                      key: "REJECTED",
                      label: "Đã từ chối",
                      pill: "danger",
                      color: "#ef4444",
                      count: operationsStats.reqByStatus["REJECTED"] || 0,
                    },
                  ].map((item) => {
                    const pct =
                      filteredData.requests.length > 0
                        ? Math.round((item.count / filteredData.requests.length) * 100)
                        : 0;
                    return (
                      <div className="breakdown-row" key={item.key}>
                        <div className="breakdown-label-row">
                          <span className="flex items-center gap-2">
                            <span className={`status-pill ${item.pill}`}>{item.label}</span>
                          </span>
                          <span className="breakdown-count font-mono font-bold text-stone-800">
                            {item.count} đơn ({pct}%)
                          </span>
                        </div>
                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{ width: `${pct}%`, backgroundColor: item.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Box 2: Phương Tiện & Dự Kiến Phí Bãi Xe */}
              <div className="surface-box" style={{ marginTop: 10 }}>
                <div className="surface-box-header">
                  <div className="box-title-group">
                    <h3>Phương Tiện & Dự Kiến Phí Bãi Xe</h3>
                    <p>Số lượng xe hoạt động ({operationsStats.activeVehicles} xe) và nguồn thu định kỳ</p>
                  </div>
                </div>

                <div className="occupancy-card-body" style={{ marginTop: 10 }}>
                  <div className="occupancy-hero-stat">
                    <div>
                      <div className="occupancy-hero-number" style={{ fontSize: "24px", letterSpacing: "-0.5px" }}>
                        {formatCompactVND(operationsStats.totalVehicleFee)}
                      </div>
                      <div className="occupancy-hero-sub">Tổng phí giữ xe dự kiến / tháng</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="text-stone-900 font-bold text-sm">
                        {operationsStats.activeVehicles} Xe Đang Hoạt Động
                      </div>
                      <div className="text-stone-500 text-xs">
                        Đã đăng ký trong hệ thống bãi đỗ
                      </div>
                    </div>
                  </div>

                  {(() => {
                    const totalVehiclesCount = operationsStats.vehicleList.reduce(
                      (acc, x) => acc + x.count,
                      0
                    );
                    const vehicleColors = {
                      "Xe Ô tô": "#3b82f6",
                      "Xe máy": "#10b981",
                      "Xe đạp điện": "#f59e0b",
                      "Xe đạp": "#8b5cf6",
                    };
                    return operationsStats.vehicleList.map((v) => {
                      const pct =
                        totalVehiclesCount > 0
                          ? Math.round((v.count / totalVehiclesCount) * 100)
                          : 0;
                      const color = vehicleColors[v.label] || "#64748b";
                      return (
                        <div className="breakdown-row" key={v.label}>
                          <div className="breakdown-label-row">
                            <span className="flex items-center gap-2">
                              <span className="font-semibold text-stone-800">{v.label}</span>
                              <span className="text-[11px] font-medium text-stone-500 bg-stone-100 px-2 py-0.5 rounded-md">
                                {v.count} xe ({pct}%)
                              </span>
                            </span>
                            <span className="breakdown-count font-mono font-bold text-stone-900">
                              {formatVND(v.monthlyFee)}{" "}
                              <span className="font-sans font-normal text-stone-500 text-[11px]">/ tháng</span>
                            </span>
                          </div>
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{ width: `${pct}%`, backgroundColor: color }}
                            />
                          </div>
                        </div>
                      );
                    });
                  })()}

                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-stone-200/80">
                    <span className="text-xs font-semibold text-stone-600">
                      Tổng phí gửi xe dự kiến / tháng:
                    </span>
                    <span className="font-mono text-base font-bold text-emerald-700">
                      {formatVND(operationsStats.totalVehicleFee)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Hàng 2: Thống kê đặt tiện ích */}
            <div className="surface-box "style={{ marginTop: 10 }}>
              <div className="surface-box-header">
                <div className="box-title-group">
                  <h3>Hiệu Suất Sử Dụng & Doanh Thu Tiện Ích Nội Khu</h3>
                  <p>Theo dõi lượt đặt chỗ và nguồn thu từ các tiện ích (Hồ bơi, BBQ, Gym, Tennis...)</p>
                </div>
              </div>
              <div className="data-table-responsive" style={{ marginTop: 10 }}>
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Tên Tiện Ích</th>
                      <th>Tổng Lượt Đặt</th>
                      <th>Lượt Hợp Lệ / Đã Duyệt</th>
                      <th>Doanh Thu Tạm Tính</th>
                    </tr>
                  </thead>
                  <tbody>
                    {operationsStats.facilityList.map((f) => (
                      <tr key={f.id}>
                        <td className="font-semibold text-stone-900">{f.name}</td>
                        <td>{f.bookingsCount}</td>
                        <td className="text-emerald-700 font-semibold">{f.confirmedCount}</td>
                        <td className="font-mono font-semibold text-stone-900">
                          {formatVND(f.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

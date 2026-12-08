import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Users,
  Home,
  Search,
  RefreshCw,
  Phone,
  Building2,
  Info,
  Copy,
  Check
} from "lucide-react";
import residentApi from "../../api/residentApi";
import apartmentApi from "../../api/apartmentApi";
import ApartmentPagination from "../../components/common/Pagination";
import { toast } from "react-toastify";

export default function SecurityDirectory() {
  const [activeTab, setActiveTab] = useState("RESIDENTS"); // "RESIDENTS" | "APARTMENTS"
  const [residents, setResidents] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [copiedPhone, setCopiedPhone] = useState(null);

  const fetchDirectory = useCallback(async () => {
    setLoading(true);
    try {
      const [resRes, aptRes] = await Promise.allSettled([
        residentApi.getAll({ page: 0, size: 500, status: "ACTIVE" }),
        apartmentApi.getAll({ page: 0, size: 500 }),
      ]);

      if (resRes.status === "fulfilled") {
        const raw = resRes.value?.data;
        const list = Array.isArray(raw) ? raw : raw?.content || raw?.data || [];
        setResidents(list);
      }

      if (aptRes.status === "fulfilled") {
        const raw = aptRes.value?.data;
        const list = Array.isArray(raw) ? raw : raw?.content || raw?.data || [];
        setApartments(list);
      }
    } catch (err) {
      console.error("Lỗi tải danh bạ căn hộ & cư dân:", err);
      toast.error("Không thể tải danh bạ liên hệ!");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDirectory();
  }, [fetchDirectory]);

  useEffect(() => {
    setCurrentPage(0);
  }, [activeTab, searchTerm]);

  const handleCopyPhone = (phone, id) => {
    if (!phone) return;
    navigator.clipboard.writeText(phone);
    setCopiedPhone(id);
    toast.success(`Đã sao chép SĐT: ${phone}`);
    setTimeout(() => setCopiedPhone(null), 1800);
  };

  const normalizeText = (val) =>
    String(val || "")
      .trim()
      .toLowerCase();

  const enrichedResidents = useMemo(() => {
    const aptById = new Map();
    const aptByCode = new Map();
    apartments.forEach((a) => {
      if (a.id != null) aptById.set(String(a.id), a);
      if (a.apartmentCode) aptByCode.set(normalizeText(a.apartmentCode), a);
    });

    return residents.map((r) => {
      const matchedApt =
        (r.apartmentId != null ? aptById.get(String(r.apartmentId)) : null) ||
        (r.apartmentCode ? aptByCode.get(normalizeText(r.apartmentCode)) : null);
      return {
        ...r,
        buildingName: r.buildingName || matchedApt?.buildingName || "",
      };
    });
  }, [residents, apartments]);

  const enrichedApartments = useMemo(() => {
    return apartments.map((a) => {
      const directPhone = a.ownerPhone || a.phone;
      if (directPhone) {
        return { ...a, contactPhone: directPhone };
      }

      const aptCodeKey = normalizeText(a.apartmentCode);
      const ownerNameKey = normalizeText(a.ownerName || a.residentName);

      const sameAptResidents = residents.filter((r) => {
        const matchId = a.id != null && r.apartmentId != null && String(r.apartmentId) === String(a.id);
        const matchCode = aptCodeKey && normalizeText(r.apartmentCode) === aptCodeKey;
        return (matchId || matchCode) && Boolean(r.phone);
      });

      const exactOwnerInApt = ownerNameKey
        ? sameAptResidents.find((r) => normalizeText(r.fullName) === ownerNameKey)
        : null;
      const headInApt = sameAptResidents.find((r) => r.isHead);
      const ownerByNameGlobal = ownerNameKey
        ? residents.find((r) => normalizeText(r.fullName) === ownerNameKey && Boolean(r.phone))
        : null;

      const resolvedPhone =
        exactOwnerInApt?.phone ||
        ownerByNameGlobal?.phone ||
        headInApt?.phone ||
        sameAptResidents[0]?.phone ||
        "";

      return { ...a, contactPhone: resolvedPhone };
    });
  }, [apartments, residents]);

  const filteredResidents = useMemo(() => {
    const kw = searchTerm.trim().toLowerCase();
    if (!kw) return enrichedResidents;
    return enrichedResidents.filter((r) => {
      const name = String(r.fullName || "").toLowerCase();
      const phone = String(r.phone || "").toLowerCase();
      const apt = String(r.apartmentCode || "").toLowerCase();
      const bld = String(r.buildingName || "").toLowerCase();
      return name.includes(kw) || phone.includes(kw) || apt.includes(kw) || bld.includes(kw);
    });
  }, [enrichedResidents, searchTerm]);

  const filteredApartments = useMemo(() => {
    const kw = searchTerm.trim().toLowerCase();
    if (!kw) return enrichedApartments;
    return enrichedApartments.filter((a) => {
      const code = String(a.apartmentCode || "").toLowerCase();
      const bld = String(a.buildingName || "").toLowerCase();
      const owner = String(a.ownerName || a.residentName || "").toLowerCase();
      const phone = String(a.contactPhone || a.ownerPhone || a.phone || "").toLowerCase();
      return code.includes(kw) || bld.includes(kw) || owner.includes(kw) || phone.includes(kw);
    });
  }, [enrichedApartments, searchTerm]);

  const currentList = activeTab === "RESIDENTS" ? filteredResidents : filteredApartments;
  const totalPages = Math.ceil(currentList.length / pageSize);
  const paginatedList = useMemo(() => {
    const start = currentPage * pageSize;
    return currentList.slice(start, start + pageSize);
  }, [currentList, currentPage, pageSize]);

  const renderResidenceBadge = (type) => {
    const upper = String(type || "").trim().toUpperCase();
    switch (upper) {
      case "PERMANENT_RESIDENCE":
      case "PERMANENT":
        return <span className="status-pill success">Thường trú</span>;
      case "TEMPORARY_RESIDENCE":
      case "TEMPORARY":
        return <span className="status-pill info">Tạm trú</span>;
      case "TEMPORARY_ABSENCE":
        return <span className="status-pill warning">Tạm vắng</span>;
      case "OWNER":
        return <span className="status-pill success">Chủ hộ</span>;
      case "TENANT":
        return <span className="status-pill info">Người thuê</span>;
      case "FAMILY_MEMBER":
      case "MEMBER":
        return <span className="status-pill">Thành viên</span>;
      case "UNKNOWN":
      case "":
        return <span className="status-pill">Chưa xác định</span>;
      default:
        return <span className="status-pill">{type}</span>;
    }
  };

  const renderApartmentStatus = (status) => {
    const upper = String(status || "").trim().toUpperCase();
    switch (upper) {
      case "OWNER_OCCUPIED":
        return <span className="status-pill success">Chủ đang ở</span>;
      case "OWNER_NOT_OCCUPIED":
        return <span className="status-pill warning">Đã mua chưa ở</span>;
      case "OCCUPIED":
        return <span className="status-pill success">Đang có người ở</span>;
      case "RENTED":
        return <span className="status-pill info">Đang cho thuê</span>;
      case "AVAILABLE":
        return <span className="status-pill">Căn hộ trống</span>;
      case "MAINTENANCE":
        return <span className="status-pill warning">Đang bảo trì</span>;
      default:
        return <span className="status-pill">{status || "--"}</span>;
    }
  };

  return (
    <div className="management-container">
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Danh Bạ Căn Hộ & Liên Hệ Cư Dân</h1>
          <p className="dash-heading-subtitle">
            Tra cứu nhanh thông tin liên hệ chủ hộ khi có bưu phẩm, giao hàng, khách đột xuất hoặc xử lý sự cố khẩn cấp.
          </p>
        </div>
        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={fetchDirectory}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
          </button>
        </div>
      </div>

      {/* Ghi chú bảo mật */}
      <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-900">
        <Info size={16} className="shrink-0 text-blue-600" />
        <span>
          <strong>Chế độ tra cứu bảo mật:</strong> Bộ phận An ninh chỉ xem được mã căn hộ, tên và SĐT liên hệ khẩn cấp (chỉ đọc). Thông tin CCCD, hợp đồng và tài chính cá nhân được ẩn hoàn toàn.
        </span>
      </div>

      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="segmented-pill-tabs">
            <button
              type="button"
              className={`seg-tab-btn flex items-center gap-1.5 ${activeTab === "RESIDENTS" ? "active" : ""}`}
              onClick={() => setActiveTab("RESIDENTS")}
            >
              <Users size={13} /> Danh bạ Cư dân ({residents.length})
            </button>
            <button
              type="button"
              className={`seg-tab-btn flex items-center gap-1.5 ${activeTab === "APARTMENTS" ? "active" : ""}`}
              onClick={() => setActiveTab("APARTMENTS")}
            >
              <Home size={13} /> Danh sách Căn hộ ({apartments.length})
            </button>
          </div>

          <div className="table-search-input" style={{ width: 280 }}>
            <Search size={14} className="text-stone-400 shrink-0" />
            <input
              type="text"
              placeholder={
                activeTab === "RESIDENTS"
                  ? "Tìm tên cư dân, SĐT, mã căn hộ..."
                  : "Tìm mã căn hộ, tòa nhà, chủ hộ..."
              }
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Tìm kiếm trong danh bạ"
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải danh bạ liên hệ...</span>
          </div>
        ) : paginatedList.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon-shield">
              <Users size={26} />
            </div>
            <div className="empty-state-title">Không tìm thấy thông tin phù hợp</div>
            <p className="empty-state-desc">
              Thử kiểm tra lại tên cư dân, số điện thoại hoặc mã căn hộ cần tra cứu.
            </p>
          </div>
        ) : (
          <div className="data-table-responsive">
            {activeTab === "RESIDENTS" ? (
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Họ Và Tên Cư Dân</th>
                    <th>Căn Hộ</th>
                    <th>Tòa Nhà</th>
                    <th>Vai Trò Cư Trú</th>
                    <th style={{ textAlign: "right" }}>Số Điện Thoại Liên Hệ</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedList.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <span className="resident-name-title">{r.fullName || "---"}</span>
                      </td>
                      <td>
                        <span className="apt-badge">{r.apartmentCode || "---"}</span>
                      </td>
                      <td className="text-stone-600">{r.buildingName || "---"}</td>
                      <td>{renderResidenceBadge(r.residenceType)}</td>
                      <td style={{ textAlign: "right" }}>
                        {r.phone ? (
                          <button
                            type="button"
                            onClick={() => handleCopyPhone(r.phone, `res-${r.id}`)}
                            className="btn-secondary inline-flex items-center gap-1.5 font-mono tabular-nums"
                            style={{ padding: "5px 10px", fontSize: 12 }}
                            title="Bấm để sao chép số điện thoại"
                          >
                            <Phone size={12} className="text-emerald-700" />
                            <span>{r.phone}</span>
                            {copiedPhone === `res-${r.id}` ? (
                              <Check size={12} className="text-emerald-600" />
                            ) : (
                              <Copy size={12} className="text-stone-400" />
                            )}
                          </button>
                        ) : (
                          <span className="resident-sub-info italic">Chưa có SĐT</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Mã Căn Hộ</th>
                    <th>Tòa Nhà & Tầng</th>
                    <th>Chủ Hộ / Đại Diện</th>
                    <th>Tình Trạng</th>
                    <th style={{ textAlign: "right" }}>SĐT Liên Hệ</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedList.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <span className="apt-badge">{a.apartmentCode}</span>
                      </td>
                      <td>
                        <div className="font-medium text-stone-800 inline-flex items-center gap-1.5">
                          <Building2 size={13} className="text-stone-400" />
                          {a.buildingName || "---"}
                        </div>
                        <span className="resident-sub-info block">Tầng {a.floorNumber || "--"}</span>
                      </td>
                      <td>
                        <span className="resident-name-title">
                          {a.ownerName || a.residentName || "Chưa có chủ hộ"}
                        </span>
                      </td>
                      <td>{renderApartmentStatus(a.status)}</td>
                      <td style={{ textAlign: "right" }}>
                        {a.contactPhone ? (
                          <button
                            type="button"
                            onClick={() => handleCopyPhone(a.contactPhone, `apt-${a.id}`)}
                            className="btn-secondary inline-flex items-center gap-1.5 font-mono tabular-nums"
                            style={{ padding: "5px 10px", fontSize: 12 }}
                            title="Bấm để sao chép số điện thoại"
                          >
                            <Phone size={12} className="text-emerald-700" />
                            <span>{a.contactPhone}</span>
                            {copiedPhone === `apt-${a.id}` ? (
                              <Check size={12} className="text-emerald-600" />
                            ) : (
                              <Copy size={12} className="text-stone-400" />
                            )}
                          </button>
                        ) : (
                          <span className="resident-sub-info italic">Chưa có SĐT</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {currentList.length > 0 && (
          <ApartmentPagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={currentList.length}
            pageSize={pageSize}
            loading={loading}
            setCurrentPage={setCurrentPage}
            setPageSize={(size) => {
              setPageSize(size);
              setCurrentPage(0);
            }}
          />
        )}
      </div>
    </div>
  );
}

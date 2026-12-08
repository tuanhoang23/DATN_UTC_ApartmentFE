import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  QrCode,
  UserPlus,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  ShieldCheck,
  Copy,
  Check,
  Info,
  Plus
} from "lucide-react";
import guestPassApi from "../../api/guestPassApi";
import RegisterVisitorModal from "./RegisterVisitorModal";
import VisitorQrPassModal from "./VisitorQrPassModal";
import ConfirmModal from "../common/ConfirmModal";
import { toast } from "react-toastify";

export default function ResidentVisitorList({
  apartmentCode = "A-1204",
  residentName = "Cư dân",
  buildingName = "Smart Apartment",
  canManage = true,
}) {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("ALL"); // ALL | REGISTERED | CHECKED_IN | HISTORY
  const [copiedId, setCopiedId] = useState(null);
  const [copiedCodeId, setCopiedCodeId] = useState(null);

  // Modals
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [selectedPassForQr, setSelectedPassForQr] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const fetchMyRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await guestPassApi.getMyRegistrations();
      const raw = res?.data;
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
        ? raw.data
        : raw?.content || [];
      setRegistrations(list);
    } catch (err) {
      console.error("Lỗi tải danh sách khách đến thăm:", err);
      toast.error("Không thể tải danh sách khách đến thăm!");
      setRegistrations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyRegistrations();
  }, [fetchMyRegistrations]);

  const isWaitingStatus = (status) =>
    status === "REGISTERED" || status === "APPROVED" || status === "PENDING";

  const summary = useMemo(() => {
    const list = Array.isArray(registrations) ? registrations : [];
    const total = list.length;
    const checkedIn = list.filter((r) => r.status === "CHECKED_IN").length;
    const pending = list.filter((r) => isWaitingStatus(r.status)).length;
    const checkedOut = list.filter((r) => r.status === "CHECKED_OUT").length;
    const history = list.filter(
      (r) => r.status === "CHECKED_OUT" || r.status === "CANCELLED"
    ).length;
    return { total, checkedIn, pending, checkedOut, history };
  }, [registrations]);

  const handleCreateSubmit = async (payload) => {
    setSubmitting(true);
    try {
      const res = await guestPassApi.create(payload);
      const createdPass = res?.data?.data || res?.data;
      toast.success(`Đã cấp thẻ QR cho khách "${payload.visitorName}" thành công!`);
      setShowRegisterModal(false);
      await fetchMyRegistrations();

      if (createdPass) {
        setSelectedPassForQr(createdPass);
      }
    } catch (err) {
      console.error("Lỗi tạo thẻ khách:", err);
      toast.error(err.response?.data?.message || "Không thể tạo đăng ký khách!");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRegistration = (id, visitorName) => {
    setCancelTarget({ id, visitorName });
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await guestPassApi.cancel(cancelTarget.id);
      toast.success(`Đã hủy vé của khách "${cancelTarget.visitorName}"!`);
      setCancelTarget(null);
      fetchMyRegistrations();
    } catch (err) {
      console.error("Lỗi hủy đăng ký:", err);
      toast.error(err.response?.data?.message || "Không thể hủy đăng ký!");
    } finally {
      setCancelling(false);
    }
  };

  const handleQuickCopyInvite = (item) => {
    const visitDate = item.visitDate
      ? new Date(item.visitDate).toLocaleDateString("vi-VN")
      : "Hôm nay";
    const inT = item.expectedCheckIn
      ? new Date(item.expectedCheckIn).toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "08:30";
    const outT = item.expectedCheckOut
      ? new Date(item.expectedCheckOut).toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "18:00";

    const msg = `[SMART APARTMENT] THẺ KHÁCH ĐIỆN TỬ
Kính mời: ${item.visitorName || "Quý khách"}
Đến thăm: Căn hộ ${item.apartmentCode || apartmentCode} (${item.buildingName || buildingName})
Thời gian: ${visitDate} (${inT} - ${outT})
MÃ VÀO CỬA: ${item.accessCode}
* Vui lòng xuất trình mã này cho Bảo vệ tại sảnh để vào tòa nhà.`;

    navigator.clipboard.writeText(msg);
    setCopiedId(item.id);
    toast.success(`Đã sao chép lời mời kèm mã ${item.accessCode} để gửi Zalo!`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleQuickCopyCode = (item) => {
    if (!item?.accessCode) return;
    navigator.clipboard.writeText(item.accessCode);
    setCopiedCodeId(item.id);
    toast.success(`Đã sao chép mã vé: ${item.accessCode}`);
    setTimeout(() => setCopiedCodeId(null), 1800);
  };

  const filteredList = useMemo(() => {
    let list = Array.isArray(registrations) ? [...registrations] : [];

    if (activeTab === "REGISTERED") {
      list = list.filter((r) => isWaitingStatus(r.status));
    } else if (activeTab === "CHECKED_IN") {
      list = list.filter((r) => r.status === "CHECKED_IN");
    } else if (activeTab === "HISTORY") {
      list = list.filter((r) => r.status === "CHECKED_OUT" || r.status === "CANCELLED");
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      list = list.filter(
        (r) =>
          (r.visitorName && r.visitorName.toLowerCase().includes(term)) ||
          (r.visitorPhone && r.visitorPhone.includes(term)) ||
          (r.accessCode && r.accessCode.toLowerCase().includes(term)) ||
          (r.note && r.note.toLowerCase().includes(term))
      );
    }

    return list;
  }, [registrations, activeTab, searchTerm]);

  const renderStatusBadge = (status) => {
    switch (status) {
      case "REGISTERED":
      case "APPROVED":
      case "PENDING":
        return (
          <span className="status-pill info">
            <Clock size={11} /> Chờ đến
          </span>
        );
      case "CHECKED_IN":
        return (
          <span className="status-pill success">
            <CheckCircle2 size={11} /> Đang ở tòa nhà
          </span>
        );
      case "CHECKED_OUT":
        return <span className="status-pill">Đã rời đi</span>;
      case "CANCELLED":
        return (
          <span className="status-pill danger">
            <XCircle size={11} /> Đã hủy
          </span>
        );
      default:
        return <span className="status-pill">{status}</span>;
    }
  };

  const formatDateTime = (dtStr) => {
    if (!dtStr) return "---";
    try {
      const d = new Date(dtStr);
      return (
        d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) +
        " " +
        d.toLocaleDateString("vi-VN")
      );
    } catch {
      return dtStr;
    }
  };

  const formatTimeOnly = (dtStr, fallback) => {
    if (!dtStr) return fallback;
    try {
      return new Date(dtStr).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return fallback;
    }
  };

  return (
    <div className="management-container space-y-5">
      {/* ================= HERO BANNER CHUẨN HỆ THỐNG ================= */}
      <div className="dash-hero-banner">
        <div>
          <h1 className="dash-heading-title">Khách Đến Thăm & Thẻ QR Thông Minh</h1>
          <p className="dash-heading-subtitle">
            Cấp thẻ điện tử kèm mã QR cho người thân, bạn bè đến thăm căn hộ{" "}
            <strong>{apartmentCode}</strong> ({buildingName}) • Chủ tài khoản:{" "}
            <strong>{residentName}</strong>.
          </p>
        </div>

        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={fetchMyRegistrations}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
          </button>

          {canManage ? (
            <button
              type="button"
              className="btn-brand-primary"
              onClick={() => setShowRegisterModal(true)}
            >
              <UserPlus size={14} /> Đăng Ký Khách Mới
            </button>
          ) : (
            <button
              type="button"
              className="btn-secondary opacity-60 cursor-not-allowed"
              title="Căn hộ đang cho thuê"
              onClick={() =>
                toast.warning("Căn hộ đang cho thuê. Quyền đăng ký khách thuộc về người thuê căn hộ.")
              }
            >
              <Plus size={14} /> Đăng Ký Khách (Đang cho thuê)
            </button>
          )}
        </div>
      </div>

      {!canManage && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center gap-2">
          <Info size={16} className="text-amber-600 shrink-0" />
          <span>
            <strong>Chế độ chỉ xem:</strong> Căn hộ này đang cho thuê. Bạn chỉ có thể theo dõi lịch sử đăng ký khách đến thăm.
          </span>
        </div>
      )}

      {/* ================= KPI CARDS CHUẨN .kpi-cards-grid ================= */}
      <div className="kpi-cards-grid">
        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Tổng Vé Khách</span>
            <div className="kpi-icon-pill">
              <QrCode size={16} />
            </div>
          </div>
          <div className="kpi-card-number">{summary.total}</div>
          <div className="kpi-card-meta">
            <span>Lượt đăng ký của căn hộ</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Đang Ở Tòa Nhà</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: summary.checkedIn > 0 ? "var(--ad-success-bg)" : undefined,
                borderColor: summary.checkedIn > 0 ? "var(--ad-success-border)" : undefined,
                color: summary.checkedIn > 0 ? "var(--ad-success)" : undefined,
              }}
            >
              <CheckCircle2 size={16} />
            </div>
          </div>
          <div
            className="kpi-card-number"
            style={{ color: summary.checkedIn > 0 ? "var(--ad-success)" : undefined }}
          >
            {summary.checkedIn}
          </div>
          <div className="kpi-card-meta">
            <span>Khách đã check-in qua sảnh</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Lịch Hẹn Chờ Đến</span>
            <div
              className="kpi-icon-pill"
              style={{
                backgroundColor: summary.pending > 0 ? "var(--ad-info-bg)" : undefined,
                borderColor: summary.pending > 0 ? "var(--ad-info-border)" : undefined,
                color: summary.pending > 0 ? "var(--ad-info)" : undefined,
              }}
            >
              <Clock size={16} />
            </div>
          </div>
          <div
            className="kpi-card-number"
            style={{ color: summary.pending > 0 ? "var(--ad-info)" : undefined }}
          >
            {summary.pending}
          </div>
          <div className="kpi-card-meta">
            <span>Vé còn hiệu lực sử dụng</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-card-title">Đã Hoàn Tất</span>
            <div className="kpi-icon-pill">
              <ShieldCheck size={16} />
            </div>
          </div>
          <div className="kpi-card-number">{summary.checkedOut}</div>
          <div className="kpi-card-meta">
            <span>Khách đã check-out rời đi</span>
          </div>
        </div>
      </div>

      {/* ================= KHỐI DANH SÁCH THẺ KHÁCH ================= */}
      <div className="table-section-card">
        {/* Toolbar lọc & tìm kiếm */}
        <div className="table-toolbar-head">
          <div className="segmented-pill-tabs">
            <button
              type="button"
              className={`seg-tab-btn ${activeTab === "ALL" ? "active" : ""}`}
              onClick={() => setActiveTab("ALL")}
            >
              Tất cả ({summary.total})
            </button>
            <button
              type="button"
              className={`seg-tab-btn ${activeTab === "CHECKED_IN" ? "active" : ""}`}
              onClick={() => setActiveTab("CHECKED_IN")}
            >
              Đang ở ({summary.checkedIn})
            </button>
            <button
              type="button"
              className={`seg-tab-btn ${activeTab === "REGISTERED" ? "active" : ""}`}
              onClick={() => setActiveTab("REGISTERED")}
            >
              Chờ đến ({summary.pending})
            </button>
            <button
              type="button"
              className={`seg-tab-btn ${activeTab === "HISTORY" ? "active" : ""}`}
              onClick={() => setActiveTab("HISTORY")}
            >
              Lịch sử ({summary.history})
            </button>
          </div>

          <div className="table-filter-group">
            <div className="table-search-input" style={{ width: 260 }}>
              <Search size={14} className="text-stone-400 shrink-0" />
              <input
                type="text"
                placeholder="Tìm tên khách, SĐT, mã vé..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Nội dung danh sách */}
        {loading ? (
          <div className="py-12 text-center text-stone-400 text-xs">
            <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-stone-400" />
            Đang tải danh sách thẻ khách...
          </div>
        ) : filteredList.length === 0 ? (
          <div className="py-14 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-stone-100 border border-stone-200 flex items-center justify-center mx-auto text-stone-400">
              <QrCode size={28} />
            </div>
            <div>
              <h3 className="font-bold text-sm text-stone-900">
                Chưa có thẻ khách nào trong danh mục này
              </h3>
              <p className="text-xs text-stone-500 mt-1 max-w-md mx-auto">
                Bấm nút "Đăng Ký Khách Mới" để tạo mã QR điện tử cho bạn bè, người thân hoặc đối tác trước khi họ đến tòa nhà.
              </p>
            </div>
            {canManage && activeTab === "ALL" && !searchTerm && (
              <button
                type="button"
                className="btn-brand-primary mx-auto"
                onClick={() => setShowRegisterModal(true)}
              >
                <UserPlus size={14} /> Đăng Ký Khách Ngay
              </button>
            )}
          </div>
        ) : (
          /* ================= DẠNG BẢNG CHUẨN .modern-table ================= */
          <div className="data-table-responsive">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Khách đến thăm</th>
                  <th>Mã vé</th>
                  <th>Ngày & Khung giờ</th>
                  <th>Trạng thái</th>
                  <th>Vào / Ra thực tế</th>
                  <th>Ghi chú</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredList.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span className="resident-name-title">{item.visitorName || "Khách thăm"}</span>
                      <span className="resident-sub-info font-mono tabular-nums">
                        {item.visitorPhone || "---"}
                      </span>
                    </td>
                    <td>
                      <div className="inline-flex items-center gap-1.5">
                        <span className="apt-badge font-mono tabular-nums">{item.accessCode}</span>
                        <button
                          type="button"
                          onClick={() => handleQuickCopyCode(item)}
                          className="p-1 text-slate-400 hover:text-indigo-700 hover:bg-indigo-50 rounded transition-colors cursor-pointer"
                          title="Sao chép mã vé"
                          aria-label={`Sao chép mã ${item.accessCode}`}
                        >
                          {copiedCodeId === item.id ? (
                            <Check size={12} className="text-emerald-600" />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                      </div>
                    </td>
                    <td>
                      <div className="font-medium text-stone-800 tabular-nums whitespace-nowrap">
                        {item.visitDate ? new Date(item.visitDate).toLocaleDateString("vi-VN") : "---"}
                      </div>
                      <div className="resident-sub-info tabular-nums whitespace-nowrap">
                        {formatTimeOnly(item.expectedCheckIn, "08:30")} –{" "}
                        {formatTimeOnly(item.expectedCheckOut, "18:00")}
                      </div>
                    </td>
                    <td className="whitespace-nowrap">{renderStatusBadge(item.status)}</td>
                    <td>
                      {item.actualCheckIn && (
                        <div className="text-xs text-emerald-700 font-medium tabular-nums whitespace-nowrap">
                          Vào: {formatDateTime(item.actualCheckIn)}
                        </div>
                      )}
                      {item.actualCheckOut && (
                        <div className="text-xs text-stone-500 tabular-nums whitespace-nowrap">
                          Ra: {formatDateTime(item.actualCheckOut)}
                        </div>
                      )}
                      {!item.actualCheckIn && !item.actualCheckOut && (
                        <span className="resident-sub-info italic whitespace-nowrap">Chưa check-in</span>
                      )}
                    </td>
                    <td className="max-w-[160px] truncate text-stone-500" title={item.note}>
                      {item.note || "---"}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          className="btn-brand-primary"
                          style={{
                            padding: "5px 10px",
                            fontSize: 12,
                            backgroundColor: "#312e81",
                            borderColor: "#312e81",
                          }}
                          onClick={() => setSelectedPassForQr(item)}
                        >
                          <QrCode size={13} /> Thẻ QR
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: "5px 10px", fontSize: 12 }}
                          onClick={() => handleQuickCopyInvite(item)}
                          title="Sao chép lời mời gửi qua Zalo/SMS"
                        >
                          {copiedId === item.id ? (
                            <Check size={13} className="text-emerald-600" />
                          ) : (
                            <Copy size={13} />
                          )}
                          Gửi Zalo
                        </button>
                        {canManage && isWaitingStatus(item.status) && (
                          <button
                            type="button"
                            className="table-action-btn text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                            onClick={() => handleCancelRegistration(item.id, item.visitorName)}
                            title="Hủy đăng ký vé"
                          >
                            <XCircle size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= GHI CHÚ HƯỚNG DẪN ĐÓN KHÁCH ================= */}
      <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-2 text-xs text-stone-600">
        <h4 className="font-bold text-stone-900 flex items-center gap-1.5">
          <Info size={15} className="text-blue-600" /> Quy trình đón khách bằng Thẻ QR Thông Minh:
        </h4>
        <ul className="list-disc list-inside space-y-1 text-stone-600 pl-1 leading-relaxed">
          <li>
            Sau khi đăng ký, bấm <strong>"Gửi Zalo"</strong> hoặc tải ảnh QR gửi cho khách trước giờ hẹn.
          </li>
          <li>
            Khi khách đến sảnh / cổng, Bảo vệ quét mã QR hoặc nhập <strong>Mã vé (VP-...)</strong> để xác nhận <strong>Check-in</strong> chỉ trong 3 giây.
          </li>
          <li>
            Hệ thống sẽ tự động gửi thông báo về tài khoản của bạn ngay khi khách làm thủ tục vào hoặc rời tòa nhà.
          </li>
        </ul>
      </div>

      {/* Modal Đăng Ký Khách Mới */}
      <RegisterVisitorModal
        isOpen={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
        onSubmit={handleCreateSubmit}
        submitting={submitting}
        apartmentCode={apartmentCode}
      />

      {/* Modal Xem Thẻ QR & Gửi Tin Nhắn */}
      <VisitorQrPassModal
        pass={selectedPassForQr}
        isOpen={Boolean(selectedPassForQr)}
        onClose={() => setSelectedPassForQr(null)}
      />

      {/* Modal Xác Nhận Hủy Vé Khách */}
      <ConfirmModal
        show={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        loading={cancelling}
        type="danger"
        title="Xác Nhận Hủy Vé Khách"
        message={
          cancelTarget
            ? `Bạn có chắc chắn muốn hủy vé khách của "${cancelTarget.visitorName || "khách này"}" không?`
            : ""
        }
        warningText="Sau khi hủy, mã QR và mã vào cửa đã cấp cho khách sẽ bị vô hiệu hóa và không thể khôi phục."
        confirmText="Đồng ý hủy"
        cancelText="Giữ lại"
      />
    </div>
  );
}

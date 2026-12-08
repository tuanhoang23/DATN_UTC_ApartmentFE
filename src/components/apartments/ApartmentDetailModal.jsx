import React, { useState, useEffect, useCallback } from "react";
import {
  X,
  Home,
  Building,
  Layers,
  Users,
  UserCheck,
  User,
  Phone,
  Mail,
  CreditCard,
  Trash2,
  Plus,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  Info,
} from "lucide-react";
import apartmentApi from "../../api/apartmentApi";
import { toast } from "react-toastify";

export default function ApartmentDetailModal({
  show,
  onClose,
  apartment,
  onOpenAddOwner,
  onOpenAddMember,
  onOpenEdit,
  onMemberDeleted,
}) {
  const [members, setMembers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [deletingMember, setDeletingMember] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [apartmentStatus, setApartmentStatus] = useState(
    apartment?.status || "AVAILABLE"
  );

  useEffect(() => {
    if (apartment) {
      setApartmentStatus(apartment.status);
    }
  }, [apartment]);

  // Tải danh sách thành viên đang cư trú
  const loadMembers = useCallback(async () => {
    if (!apartment?.id) return;
    setLoadingMembers(true);
    try {
      const res = await apartmentApi.getMemberInHousehold(apartment.id);
      const data = Array.isArray(res.data)
        ? res.data
        : res.data?.content || res.data?.data || [];
      setMembers(data);

      // Nếu căn hộ không còn thành viên nào cư trú:
      // - Nếu căn hộ có chủ sở hữu: Trạng thái là OWNER_NOT_OCCUPIED (Đã mua chưa ở)
      // - Nếu căn hộ không có chủ sở hữu: Trạng thái là AVAILABLE (Còn trống)
      const hasOwner = Boolean(apartment.ownerName || apartment.ownerId);
      const expectedStatus = hasOwner ? "OWNER_NOT_OCCUPIED" : "AVAILABLE";

      if (
        data.length === 0 &&
        apartment.status !== "MAINTENANCE" &&
        apartment.status !== expectedStatus
      ) {
        setApartmentStatus(expectedStatus);
        apartmentApi.updateStatus(apartment.id, expectedStatus).catch(() => {});
      }
    } catch (err) {
      console.error("Lỗi khi tải thành viên căn hộ:", err);
      setMembers([]);
    } finally {
      setLoadingMembers(false);
    }
  }, [apartment?.id, apartment?.status, apartment?.ownerName, apartment?.ownerId]);

  useEffect(() => {
    if (show && apartment?.id) {
      loadMembers();
    }
  }, [show, apartment?.id, loadMembers]);

  // Xóa thành viên khỏi căn hộ
  const handleConfirmDeleteMember = async () => {
    if (!deletingMember || !apartment?.id) return;
    setIsDeleting(true);
    try {
      await apartmentApi.removeResidentFromApartment(apartment.id, deletingMember.id);
      toast.success(
        `Đã xóa cư dân ${deletingMember.fullName || deletingMember.name} khỏi căn hộ ${
          apartment.apartmentCode || apartment.roomNumber
        }!`
      );
      const remainingList = members.filter((m) => m.id !== deletingMember.id);
      setMembers(remainingList);
      setDeletingMember(null);

      const hasOwner = Boolean(apartment.ownerName || apartment.ownerId);
      let nextStatus = apartmentStatus;
      if (remainingList.length === 0) {
        nextStatus = hasOwner ? "OWNER_NOT_OCCUPIED" : "AVAILABLE";
        setApartmentStatus(nextStatus);
        try {
          await apartmentApi.updateStatus(apartment.id, nextStatus);
        } catch (errStatus) {
          console.warn("Lỗi cập nhật trạng thái căn hộ:", errStatus);
        }
      }

      if (onMemberDeleted) {
        onMemberDeleted(apartment.id, remainingList.length, nextStatus);
      }
    } catch (err) {
      console.error("Lỗi khi xóa thành viên:", err);
      toast.error(
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Không thể xóa thành viên khỏi căn hộ. Vui lòng thử lại!"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (!show || !apartment) return null;

  // Cấu hình màu sắc trạng thái chuẩn theo yêu cầu:
  // - Còn trống: Màu đỏ (Danger)
  // - Đang sinh sống: Màu xanh lá cây (Success)
  // - Cho thuê: Màu xanh dương (Info / Blue)
  // - Sửa chữa / Bảo trì: Màu warning (Vàng / Cam)
  // - Đã mua chưa ở: Màu tím thanh lịch
  const getStatusConfig = (status) => {
    switch (status) {
      case "AVAILABLE":
        return {
          label: "Còn trống",
          detailLabel: "Còn trống (Sẵn sàng)",
          color: "#dc2626",
          bgColor: "#fef2f2",
          borderColor: "#fecaca",
          dotColor: "#ef4444",
        };
      case "OWNER_OCCUPIED":
        return {
          label: "Đang sinh sống",
          detailLabel: "Đang sinh sống (Chính chủ)",
          color: "#16a34a",
          bgColor: "#f0fdf4",
          borderColor: "#bbf7d0",
          dotColor: "#22c55e",
        };
      case "RENTED":
        return {
          label: "Cho thuê",
          detailLabel: "Đang cho thuê",
          color: "#1d4ed8",
          bgColor: "#eff6ff",
          borderColor: "#bfdbfe",
          dotColor: "#3b82f6",
        };
      case "MAINTENANCE":
        return {
          label: "Đang sửa chữa",
          detailLabel: "Đang sửa chữa / bảo trì",
          color: "#b45309",
          bgColor: "#fffbeb",
          borderColor: "#fde68a",
          dotColor: "#f59e0b",
        };
      case "OWNER_NOT_OCCUPIED":
        return {
          label: "Đã mua chưa ở",
          detailLabel: "Đã mua chưa vào ở",
          color: "#7c3aed",
          bgColor: "#f5f3ff",
          borderColor: "#ddd6fe",
          dotColor: "#8b5cf6",
        };
      default:
        return {
          label: status || "Chưa xác định",
          detailLabel: status || "Chưa xác định",
          color: "#475569",
          bgColor: "#f8fafc",
          borderColor: "#e2e8f0",
          dotColor: "#94a3b8",
        };
    }
  };

  // Render badge trạng thái căn hộ
  const renderStatusBadge = (status) => {
    const conf = getStatusConfig(status);
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          padding: "4px 12px",
          borderRadius: 20,
          fontSize: 12,
          fontWeight: 600,
          backgroundColor: conf.bgColor,
          color: conf.color,
          border: `1px solid ${conf.borderColor}`,
        }}
      >
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            backgroundColor: conf.dotColor,
          }}
        />
        {conf.label}
      </span>
    );
  };

  // Tìm thông tin chủ sở hữu nếu có trong danh sách thành viên hoặc từ apartment
  const ownerMember = members.find(
    (m) =>
      m.relationship === "OWNER" ||
      m.isHead ||
      (apartment.ownerName && (m.fullName || m.name) === apartment.ownerName)
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 880,
          width: "95%",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          borderRadius: 16,
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          position: "relative",
          backgroundColor: "#ffffff",
        }}
      >
        {/* ================= MODAL HEADER ================= */}
        <div
          style={{
            padding: "18px 24px",
            borderBottom: "1px solid #e2e8f0",
            background: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: "linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)",
                border: "1px solid #bfdbfe",
                color: "#1d4ed8",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Home size={22} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0f172a", letterSpacing: "-0.01em" }}>
                  Căn Hộ {apartment.apartmentCode || apartment.roomNumber}
                </h3>
                {renderStatusBadge(apartmentStatus || apartment.status)}
              </div>
              <p
                style={{
                  margin: "4px 0 0 0",
                  fontSize: 13,
                  color: "#64748b",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <Building size={14} style={{ color: "#94a3b8" }} />
                  {apartment.buildingName || "Tòa nhà chưa rõ"}
                </span>
                <span style={{ color: "#cbd5e1" }}>•</span>
                <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <Layers size={14} style={{ color: "#94a3b8" }} />
                  Tầng {apartment.floorNumber || "--"}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            className="table-action-btn text-stone-400 hover:text-stone-700"
            onClick={onClose}
            title="Đóng cửa sổ"
          >
            <X size={20} />
          </button>
        </div>

        {/* ================= MODAL BODY ================= */}
        <div
          style={{
            overflowY: "auto",
            padding: "20px 24px",
            backgroundColor: "#f8fafc",
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          {/* 1. LƯỚI THỐNG KÊ TỔNG QUAN (4 CỘT RÕ RÀNG) */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              gap: 14,
            }}
          >
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: "14px 16px",
                boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 500, color: "#64748b", display: "block", marginBottom: 4 }}>
                Diện tích căn hộ
              </span>
              <strong style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", display: "block" }}>
                {apartment.area ? `${apartment.area} m²` : "--"}
              </strong>
              <span style={{ fontSize: 11, color: "#94a3b8", display: "block", marginTop: 2 }}>
                Diện tích
              </span>
            </div>

            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: "14px 16px",
                boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 500, color: "#64748b", display: "block", marginBottom: 4 }}>
                Kết cấu phòng
              </span>
              <strong style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", display: "block" }}>
                {apartment.numberOfRooms || 0} phòng ngủ
              </strong>
              <span style={{ fontSize: 11, color: "#94a3b8", display: "block", marginTop: 2 }}>
                Bố cục thiết kế
              </span>
            </div>

            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: "14px 16px",
                boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 500, color: "#64748b", display: "block", marginBottom: 4 }}>
                Cư dân đang ở
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Users size={18} style={{ color: "#2563eb" }} />
                <strong style={{ fontSize: 18, fontWeight: 800, color: "#1d4ed8" }}>
                  {members.length} người
                </strong>
              </div>
              <span style={{ fontSize: 11, color: "#94a3b8", display: "block", marginTop: 2 }}>
                Nhân khẩu lưu trú thực tế
              </span>
            </div>

            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: "14px 16px",
                boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 500, color: "#64748b", display: "block", marginBottom: 4 }}>
                Tình trạng ở
              </span>
              <strong
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: getStatusConfig(apartmentStatus || apartment.status).color,
                  display: "block",
                  marginTop: 2,
                }}
              >
                {getStatusConfig(apartmentStatus || apartment.status).detailLabel}
              </strong>
              <span style={{ fontSize: 11, color: "#94a3b8", display: "block", marginTop: 2 }}>
                Trạng thái sử dụng
              </span>
            </div>
          </div>

          {/* 2. KHỐI THÔNG TIN CHỦ SỞ HỮU HỢP PHÁP */}
          <div
            style={{
              background: apartment.ownerName ? "#ffffff" : "#ffffff",
              border: apartment.ownerName ? "1px solid #cbd5e1" : "1px solid #e2e8f0",
              borderRadius: 14,
              padding: "16px 20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 12,
                paddingBottom: 10,
                borderBottom: "1px solid #f1f5f9",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 13,
                  fontWeight: 700,
                  color: "#1e293b",
                  textTransform: "uppercase",
                  letterSpacing: "0.03em",
                }}
              >
                <UserCheck size={16} style={{ color: apartment.ownerName ? "#16a34a" : "#94a3b8" }} />
                Thông Tin Chủ Sở Hữu Hợp Pháp
              </div>

              {apartment.ownerName ? (
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#15803d",
                    backgroundColor: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    padding: "3px 10px",
                    borderRadius: 20,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                  }}
                >
                  
                </span>
              ) : (
                <button
                  type="button"
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#2563eb",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    textDecoration: "underline",
                  }}
                  onClick={() => {
                    onClose();
                    onOpenAddOwner && onOpenAddOwner(apartment);
                  }}
                >
                  + Gán chủ sở hữu ngay
                </button>
              )}
            </div>

            {apartment.ownerName ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                  gap: 16,
                  paddingTop: 4,
                }}
              >
                <div>
                  <span style={{ fontSize: 12, color: "#64748b", display: "block", marginBottom: 3 }}>
                    Họ và tên chủ sở hữu
                  </span>
                  <strong style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", display: "block" }}>
                    {apartment.ownerName}
                  </strong>
                </div>

                <div>
                  <span style={{ fontSize: 12, color: "#64748b", display: "block", marginBottom: 3 }}>
                    Số điện thoại
                  </span>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#334155", display: "flex", alignItems: "center", gap: 6 }}>
                    <Phone size={13} style={{ color: "#64748b" }} />
                    {ownerMember?.phone || ownerMember?.phoneNumber || apartment.phone || "--"}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: 12, color: "#64748b", display: "block", marginBottom: 3 }}>
                    CCCD / Định danh
                  </span>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#334155", fontFamily: "monospace", display: "flex", alignItems: "center", gap: 6 }}>
                    <CreditCard size={13} style={{ color: "#64748b" }} />
                    {ownerMember?.citizenId || ownerMember?.nationalId || "--"}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: 12, color: "#64748b", display: "block", marginBottom: 3 }}>
                    Tình trạng cư trú của chủ
                  </span>
                  {(() => {
                    const isOwnerLivingHere = members.some(
                      (m) =>
                        (apartment.ownerName && (m.fullName || m.name) === apartment.ownerName) ||
                        (m.isHead && m.relationship === "OWNER")
                    );

                    return (
                      <div
                        style={{
                          fontSize: 12.5,
                          fontWeight: 600,
                          color: isOwnerLivingHere ? "#16a34a" : "#d97706",
                          display: "flex",
                          alignItems: "center",
                          gap: 5,
                        }}
                      >
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: "50%",
                            backgroundColor: isOwnerLivingHere ? "#22c55e" : "#f59e0b",
                          }}
                        />
                        {isOwnerLivingHere
                          ? "Đang sinh sống tại căn (Chính chủ)"
                          : (apartmentStatus || apartment.status) === "RENTED"
                          ? "Không cư trú tại đây (Đang cho thuê)"
                          : "Không đăng ký lưu trú tại căn"}
                      </div>
                    );
                  })()}
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: "16px",
                  backgroundColor: "#f8fafc",
                  border: "1px dashed #cbd5e1",
                  borderRadius: 10,
                  fontSize: 13,
                  color: "#64748b",
                  textAlign: "center",
                }}
              >
                Căn hộ này hiện tại chưa có chủ sở hữu cá nhân (thuộc quỹ căn do Ban Quản Lý / Chủ Đầu Tư nắm giữ).
              </div>
            )}
          </div>

          {/* 3. BẢNG DANH SÁCH THÀNH VIÊN ĐANG CƯ TRÚ (DẠNG TABLE CHỈN CHU, KHÔNG DÍNH CHỮ) */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 14,
              padding: "18px 20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 16,
              }}
            >
              <div>
                <h4
                  style={{
                    margin: 0,
                    fontSize: 14,
                    fontWeight: 700,
                    color: "#0f172a",
                    textTransform: "uppercase",
                    letterSpacing: "0.03em",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <Users size={16} style={{ color: "#2563eb" }} />
                  Danh Sách Thành Viên Đang Cư Trú ({members.length})
                </h4>
                <p style={{ margin: "4px 0 0 0", fontSize: 12, color: "#64748b" }}>
                  Danh sách nhân khẩu thực tế đang ở tại căn hộ. Bạn có thể xóa thành viên khi họ chuyển đi.
                </p>
              </div>

              <button
                type="button"
                className="btn-brand-primary"
                style={{
                  fontSize: 12,
                  padding: "6px 14px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
                onClick={() => {
                  onClose();
                  onOpenAddMember && onOpenAddMember(apartment);
                }}
              >
                <Plus size={14} /> Thêm Thành Viên
              </button>
            </div>

            {loadingMembers ? (
              <div style={{ padding: "30px", textAlign: "center", color: "#64748b", fontSize: 13 }}>
                Đang tải danh sách thành viên...
              </div>
            ) : members.length === 0 ? (
              <div
                style={{
                  padding: "32px 20px",
                  textAlign: "center",
                  background: "#f8fafc",
                  borderRadius: 10,
                  border: "1px dashed #cbd5e1",
                }}
              >
                <Users size={32} style={{ margin: "0 auto 8px auto", color: "#94a3b8" }} />
                <div style={{ fontSize: 14, fontWeight: 600, color: "#334155" }}>
                  Chưa có thành viên nào cư trú
                </div>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                  Căn hộ hiện đang để trống hoặc chủ sở hữu chưa đăng ký danh sách nhân khẩu.
                </div>
              </div>
            ) : (
              <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                      <th
                        style={{
                          padding: "12px 14px",
                          color: "#475569",
                          fontWeight: 700,
                          fontSize: 11.5,
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                          width: 50,
                          textAlign: "center",
                        }}
                      >
                        STT
                      </th>
                      <th
                        style={{
                          padding: "12px 14px",
                          color: "#475569",
                          fontWeight: 700,
                          fontSize: 11.5,
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        Họ Tên
                      </th>
                      <th
                        style={{
                          padding: "12px 14px",
                          color: "#475569",
                          fontWeight: 700,
                          fontSize: 11.5,
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        Vai Trò
                      </th>
                      <th
                        style={{
                          padding: "12px 14px",
                          color: "#475569",
                          fontWeight: 700,
                          fontSize: 11.5,
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        Số Điện Thoại
                      </th>
                      <th
                        style={{
                          padding: "12px 14px",
                          color: "#475569",
                          fontWeight: 700,
                          fontSize: 11.5,
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        Số CCCD
                      </th>
                      <th
                        style={{
                          padding: "12px 14px",
                          color: "#475569",
                          fontWeight: 700,
                          fontSize: 11.5,
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        Email
                      </th>
                      <th
                        style={{
                          padding: "12px 14px",
                          color: "#475569",
                          fontWeight: 700,
                          fontSize: 11.5,
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                          textAlign: "center",
                          width: 80,
                        }}
                      >
                        Thao Tác
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m, idx) => {
                      const isOwner = Boolean(
                        apartment.ownerName && (m.fullName || m.name) === apartment.ownerName
                      );
                      const isHead = Boolean(
                        m.isHead || m.relationship === "OWNER" || m.relationship === "HEAD"
                      );

                      return (
                        <tr
                          key={m.id || idx}
                          style={{
                            borderBottom: "1px solid #f1f5f9",
                            backgroundColor: isHead ? (isOwner ? "#fffdf5" : "#f0fdf4") : "#ffffff",
                          }}
                        >
                          <td style={{ padding: "12px 14px", textAlign: "center", color: "#94a3b8", fontWeight: 600 }}>
                            {idx + 1}
                          </td>

                          <td style={{ padding: "12px 14px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <div>
                                <strong style={{ color: "#0f172a", fontWeight: 700, fontSize: 13.5, display: "block" }}>
                                  {m.fullName || m.name}
                                </strong>
                              </div>
                            </div>
                          </td>

                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                            {isHead ? (
                              isOwner ? (
                                <span
                                  style={{
                                    padding: "4px 10px",
                                    borderRadius: 6,
                                    fontSize: 11.5,
                                    fontWeight: 700,
                                    backgroundColor: "#fef3c7",
                                    color: "#b45309",
                                    border: "1px solid #fde68a",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                  }}
                                  title="Chủ sở hữu căn hộ đồng thời là chủ hộ đang sinh sống"
                                >
                                  Chủ hộ (Chính chủ)
                                </span>
                              ) : (
                                <span
                                  style={{
                                    padding: "4px 10px",
                                    borderRadius: 6,
                                    fontSize: 11.5,
                                    fontWeight: 700,
                                    backgroundColor: "#eff6ff",
                                    color: "#1d4ed8",
                                    border: "1px solid #bfdbfe",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                  }}
                                  title="Chủ hộ cư trú thực tế tại căn hộ (Người thuê đại diện)"
                                >
                                  Chủ hộ (Người thuê)
                                </span>
                              )
                            ) : (
                              <span
                                style={{
                                  padding: "4px 10px",
                                  borderRadius: 6,
                                  fontSize: 11.5,
                                  fontWeight: 600,
                                  backgroundColor: "#f1f5f9",
                                  color: "#475569",
                                  border: "1px solid #e2e8f0",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 4,
                                }}
                              >
                                Thành viên
                              </span>
                            )}
                          </td>

                          <td style={{ padding: "12px 14px", color: "#334155", whiteSpace: "nowrap" }}>
                            {m.phone || m.phoneNumber ? (
                              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                <Phone size={12} style={{ color: "#64748b" }} />
                                {m.phone || m.phoneNumber}
                              </span>
                            ) : (
                              <span style={{ color: "#94a3b8" }}>--</span>
                            )}
                          </td>

                          <td style={{ padding: "12px 14px", color: "#334155", fontFamily: "monospace", whiteSpace: "nowrap" }}>
                            {m.citizenId || m.nationalId ? (
                              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                <CreditCard size={12} style={{ color: "#64748b" }} />
                                {m.citizenId || m.nationalId}
                              </span>
                            ) : (
                              <span style={{ color: "#94a3b8" }}>--</span>
                            )}
                          </td>

                          <td style={{ padding: "12px 14px", color: "#64748b" }}>
                            {m.email ? (
                              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                <Mail size={12} style={{ color: "#64748b" }} />
                                {m.email}
                              </span>
                            ) : (
                              <span style={{ color: "#94a3b8" }}>--</span>
                            )}
                          </td>

                          <td style={{ padding: "12px 14px", textAlign: "center" }}>
                            <button
                              type="button"
                              style={{
                                padding: "5px 10px",
                                borderRadius: 6,
                                fontSize: 11.5,
                                fontWeight: 600,
                                backgroundColor: "#fef2f2",
                                color: "#dc2626",
                                border: "1px solid #fecaca",
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                transition: "all 0.15s ease",
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = "#fee2e2";
                                e.currentTarget.style.borderColor = "#fca5a5";
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = "#fef2f2";
                                e.currentTarget.style.borderColor = "#fecaca";
                              }}
                              onClick={() => setDeletingMember(m)}
                              title="Xóa thành viên này khỏi căn hộ"
                            >
                              <Trash2 size={12} /> Xóa
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* 4. MÔ TẢ & GHI CHÚ */}
          {apartment.description && (
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: "14px 18px",
              }}
            >
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: "#475569",
                  display: "block",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  marginBottom: 6,
                }}
              >
                Ghi Chú & Mô Tả Căn Hộ
              </span>
              <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                {apartment.description}
              </p>
            </div>
          )}
        </div>

        {/* ================= MODAL FOOTER ================= */}
        <div
          style={{
            padding: "14px 24px",
            borderTop: "1px solid #e2e8f0",
            background: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <button
            type="button"
            className="btn-secondary"
            style={{ fontSize: 12.5 }}
            onClick={() => {
              onClose();
              onOpenEdit && onOpenEdit(apartment);
            }}
          >
            Chỉnh sửa thông tin căn hộ
          </button>

          <button
            type="button"
            className="btn-brand-primary"
            style={{ fontSize: 12.5, padding: "7px 20px" }}
            onClick={onClose}
          >
            Đóng
          </button>
        </div>

        {/* ================= MODAL XÁC NHẬN XÓA THÀNH VIÊN ================= */}
        {deletingMember && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: "rgba(15, 23, 42, 0.45)",
              backdropFilter: "blur(3px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 100,
              padding: 20,
              borderRadius: 16,
            }}
            onClick={() => !isDeleting && setDeletingMember(null)}
          >
            <div
              style={{
                background: "#ffffff",
                borderRadius: 14,
                padding: "22px 26px",
                maxWidth: 440,
                width: "100%",
                boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: "50%",
                    backgroundColor: "#fef2f2",
                    color: "#dc2626",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <AlertCircle size={22} />
                </div>
                <strong style={{ fontSize: 15, fontWeight: 700, color: "#0f172a" }}>
                  Xác nhận xóa thành viên?
                </strong>
              </div>

              <p style={{ fontSize: 13, color: "#475569", lineHeight: 1.6, margin: "0 0 18px 0" }}>
                Bạn có chắc chắn muốn xóa thành viên{" "}
                <strong style={{ color: "#0f172a", fontWeight: 700 }}>
                  {deletingMember.fullName || deletingMember.name}
                </strong>{" "}
                khỏi căn hộ{" "}
                <strong style={{ color: "#1d4ed8", fontWeight: 700 }}>
                  {apartment.apartmentCode || apartment.roomNumber}
                </strong>
                ? Hành động này sẽ gỡ người này khỏi danh sách cư trú và cập nhật lại trạng thái căn hộ.
              </p>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: 12 }}
                  onClick={() => setDeletingMember(null)}
                  disabled={isDeleting}
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  style={{
                    backgroundColor: "#dc2626",
                    color: "#ffffff",
                    borderRadius: 8,
                    padding: "7px 16px",
                    fontSize: 12,
                    fontWeight: 600,
                    border: "none",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                  onClick={handleConfirmDeleteMember}
                  disabled={isDeleting}
                >
                  <Trash2 size={13} />
                  {isDeleting ? "Đang xóa..." : "Xác Nhận Xóa"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

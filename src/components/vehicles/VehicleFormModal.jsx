import React, { useState, useEffect } from "react";
import { Car, X, Search, User, CheckCircle2 } from "lucide-react";
import { calculateVehicleMonthlyFee } from "../../api/vehicleApi";
import { toast } from "react-toastify";

const defaultInitialForm = {
  residentId: "",
  apartmentId: "",
  apartmentCode: "",
  residentName: "",
  residentPhone: "",
  licensePlate: "",
  vehicleType: "MOTORBIKE",
  brand: "",
  color: "",
  parkingSlot: "",
  cardNumber: "",
  status: "ACTIVE",
};

export default function VehicleFormModal({
  isOpen,
  onClose,
  onSubmit,
  editingItem,
  apartments = [],
  residentsList = [],
  submitting,
}) {
  const [formData, setFormData] = useState(defaultInitialForm);
  const [searchResidentTerm, setSearchResidentTerm] = useState("");
  const [showResidentDropdown, setShowResidentDropdown] = useState(false);

  useEffect(() => {
    if (editingItem) {
      setFormData({
        residentId: editingItem.residentId || "",
        apartmentId: editingItem.apartmentId || "",
        apartmentCode: editingItem.apartmentCode || "",
        residentName: editingItem.residentName || "",
        residentPhone: editingItem.residentPhone || "",
        licensePlate: editingItem.licensePlate || "",
        vehicleType: editingItem.vehicleType || "MOTORBIKE",
        brand: editingItem.brand || "",
        color: editingItem.color || "",
        parkingSlot: editingItem.parkingSlot || "",
        cardNumber: editingItem.cardNumber || "",
        status: editingItem.status || "ACTIVE",
      });
      setSearchResidentTerm("");
      setShowResidentDropdown(false);
    } else {
      setFormData(defaultInitialForm);
      setSearchResidentTerm("");
      setShowResidentDropdown(false);
    }
  }, [editingItem, isOpen]);

  if (!isOpen) return null;

  // Lọc danh sách cư dân khi gõ tìm kiếm
  const filteredResidents = searchResidentTerm.trim()
    ? residentsList.filter((r) => {
        const kw = searchResidentTerm.toLowerCase().trim();
        return (
          (r.fullName || r.name || "").toLowerCase().includes(kw) ||
          (r.phone || r.phoneNumber || "").includes(kw) ||
          (r.apartmentCode || "").toLowerCase().includes(kw) ||
          (r.citizenId || "").includes(kw)
        );
      }).slice(0, 6)
    : [];

  const handleSelectResident = (res) => {
    setFormData((prev) => ({
      ...prev,
      residentId: res.id,
      residentName: res.fullName || res.name || "",
      residentPhone: res.phone || res.phoneNumber || "",
      apartmentId: res.apartmentId || prev.apartmentId || "",
      apartmentCode: res.apartmentCode || prev.apartmentCode || "",
    }));
    setSearchResidentTerm("");
    setShowResidentDropdown(false);
  };

  const handleApartmentChange = (e) => {
    const aptId = e.target.value;
    const selected = apartments.find((a) => String(a.id) === String(aptId));
    
    // Tự động tìm cư dân thuộc căn hộ này nếu có
    const matchedResident = residentsList.find(
      (r) =>
        (r.apartmentId && String(r.apartmentId) === String(aptId)) ||
        (selected?.apartmentCode && r.apartmentCode === selected.apartmentCode)
    );

    setFormData((prev) => ({
      ...prev,
      apartmentId: aptId,
      apartmentCode: selected?.apartmentCode || selected?.apartmentNumber || "",
      residentId: matchedResident?.id || prev.residentId || "",
      residentName: matchedResident?.fullName || selected?.ownerName || prev.residentName,
      residentPhone: matchedResident?.phone || selected?.phone || prev.residentPhone,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    let targetResidentId = formData.residentId;
    if (!targetResidentId) {
      const match = residentsList.find(
        (r) =>
          (formData.residentName &&
            (r.fullName || r.name || "").trim().toLowerCase() ===
              formData.residentName.trim().toLowerCase()) ||
          (formData.apartmentId && String(r.apartmentId) === String(formData.apartmentId)) ||
          (formData.apartmentCode && r.apartmentCode === formData.apartmentCode)
      );
      if (match) {
        targetResidentId = match.id;
      }
    }

    if (!editingItem && !targetResidentId) {
      toast.warning("Vui lòng chọn hoặc tìm kiếm cư dân để liên kết với phương tiện!");
      return;
    }

    onSubmit({
      ...formData,
      residentId: targetResidentId ? Number(targetResidentId) : undefined,
      apartmentId: formData.apartmentId ? Number(formData.apartmentId) : undefined,
      licensePlate: formData.licensePlate.trim().toUpperCase(),
    });
  };

  const fee = calculateVehicleMonthlyFee(formData.vehicleType);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 600 }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <Car size={18} className="text-stone-800" />
            <h3 className="font-semibold text-base text-stone-900">
              {editingItem ? "Chỉnh Sửa Hồ Sơ Phương Tiện" : "Đăng Ký Phương Tiện & Cấp Thẻ"}
            </h3>
          </div>
          <button
            type="button"
            className="table-action-btn"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-4">
            {/* Thanh tìm kiếm nhanh cư dân (chỉ hiện khi tạo mới) */}
            {!editingItem && residentsList.length > 0 && (
              <div className="resident-search-panel">
                <span className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                  <User size={13} className="text-stone-500" />
                  Tìm nhanh cư dân có sẵn trong hệ thống:
                </span>
                <div className="resident-search-input-wrap">
                  <Search size={14} className="search-icon" />
                  <input
                    type="text"
                    className="form-control-input text-xs"
                    placeholder="Gõ tên, số điện thoại hoặc số phòng cư dân..."
                    value={searchResidentTerm}
                    onChange={(e) => {
                      setSearchResidentTerm(e.target.value);
                      setShowResidentDropdown(true);
                    }}
                    onFocus={() => setShowResidentDropdown(true)}
                  />
                  {searchResidentTerm && (
                    <button
                      type="button"
                      className="resident-search-clear-btn"
                      onClick={() => setSearchResidentTerm("")}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                {showResidentDropdown && filteredResidents.length > 0 && (
                  <div className="resident-search-results-list">
                    {filteredResidents.map((r) => (
                      <div
                        key={r.id || r.citizenId || r.phone}
                        className="resident-result-item"
                        onClick={() => handleSelectResident(r)}
                      >
                        <div className="resident-result-avatar">
                          {(r.fullName || r.name || "U").substring(0, 2).toUpperCase()}
                        </div>
                        <div className="resident-result-info">
                          <div className="resident-result-name">{r.fullName || r.name}</div>
                          <div className="resident-result-meta">
                            <span>SĐT: {r.phone || r.phoneNumber || "--"}</span>
                            {r.apartmentCode && <span>• Căn hộ: {r.apartmentCode}</span>}
                          </div>
                        </div>
                        <button type="button" className="resident-select-btn">
                          Chọn
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Thông tin Căn hộ & Chủ xe */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>
                  Căn hộ đăng ký <span className="text-rose-500">*</span>
                </label>
                {apartments && apartments.length > 0 ? (
                  <select
                    className="form-control-input"
                    value={formData.apartmentId}
                    onChange={handleApartmentChange}
                    required
                  >
                    <option value="">-- Chọn căn hộ --</option>
                    {apartments.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.apartmentCode || a.apartmentNumber} {a.ownerName ? `(${a.ownerName})` : ""}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    className="form-control-input"
                    value={formData.apartmentCode}
                    onChange={(e) =>
                      setFormData({ ...formData, apartmentCode: e.target.value })
                    }
                    placeholder="VD: A-1204"
                    required
                  />
                )}
              </div>

              <div className="form-field-group">
                <div className="flex items-center justify-between">
                  <label>
                    Họ tên chủ sở hữu <span className="text-rose-500">*</span>
                  </label>
                  {formData.residentId && (
                    <span className="text-[11px] text-emerald-600 flex items-center gap-1">
                      <CheckCircle2 size={12} /> Đã liên kết
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  className="form-control-input"
                  value={formData.residentName}
                  onChange={(e) =>
                    setFormData({ ...formData, residentName: e.target.value })
                  }
                  placeholder="VD: Nguyễn Văn An"
                  required
                />
              </div>
            </div>

            <div className="form-field-group">
              <label>Số điện thoại liên lạc</label>
              <input
                type="text"
                className="form-control-input"
                value={formData.residentPhone}
                onChange={(e) =>
                  setFormData({ ...formData, residentPhone: e.target.value })
                }
                placeholder="VD: 0903.123.456"
              />
            </div>

            {/* Thông tin Phương tiện */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>
                  Biển số phương tiện <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  className="form-control-input font-mono font-bold tracking-wider"
                  value={formData.licensePlate}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      licensePlate: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="VD: 30G-888.99 hoặc 29H1-567.89"
                  required
                />
              </div>

              <div className="form-field-group">
                <label>
                  Loại phương tiện <span className="text-rose-500">*</span>
                </label>
                <select
                  className="form-control-input"
                  value={formData.vehicleType}
                  onChange={(e) =>
                    setFormData({ ...formData, vehicleType: e.target.value })
                  }
                  required
                >
                  <option value="CAR">Xe Ô tô (1.200.000 ₫/tháng)</option>
                  <option value="MOTORBIKE">Xe máy (100.000 ₫/tháng)</option>
                  <option value="ELECTRIC_BIKE">Xe đạp điện (50.000 ₫/tháng)</option>
                  <option value="BICYCLE">Xe đạp (50.000 ₫/tháng)</option>
                </select>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Hãng / Dòng xe</label>
                <input
                  type="text"
                  className="form-control-input"
                  value={formData.brand}
                  onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                  placeholder="VD: Mazda CX-5, Honda SH 150i"
                />
              </div>

              <div className="form-field-group">
                <label>Màu sắc xe</label>
                <input
                  type="text"
                  className="form-control-input"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  placeholder="VD: Trắng ngọc trai, Đen, Xám"
                />
              </div>
            </div>

            {/* Vị trí đỗ & Thẻ từ */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Vị trí đỗ phân bổ</label>
                <input
                  type="text"
                  className="form-control-input"
                  value={formData.parkingSlot}
                  onChange={(e) =>
                    setFormData({ ...formData, parkingSlot: e.target.value })
                  }
                  placeholder="VD: Ô B1-42 (Hầm B1)"
                />
              </div>

              <div className="form-field-group">
                <label>Mã thẻ từ RFID</label>
                <input
                  type="text"
                  className="form-control-input font-mono"
                  value={formData.cardNumber}
                  onChange={(e) =>
                    setFormData({ ...formData, cardNumber: e.target.value })
                  }
                  placeholder="VD: RFID-CAR-0482"
                />
              </div>
            </div>

            {/* Trạng thái xe */}
            <div className="form-field-group">
              <label>Trạng thái thẻ ra vào</label>
              <select
                className="form-control-input"
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
              >
                <option value="ACTIVE">Hoạt động (ACTIVE) - Mở barrier tự động</option>
                <option value="PENDING">Chờ xét duyệt (PENDING)</option>
                <option value="INACTIVE">Tạm khóa thẻ (INACTIVE)</option>
                <option value="REJECTED">Từ chối (REJECTED)</option>
              </select>
            </div>

            {/* Tóm tắt mức phí dịch vụ */}
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-xs flex justify-between items-center">
              <div className="space-y-0.5">
                <span className="text-stone-600 block">Đơn giá áp dụng:</span>
                <span className="text-[11px] text-stone-400">Tự động kết chuyển vào hóa đơn dịch vụ hàng tháng</span>
              </div>
              <strong className="text-stone-900 font-mono text-sm">
                {fee.toLocaleString("vi-VN")} ₫ / tháng
              </strong>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="btn-brand-primary"
              disabled={submitting || !formData.licensePlate.trim()}
            >
              {submitting
                ? "Đang lưu..."
                : editingItem
                ? "Lưu Thay Đổi"
                : "Tạo Mới Phương Tiện"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

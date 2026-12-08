import React, { useState, useMemo, useEffect } from "react";
import { Wrench, X, Building2, Home, CheckCircle2, Search } from "lucide-react";

export default function MaintenanceFormModal({
  show,
  onClose,
  editingItem,
  formData,
  setFormData,
  apartments = [],
  submitting,
  onSubmit,
}) {
  const [selectedBuilding, setSelectedBuilding] = useState("all");
  const [onlyOccupied, setOnlyOccupied] = useState(true);
  const [searchApartmentTerm, setSearchApartmentTerm] = useState("");
  const [showApartmentDropdown, setShowApartmentDropdown] = useState(false);

  // Danh sách các tòa nhà duy nhất từ mảng căn hộ
  const availableBuildings = useMemo(() => {
    if (!Array.isArray(apartments)) return [];
    const set = new Set();
    const list = [];
    apartments.forEach((apt) => {
      const bName = (apt.buildingName || "").trim();
      if (bName && !set.has(bName)) {
        set.add(bName);
        list.push(bName);
      }
    });
    return list.sort();
  }, [apartments]);

  // Đếm số căn có người ở
  const occupiedCount = useMemo(() => {
    if (!Array.isArray(apartments)) return 0;
    return apartments.filter(
      (a) => a.status === "OWNER_OCCUPIED" || a.status === "RENTED"
    ).length;
  }, [apartments]);

  // Gợi ý kết quả tìm kiếm nhanh khi gõ vào ô tìm kiếm
  const searchResults = useMemo(() => {
    if (!searchApartmentTerm.trim() || !Array.isArray(apartments)) return [];
    const kw = searchApartmentTerm.trim().toLowerCase();
    return apartments
      .filter((apt) => {
        if (onlyOccupied) {
          const isOccupied = apt.status === "OWNER_OCCUPIED" || apt.status === "RENTED";
          if (!isOccupied) return false;
        }
        const code = (apt.apartmentCode || apt.code || apt.roomNumber || "").toLowerCase();
        const bName = (apt.buildingName || "").toLowerCase();
        const owner = (apt.ownerName || apt.residentName || "").toLowerCase();
        const floor = apt.floorNumber ? String(apt.floorNumber) : "";
        const phone = (apt.phone || "").toLowerCase();

        return (
          code.includes(kw) ||
          bName.includes(kw) ||
          owner.includes(kw) ||
          floor === kw ||
          `tầng ${floor}`.includes(kw) ||
          phone.includes(kw)
        );
      })
      .slice(0, 6);
  }, [apartments, searchApartmentTerm, onlyOccupied]);

  // Lọc căn hộ theo Tòa nhà, Trạng thái có người ở và Từ khóa tìm kiếm
  const displayApartments = useMemo(() => {
    if (!Array.isArray(apartments)) return [];
    return apartments.filter((apt) => {
      // 1. Lọc theo trạng thái có người ở
      const isOccupied =
        apt.status === "OWNER_OCCUPIED" || apt.status === "RENTED";
      if (onlyOccupied && !isOccupied) return false;

      // 2. Lọc theo từ khóa tìm kiếm nhanh
      if (searchApartmentTerm.trim()) {
        const kw = searchApartmentTerm.trim().toLowerCase();
        const code = (apt.apartmentCode || apt.code || apt.roomNumber || "").toLowerCase();
        const bName = (apt.buildingName || "").toLowerCase();
        const owner = (apt.ownerName || apt.residentName || "").toLowerCase();
        const floor = apt.floorNumber ? String(apt.floorNumber) : "";
        const phone = (apt.phone || "").toLowerCase();
        const match =
          code.includes(kw) ||
          bName.includes(kw) ||
          owner.includes(kw) ||
          floor === kw ||
          `tầng ${floor}`.includes(kw) ||
          phone.includes(kw);
        if (!match) return false;
      }

      // 3. Lọc theo tòa nhà đã chọn
      if (selectedBuilding !== "all") {
        const bName = (apt.buildingName || "").trim();
        if (bName !== selectedBuilding) return false;
      }
      return true;
    });
  }, [apartments, onlyOccupied, selectedBuilding, searchApartmentTerm]);

  // Gom nhóm căn hộ theo từng Tòa nhà để hiển thị dạng <optgroup>
  const groupedApartments = useMemo(() => {
    const groups = {};
    displayApartments.forEach((apt) => {
      const bName = apt.buildingName || "Tòa nhà khác";
      if (!groups[bName]) groups[bName] = [];
      groups[bName].push(apt);
    });
    return groups;
  }, [displayApartments]);

  // Tìm thông tin căn hộ đang được chọn
  const currentSelectedApt = useMemo(() => {
    if (!formData.apartmentId || !Array.isArray(apartments)) return null;
    return apartments.find((a) => String(a.id) === String(formData.apartmentId)) || null;
  }, [formData.apartmentId, apartments]);

  // Đồng bộ lại tòa nhà khi sửa hoặc chọn căn hộ
  useEffect(() => {
    if (show) {
      if (editingItem && currentSelectedApt?.buildingName) {
        setSelectedBuilding(currentSelectedApt.buildingName);
      }
      setSearchApartmentTerm("");
      setShowApartmentDropdown(false);
    }
  }, [show, editingItem, currentSelectedApt]);

  if (!show) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 560 }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <Wrench size={18} className="text-stone-800" />
            <h3 className="font-semibold text-base">
              {editingItem ? "Cập Nhật Yêu Cầu Kỹ Thuật" : "Tiếp Nhận Sự Cố Kỹ Thuật Mới"}
            </h3>
          </div>
          <button
            type="button"
            className="table-action-btn"
            onClick={onClose}
            disabled={submitting}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="modal-body space-y-4">
            {/* Thanh tìm kiếm nhanh căn hộ (giống bên Thẻ ra vào & Xe) */}
            <div className="resident-search-panel">
              <span className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                <Search size={13} className="text-stone-500" />
                Tìm nhanh căn hộ báo cáo sự cố (Mã căn, tầng, họ tên cư dân):
              </span>
              <div className="resident-search-input-wrap">
                <Search size={14} className="search-icon" />
                <input
                  type="text"
                  className="form-control-input text-xs"
                  placeholder="Gõ mã căn (VD: 105, D3-102), tên cư dân hoặc tầng..."
                  value={searchApartmentTerm}
                  onChange={(e) => {
                    setSearchApartmentTerm(e.target.value);
                    setShowApartmentDropdown(true);
                  }}
                  onFocus={() => setShowApartmentDropdown(true)}
                  disabled={submitting}
                />
                {searchApartmentTerm && (
                  <button
                    type="button"
                    className="resident-search-clear-btn"
                    onClick={() => {
                      setSearchApartmentTerm("");
                      setShowApartmentDropdown(false);
                    }}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {/* Gợi ý danh sách kết quả tìm kiếm nhanh khi gõ */}
              {showApartmentDropdown && searchApartmentTerm.trim() && searchResults.length > 0 && (
                <div className="resident-search-results-list">
                  {searchResults.map((apt) => (
                    <div
                      key={apt.id}
                      className="resident-result-item"
                      onClick={() => {
                        setFormData({ ...formData, apartmentId: apt.id });
                        if (apt.buildingName) setSelectedBuilding(apt.buildingName);
                        setShowApartmentDropdown(false);
                      }}
                    >
                      <div className="resident-result-avatar">
                        {(apt.buildingName || "CH").substring(0, 2).toUpperCase()}
                      </div>
                      <div className="resident-result-info">
                        <div className="resident-result-name flex items-center gap-2">
                          <span className="font-bold text-stone-900">{apt.apartmentCode || `Căn #${apt.id}`}</span>
                          <span className="text-xs text-stone-500">
                            {apt.buildingName} {apt.floorNumber ? `• Tầng ${apt.floorNumber}` : ""}
                          </span>
                        </div>
                        <div className="resident-result-meta">
                          <span>Chủ hộ: <strong>{apt.ownerName || "Chưa có chủ"}</strong></span>
                          {apt.phone && <span>• SĐT: {apt.phone}</span>}
                          <span>
                            • {apt.status === "OWNER_OCCUPIED" ? "Chính chủ" : apt.status === "RENTED" ? "Khách thuê" : "Trống"}
                          </span>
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

            {/* Bộ lọc tòa nhà & Chọn căn hộ */}
            <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl space-y-3">
              <div className="form-grid-2">
                <div className="form-field-group mb-0">
                  <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                    <Building2 size={14} className="text-stone-500" />
                    Lọc Theo Tòa Nhà
                  </label>
                  <select
                    className="form-control-input text-xs"
                    value={selectedBuilding}
                    onChange={(e) => setSelectedBuilding(e.target.value)}
                    disabled={submitting}
                  >
                    <option value="all">
                      -- Tất cả các tòa ({availableBuildings.length} tòa) --
                    </option>
                    {availableBuildings.map((bName) => (
                      <option key={bName} value={bName}>
                        {bName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field-group mb-0">
                  <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                    <Home size={14} className="text-stone-500" />
                    Căn Hộ Báo Cáo Sự Cố *
                  </label>
                  <select
                    className="form-control-input text-xs font-semibold text-stone-900"
                    required
                    value={formData.apartmentId || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, apartmentId: e.target.value })
                    }
                    disabled={submitting}
                  >
                    <option value="">
                      -- Chọn căn hộ ({displayApartments.length} căn khả dụng) --
                    </option>
                    {Object.entries(groupedApartments).map(([bName, aptList]) => (
                      <optgroup key={bName} label={`🏢 ${bName} (${aptList.length} căn)`}>
                        {aptList.map((apt) => (
                          <option key={apt.id} value={apt.id}>
                            {apt.apartmentCode || `Căn #${apt.id}`}
                            {apt.floorNumber ? ` - Tầng ${apt.floorNumber}` : ""}
                            {apt.ownerName ? ` (${apt.ownerName})` : ""}
                            {apt.status === "OWNER_OCCUPIED"
                              ? " [Chính chủ]"
                              : apt.status === "RENTED"
                              ? " [Khách thuê]"
                              : " [Trống]"}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              </div>

              {/* Tùy chọn lọc trạng thái có người ở */}
              <div className="flex items-center justify-between text-xs pt-1 border-t border-stone-200">
                <label className="flex items-center gap-2 cursor-pointer text-stone-700">
                  <input
                    type="checkbox"
                    className="rounded border-stone-300 text-indigo-600 focus:ring-indigo-500"
                    checked={onlyOccupied}
                    onChange={(e) => setOnlyOccupied(e.target.checked)}
                    disabled={submitting}
                  />
                  <span className="font-medium">
                    Chỉ lọc căn hộ đang có người ở ({occupiedCount}/{apartments.length} căn)
                  </span>
                </label>

                {currentSelectedApt && (
                  <span className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                    <CheckCircle2 size={12} />
                    {currentSelectedApt.ownerName || "Cư dân"} ({currentSelectedApt.apartmentCode})
                  </span>
                )}
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Danh Mục Sự Cố *</label>
                <select
                  className="form-control-input"
                  value={formData.category || "WATER"}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value })
                  }
                  disabled={submitting}
                >
                  <option value="WATER">Kỹ thuật nước (Đường ống, vòi sen, rò rỉ)</option>
                  <option value="ELECTRICITY">Hệ thống điện (Aptomat, chập điện, bóng đèn)</option>
                  <option value="AIR_CONDITIONER">Điều hòa & Thông gió</option>
                  <option value="INTERNET">Mạng & Internet tòa nhà</option>
                  <option value="DOOR_LOCK">Khóa cửa & An ninh</option>
                  <option value="OTHER">Sự cố kỹ thuật khác</option>
                </select>
              </div>

              <div className="form-field-group">
                <label>Mức Độ Ưu Tiên *</label>
                <select
                  className="form-control-input"
                  value={formData.priority || "MEDIUM"}
                  onChange={(e) =>
                    setFormData({ ...formData, priority: e.target.value })
                  }
                  disabled={submitting}
                >
                  <option value="LOW">Thấp (Trong vòng 48h)</option>
                  <option value="MEDIUM">Bình thường (Trong vòng 24h)</option>
                  <option value="HIGH">Ưu tiên cao (Trong ngày)</option>
                  <option value="URGENT">Khẩn cấp (Cần xử lý ngay)</option>
                </select>
              </div>
            </div>

            <div className="form-field-group">
              <label>Tiêu Đề Sự Cố *</label>
              <input
                type="text"
                required
                placeholder="VD: Rò rỉ van khóa nước ban công, hỏng aptomat phòng khách..."
                className="form-control-input"
                value={formData.title || ""}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                disabled={submitting}
              />
            </div>

            <div className="form-field-group">
              <label>Mô Tả Chi Tiết Hiện Tượng</label>
              <textarea
                rows={3}
                placeholder="Mô tả cụ thể hiện tượng, vị trí sự cố và khung giờ cư dân có thể đón thợ kỹ thuật..."
                className="form-control-input py-2"
                value={formData.description || ""}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                disabled={submitting}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="btn-brand-primary"
              disabled={submitting}
            >
              {submitting ? "Đang xử lý..." : "Tạo Yêu Cầu Kỹ Thuật"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

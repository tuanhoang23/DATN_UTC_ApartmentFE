import React, { useMemo, useState, useEffect } from "react";
import { X, Calculator, CreditCard, Sparkles, Building2, Home, CheckCircle2, Search } from "lucide-react";
import vehicleApi, { calculateVehicleMonthlyFee } from "../../api/vehicleApi";
import invoiceApi from "../../api/invoiceApi";
import extraFeeApi from "../../api/extraFeeApi";

export default function InvoiceFormModal({
  show,
  onClose,
  editingItem,
  formData,
  setFormData,
  onSubmit,
  buildings = [],
  apartments = [],
  submitting = false,
}) {
  const [selectedBuilding, setSelectedBuilding] = useState("all");
  const [onlyOccupied, setOnlyOccupied] = useState(true);
  const [searchApartmentTerm, setSearchApartmentTerm] = useState("");
  const [showApartmentDropdown, setShowApartmentDropdown] = useState(false);
  const [loadingAutoFees, setLoadingAutoFees] = useState(false);
  const [parkingFeeStatus, setParkingFeeStatus] = useState(editingItem ? "SAVED" : null);
  const [facilityFeeStatus, setFacilityFeeStatus] = useState(editingItem ? "SAVED" : null);
  const [otherFeeStatus, setOtherFeeStatus] = useState(editingItem ? "SAVED" : null);
  const [pendingExtraFees, setPendingExtraFees] = useState([]);

  useEffect(() => {
    if (show) {
      if (editingItem && formData.buildingName) {
        setSelectedBuilding(formData.buildingName);
      } else {
        setSelectedBuilding("all");
        setOnlyOccupied(true);
      }
      setSearchApartmentTerm("");
      setShowApartmentDropdown(false);
      setParkingFeeStatus(editingItem ? "SAVED" : null);
      setFacilityFeeStatus(editingItem ? "SAVED" : null);
      setOtherFeeStatus(editingItem ? "SAVED" : null);
      setPendingExtraFees([]);
    }
  }, [show, editingItem]);

  // 1. Danh sách tòa nhà: Ưu tiên props buildings, tự động trích xuất dự phòng từ apartments nếu rỗng
  const availableBuildings = useMemo(() => {
    const list = [];
    const seenNames = new Set();

    if (Array.isArray(buildings) && buildings.length > 0) {
      buildings.forEach((b) => {
        const bName = (b.name || b.buildingName || "").trim();
        if (bName && !seenNames.has(bName.toLowerCase())) {
          seenNames.add(bName.toLowerCase());
          list.push({
            id: b.id,
            name: bName,
            buildingName: bName,
            buildingCode: b.buildingCode || b.code || "",
          });
        }
      });
    }

    if (Array.isArray(apartments) && apartments.length > 0) {
      apartments.forEach((apt) => {
        const bName = (apt.buildingName || "").trim();
        if (bName && !seenNames.has(bName.toLowerCase())) {
          seenNames.add(bName.toLowerCase());
          list.push({
            id: apt.buildingId || null,
            name: bName,
            buildingName: bName,
            buildingCode: "",
          });
        }
      });
    }

    return list;
  }, [buildings, apartments]);

  // Đếm số căn hộ đang có người ở (chính chủ hoặc khách thuê)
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

  // 2. Danh sách căn hộ hiển thị trong dropdown theo Tòa nhà, Trạng thái có người ở và Từ khóa tìm kiếm
  const displayApartments = useMemo(() => {
    if (!Array.isArray(apartments)) return [];
    return apartments.filter((apt) => {
      // Lọc trạng thái có người ở
      const isOccupied =
        apt.status === "OWNER_OCCUPIED" || apt.status === "RENTED";
      if (onlyOccupied && !isOccupied) return false;

      // Lọc theo từ khóa tìm kiếm nhanh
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

      // Lọc theo tòa nhà đã chọn
      const filterB =
        selectedBuilding !== "all"
          ? selectedBuilding
          : (formData?.buildingName && formData.buildingName !== "all" ? formData.buildingName : null);

      if (filterB) {
        const selectedName = filterB.trim().toLowerCase();
        if (!apt.buildingName || apt.buildingName.trim().toLowerCase() !== selectedName) {
          return false;
        }
      }
      return true;
    });
  }, [apartments, onlyOccupied, selectedBuilding, formData?.buildingName, searchApartmentTerm]);

  // 3. Gom nhóm căn hộ theo từng Tòa nhà để hiển thị dạng <optgroup>
  const groupedApartments = useMemo(() => {
    const groups = {};
    displayApartments.forEach((apt) => {
      const bName = apt.buildingName || "Tòa nhà khác";
      if (!groups[bName]) groups[bName] = [];
      groups[bName].push(apt);
    });
    return groups;
  }, [displayApartments]);

  // Hàm tự động tính toán toàn bộ các loại phí (Phí quản lý, Phí gửi xe, Phí đặt tiện ích, Chi phí khác)
  const autoCalculateAllFees = async (apartment, currentMonthStr) => {
    if (!apartment) return;

    // 1. Phí quản lý: Diện tích * 15.000đ/m2 (hoặc 1.200.000đ tiêu chuẩn)
    const area = Number(apartment.area) || 0;
    const autoManagementFee = area > 0 ? Math.round(area * 15000) : 1200000;

    let autoVehicleFee = 0;
    let autoFacilityFee = 0;
    let autoOtherFee = 0;
    let fetchedPendingList = [];

    setLoadingAutoFees(true);
    try {
      // 2. Phí gửi xe: Gọi API backend tính phí xe active của căn hộ
      try {
        const resFee = await vehicleApi.calculateFee(apartment.id);
        const rawFee = resFee?.data?.data !== undefined ? resFee.data.data : resFee?.data;
        if (typeof rawFee === "number") {
          autoVehicleFee = rawFee;
        } else if (rawFee !== null && !isNaN(Number(rawFee))) {
          autoVehicleFee = Number(rawFee);
        }
      } catch (errFee) {
        console.warn("Lỗi calculateFee, fallback sang getByApartmentId:", errFee);
        try {
          const resVehicles = await vehicleApi.getByApartmentId(apartment.id);
          const list = Array.isArray(resVehicles?.data)
            ? resVehicles.data
            : Array.isArray(resVehicles?.data?.data)
            ? resVehicles.data.data
            : [];
          if (list && list.length > 0) {
            autoVehicleFee = list
              .filter((v) => v.status === "ACTIVE")
              .reduce((sum, v) => sum + calculateVehicleMonthlyFee(v.vehicleType), 0);
          }
        } catch (vErr) {
          console.warn("Lỗi quét danh sách xe:", vErr);
        }
      }

      // 3. Phí đặt tiện ích: Gọi API backend tính tổng phí đặt sân / tiện ích trong tháng
      try {
        const resFacility = await invoiceApi.getFacilityFee(apartment.id, currentMonthStr);
        const rawFac = resFacility?.data?.data !== undefined ? resFacility.data.data : resFacility?.data;
        if (typeof rawFac === "number") {
          autoFacilityFee = rawFac;
        } else if (rawFac !== null && !isNaN(Number(rawFac))) {
          autoFacilityFee = Number(rawFac);
        }
      } catch (fErr) {
        console.warn("Chưa có lượt đặt tiện ích:", fErr);
      }

      // 4. Chi phí khác: Tự động gom từ bảng extra_fees (các khoản chờ thu PENDING)
      try {
        const resExtra = await extraFeeApi.getPending(apartment.id, currentMonthStr);
        const listExtra = Array.isArray(resExtra?.data?.data)
          ? resExtra.data.data
          : Array.isArray(resExtra?.data)
          ? resExtra.data
          : [];
        fetchedPendingList = listExtra;
        if (listExtra && listExtra.length > 0) {
          autoOtherFee = listExtra.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
        }
      } catch (eErr) {
        console.warn("Chưa có chi phí phát sinh chờ thu:", eErr);
      }
    } finally {
      setLoadingAutoFees(false);
    }

    setPendingExtraFees(fetchedPendingList);

    // Cập nhật tất cả các trường phí vào form đồng bộ
    setFormData((prev) => ({
      ...prev,
      apartmentId: apartment.id,
      apartmentCode:
        apartment.apartmentCode || apartment.code || apartment.roomNumber || `Căn #${apartment.id}`,
      residentName:
        apartment.ownerName || apartment.residentName || prev.residentName || "",
      phone: apartment.phone || prev.phone || "",
      buildingName: prev.buildingName || apartment.buildingName || "",
      managementFee: autoManagementFee,
      vehicleFee: autoVehicleFee,
      facilityFee: autoFacilityFee,
      otherFee: autoOtherFee,
      electricityFee: 0,
      waterFee: 0,
    }));

    setParkingFeeStatus(autoVehicleFee > 0 ? "AUTO" : "ZERO");
    setFacilityFeeStatus(autoFacilityFee > 0 ? "AUTO" : "ZERO");
    setOtherFeeStatus(autoOtherFee > 0 ? "AUTO" : "ZERO");
  };

  // Xử lý khi chọn căn hộ từ dropdown
  const handleSelectApartment = (aptId) => {
    if (!aptId) {
      setFormData((prev) => ({
        ...prev,
        apartmentId: "",
        apartmentCode: "",
        residentName: "",
        phone: "",
        managementFee: 0,
        vehicleFee: 0,
        facilityFee: 0,
        otherFee: 0,
        electricityFee: 0,
        waterFee: 0,
      }));
      setParkingFeeStatus(null);
      setFacilityFeeStatus(null);
      setOtherFeeStatus(null);
      setPendingExtraFees([]);
      return;
    }

    // Ngăn chặn gọi lại tính toán nếu chọn đúng căn hộ đang chọn
    if (formData.apartmentId && String(formData.apartmentId) === String(aptId)) {
      return;
    }

    const selected =
      displayApartments.find((a) => String(a.id) === String(aptId)) ||
      (apartments || []).find((a) => String(a.id) === String(aptId));

    if (selected) {
      if (selected.buildingName) {
        setSelectedBuilding(selected.buildingName);
      }
      if (!editingItem) {
        autoCalculateAllFees(selected, formData.month);
      } else {
        setFormData((prev) => ({
          ...prev,
          apartmentId: selected.id,
          apartmentCode:
            selected.apartmentCode || selected.code || selected.roomNumber || `Căn #${selected.id}`,
          residentName:
            selected.ownerName || selected.residentName || prev.residentName || "",
          phone: selected.phone || prev.phone || "",
          buildingName: selected.buildingName || prev.buildingName || "",
        }));
      }
    }
  };

  // Xử lý thêm chi phí cấp thẻ nhanh thủ công
  const handleAddPresetOtherFee = (amount, note) => {
    setFormData((prev) => {
      const current = Number(prev.otherFee) || 0;
      const nextFee = amount === 0 ? 0 : current + amount;
      const currentDesc = prev.description ? `${prev.description}; ` : "";
      return {
        ...prev,
        otherFee: nextFee,
        description: amount === 0 ? "" : `${currentDesc}${note}`,
      };
    });
    setOtherFeeStatus("MANUAL");
  };

  // Tính tổng tiền dự tính: Phí quản lý + Phí gửi xe + Phí đặt tiện ích + Phí khác
  const calculatedTotal =
    (Number(formData?.managementFee) || 0) +
    (Number(formData?.vehicleFee) || 0) +
    (Number(formData?.facilityFee) || 0) +
    (Number(formData?.otherFee) || 0);

  if (!show) return null;

  return (
    <div className="modal-overlay" onClick={() => onClose()}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 580 }}
      >
        <div className="modal-header">
          <h3>
            {editingItem
              ? "Chỉnh Sửa Hóa Đơn Thu Phí"
              : "Lập Hóa Đơn Thu Phí Mới"}
          </h3>
          <button
            type="button"
            className="table-action-btn"
            onClick={() => onClose()}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="modal-body space-y-3.5">
            {/* Thanh tìm kiếm nhanh căn hộ (giống bên Thẻ ra vào & Xe) */}
            {!editingItem && (
              <div className="resident-search-panel">
                <span className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                  <Search size={13} className="text-stone-500" />
                  Tìm nhanh căn hộ thu phí (Mã căn, tầng, họ tên chủ hộ/cư dân):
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
                          handleSelectApartment(apt.id);
                          if (apt.buildingName) setSelectedBuilding(apt.buildingName);
                          setShowApartmentDropdown(false);
                        }}
                      >
                        <div className="resident-result-avatar">
                          {(apt.buildingName || "CH").substring(0, 2).toUpperCase()}
                        </div>
                        <div className="resident-result-info">
                          <div className="resident-result-name flex items-center gap-2">
                            <span className="font-bold text-stone-900">
                              {apt.apartmentCode || apt.code || `Căn #${apt.id}`}
                            </span>
                            <span className="text-xs text-stone-500">
                              {apt.buildingName} {apt.floorNumber ? `• Tầng ${apt.floorNumber}` : ""}
                            </span>
                          </div>
                          <div className="resident-result-meta">
                            <span>Chủ hộ: <strong>{apt.ownerName || apt.residentName || "Chưa có chủ"}</strong></span>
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
            )}

            {/* Hàng 1: Bộ lọc Tòa nhà & Chọn căn hộ có người ở */}
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl space-y-2.5">
              <div className="form-grid-2">
                <div className="form-field-group mb-0">
                  <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                    <Building2 size={14} className="text-stone-500" />
                    Lọc Theo Tòa Nhà
                  </label>
                  {editingItem ? (
                    <input
                      type="text"
                      disabled
                      className="form-control-input text-xs bg-stone-100 text-stone-600 cursor-not-allowed"
                      value={formData.buildingName}
                    />
                  ) : (
                    <select
                      className="form-control-input text-xs"
                      value={selectedBuilding}
                      onChange={(e) => {
                        const newBuilding = e.target.value;
                        setSelectedBuilding(newBuilding);
                        setFormData((prev) => ({
                          ...prev,
                          buildingName: newBuilding === "all" ? "" : newBuilding,
                          apartmentId: "",
                          apartmentCode: "",
                          residentName: "",
                          phone: "",
                          managementFee: 0,
                          vehicleFee: 0,
                          facilityFee: 0,
                          otherFee: 0,
                        }));
                        setParkingFeeStatus(null);
                        setFacilityFeeStatus(null);
                        setOtherFeeStatus(null);
                        setPendingExtraFees([]);
                      }}
                    >
                      <option value="all">
                        -- Tất cả các tòa ({availableBuildings.length} tòa) --
                      </option>
                      {availableBuildings.map((b) => {
                        const bName = b.name || b.buildingName;
                        const bCode = b.buildingCode || b.code;
                        return (
                          <option key={b.id || bName} value={bName}>
                            {bName} {bCode && bCode !== bName ? `(${bCode})` : ""}
                          </option>
                        );
                      })}
                    </select>
                  )}
                </div>

                <div className="form-field-group mb-0">
                  <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                    <Home size={14} className="text-stone-500" />
                    Căn Hộ Thu Phí *
                  </label>
                  {editingItem ? (
                    <input
                      type="text"
                      disabled
                      className="form-control-input text-xs bg-stone-100 text-stone-600 font-semibold cursor-not-allowed"
                      value={formData.apartmentCode}
                    />
                  ) : (
                    <select
                      required
                      className="form-control-input text-xs font-semibold text-stone-900"
                      value={formData.apartmentId || ""}
                      onChange={(e) => handleSelectApartment(e.target.value)}
                    >
                      <option value="">
                        -- Chọn căn hộ ({displayApartments.length} căn khả dụng) --
                      </option>
                      {Object.entries(groupedApartments).map(([bName, aptList]) => (
                        <optgroup key={bName} label={`🏢 ${bName} (${aptList.length} căn)`}>
                          {aptList.map((a) => {
                            const code = a.apartmentCode || a.code || a.roomNumber || `Căn #${a.id}`;
                            const floor = a.floorNumber ? ` - Tầng ${a.floorNumber}` : "";
                            const owner = a.ownerName || a.residentName ? ` (${a.ownerName || a.residentName})` : "";
                            const statusLabel =
                              a.status === "OWNER_OCCUPIED"
                                ? " [Chính chủ]"
                                : a.status === "RENTED"
                                ? " [Khách thuê]"
                                : " [Trống]";
                            return (
                              <option key={a.id} value={a.id}>
                                {code}{floor}{owner}{statusLabel}
                              </option>
                            );
                          })}
                        </optgroup>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Tùy chọn lọc trạng thái có người ở */}
              {!editingItem && (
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

                  {formData.apartmentCode && (
                    <span className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                      <CheckCircle2 size={12} />
                      {formData.residentName || "Cư dân"} ({formData.apartmentCode})
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Hàng 2: Tên cư dân & Kỳ thu phí */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Tên Chủ Hộ / Cư Dân</label>
                <input
                  type="text"
                  placeholder="VD: Nguyễn Văn An"
                  className="form-control-input"
                  value={formData.residentName || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, residentName: e.target.value }))
                  }
                />
              </div>


              <div className="form-field-group">
                <label>Kỳ Thu Phí (Tháng/Năm) *</label>
                <input
                  type="text"
                  required
                  placeholder="VD: 11/2026 hoặc 2026-11"
                  className="form-control-input"
                  value={formData.month}
                  onChange={(e) => {
                    const nextMonth = e.target.value;
                    setFormData((prev) => ({ ...prev, month: nextMonth }));
                  }}
                  onBlur={() => {
                    // Khi rời khỏi ô nhập tháng, cập nhật lại phí nếu đã chọn căn hộ
                    if (formData.apartmentId && !editingItem && formData.month) {
                      const selectedApt = (apartments || []).find(
                        (a) => String(a.id) === String(formData.apartmentId)
                      );
                      if (selectedApt) {
                        autoCalculateAllFees(selectedApt, formData.month);
                      }
                    }
                  }}
                />
              </div>
            </div>

            {/* Hàng 3: Phí quản lý & Phí gửi xe (Thẳng hàng tuyệt đối) */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label className="flex items-center justify-between">
                  <span>Phí Quản Lý Dịch Vụ (₫) *</span>
                  {formData.apartmentId && (
                    <span className="text-[11px] font-normal text-emerald-600">✓ Tự tính</span>
                  )}
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="1000"
                  className="form-control-input"
                  value={formData.managementFee}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      managementFee: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>

              <div className="form-field-group">
                <label className="flex items-center justify-between">
                  <span>Phí Gửi Xe (₫)</span>
                  {loadingAutoFees ? (
                    <span className="text-[11px] font-normal text-stone-400">Đang tính...</span>
                  ) : parkingFeeStatus === "AUTO" ? (
                    <span className="text-[11px] font-normal text-emerald-600">✓ Theo xe active</span>
                  ) : parkingFeeStatus === "ZERO" ? (
                    <span className="text-[11px] font-normal text-stone-400">(0 xe)</span>
                  ) : null}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  className="form-control-input"
                  placeholder={loadingAutoFees ? "Đang tính..." : "0"}
                  value={formData.vehicleFee}
                  onChange={(e) => {
                    setFormData((prev) => ({
                      ...prev,
                      vehicleFee: e.target.value === "" ? "" : Number(e.target.value) || 0,
                    }));
                    setParkingFeeStatus("MANUAL");
                  }}
                />
              </div>
            </div>

            {/* Hàng 4: Phí đặt tiện ích & Chi phí khác (Thẳng hàng tuyệt đối) */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label className="flex items-center justify-between">
                  <span>Phí Đặt Tiện Ích (₫)</span>
                  {loadingAutoFees ? (
                    <span className="text-[11px] font-normal text-stone-400">Đang tính...</span>
                  ) : facilityFeeStatus === "AUTO" ? (
                    <span className="text-[11px] font-normal text-emerald-600">✓ Theo lượt đặt</span>
                  ) : facilityFeeStatus === "ZERO" ? (
                    <span className="text-[11px] font-normal text-stone-400">(0 lượt)</span>
                  ) : null}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  className="form-control-input"
                  placeholder={loadingAutoFees ? "Đang tính..." : "0"}
                  value={formData.facilityFee ?? 0}
                  onChange={(e) => {
                    setFormData((prev) => ({
                      ...prev,
                      facilityFee: e.target.value === "" ? 0 : Number(e.target.value) || 0,
                    }));
                    setFacilityFeeStatus("MANUAL");
                  }}
                />
              </div>

              <div className="form-field-group">
                <label className="flex items-center justify-between">
                  <span>Chi Phí Khác (₫)</span>
                  {loadingAutoFees ? (
                    <span className="text-[11px] font-normal text-stone-400">Đang tính...</span>
                  ) : otherFeeStatus === "AUTO" ? (
                    <span className="text-[11px] font-normal text-emerald-600">✓ Tự tính ({pendingExtraFees.length} khoản)</span>
                  ) : otherFeeStatus === "ZERO" ? (
                    <span className="text-[11px] font-normal text-stone-400">(0 khoản)</span>
                  ) : (
                    <span className="text-[11px] font-normal text-stone-400">Cấp thẻ / phát sinh</span>
                  )}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  className="form-control-input"
                  placeholder="0"
                  value={formData.otherFee ?? 0}
                  onChange={(e) => {
                    setFormData((prev) => ({
                      ...prev,
                      otherFee: e.target.value === "" ? 0 : Number(e.target.value) || 0,
                    }));
                    setOtherFeeStatus("MANUAL");
                  }}
                />
              </div>
            </div>

            {/* Danh sách các khoản chi phí phát sinh chờ thu (Nếu có) */}
            {pendingExtraFees && pendingExtraFees.length > 0 && (
              <div className="p-2.5 bg-amber-50/70 border border-amber-200/80 rounded-lg text-xs text-amber-900 space-y-1.5">
                <div className="font-semibold flex items-center gap-1.5 text-amber-800">
                  <Sparkles size={13} className="text-amber-600" />
                  Các khoản phát sinh chờ thu trong tháng ({pendingExtraFees.length}):
                </div>
                <div className="space-y-1">
                  {pendingExtraFees.map((fee, idx) => (
                    <div
                      key={fee.id || idx}
                      className="flex items-center justify-between pl-2.5 py-0.5 border-l-2 border-amber-400 text-[11px]"
                    >
                      <span className="font-medium text-stone-700">
                        {fee.title} {fee.note ? `(${fee.note})` : ""}
                      </span>
                      <span className="font-mono font-semibold text-amber-800">
                        {Number(fee.amount).toLocaleString()} ₫
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Gợi ý thêm nhanh chi phí khác (VD: Cấp thẻ cư dân, thẻ xe) */}
            <div className="p-2.5 bg-stone-50 border border-dashed border-stone-200 rounded-lg flex flex-wrap items-center gap-2 text-xs">
              <span className="text-stone-500 font-medium flex items-center gap-1">
                <CreditCard size={13} className="text-stone-400" />
                Thêm nhanh thủ công:
              </span>
              <button
                type="button"
                className="px-2 py-0.5 bg-white border border-stone-200 rounded hover:bg-stone-100 text-stone-700 transition-colors"
                onClick={() => handleAddPresetOtherFee(50000, "Cấp lại thẻ cư dân (50.000₫)")}
              >
                +50k Thẻ cư dân
              </button>
              <button
                type="button"
                className="px-2 py-0.5 bg-white border border-stone-200 rounded hover:bg-stone-100 text-stone-700 transition-colors"
                onClick={() => handleAddPresetOtherFee(50000, "Cấp lại thẻ gửi xe (50.000₫)")}
              >
                +50k Thẻ xe
              </button>
              {Number(formData.otherFee) > 0 && (
                <button
                  type="button"
                  className="px-2 py-0.5 bg-rose-50 border border-rose-200 rounded hover:bg-rose-100 text-rose-600 transition-colors"
                  onClick={() => handleAddPresetOtherFee(0, "")}
                >
                  Xóa về 0
                </button>
              )}
            </div>

            {/* Hàng 5: Hạn thanh toán & Trạng thái */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Hạn Thanh Toán</label>
                <input
                  type="date"
                  className="form-control-input"
                  style={{ cursor: "pointer" }}
                  value={(() => {
                    const raw = String(formData.dueDate || "").trim();
                    if (!raw) return "";
                    if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.substring(0, 10);
                    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(raw)) {
                      const [d, m, y] = raw.split("/");
                      return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
                    }
                    return "";
                  })()}
                  onKeyDown={(e) => e.preventDefault()}
                  onClick={(e) => {
                    try {
                      e.currentTarget.showPicker?.();
                    } catch {
                      // Fallback for browsers without showPicker
                    }
                  }}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, dueDate: e.target.value }))
                  }
                />
              </div>

              <div className="form-field-group">
                <label>Trạng Thái Thanh Toán</label>
                <select
                  className="form-control-input"
                  value={formData.status || "UNPAID"}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, status: e.target.value }))
                  }
                >
                  <option value="UNPAID">Chờ thanh toán</option>
                  <option value="PAID">Đã thanh toán</option>
                  <option value="OVERDUE">Quá hạn nợ</option>
                </select>
              </div>
            </div>

            {/* Hàng 6: Ghi chú diễn giải */}
            <div className="form-field-group">
              <label>Ghi Chú / Diễn Giải Chi Phí</label>
              <input
                type="text"
                placeholder="VD: Thu phí tháng 11, phí đặt sân tennis, cấp lại thẻ cư dân..."
                className="form-control-input"
                value={formData.description || ""}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, description: e.target.value }))
                }
              />
            </div>

            {/* Tổng cộng dự tính */}
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg flex items-center justify-between text-xs mt-1">
              <span className="flex items-center gap-1.5 text-stone-600 font-medium">
                <Calculator size={15} className="text-stone-500" />
                Tổng giá trị hóa đơn dự tính:
              </span>
              <span className="font-mono font-bold text-sm text-stone-900">
                {calculatedTotal.toLocaleString()} ₫
              </span>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onClose()}
              disabled={submitting}
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="btn-brand-primary"
              disabled={submitting}
            >
              {submitting
                ? "Đang lưu..."
                : editingItem
                ? "Cập Nhật Hóa Đơn"
                : "Tạo Hóa Đơn"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

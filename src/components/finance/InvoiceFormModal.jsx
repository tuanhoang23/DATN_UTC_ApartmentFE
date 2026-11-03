import { useMemo } from "react";
import { X, Calculator } from "lucide-react";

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
  // Lọc danh sách căn hộ theo tòa nhà đang chọn (nếu có)
  const selectedBuildingName = formData?.buildingName;
  const filteredApartments = useMemo(() => {
    if (!selectedBuildingName) return apartments;
    return apartments.filter(
      (a) =>
        !a.buildingName ||
        a.buildingName.toLowerCase() === selectedBuildingName.toLowerCase()
    );
  }, [apartments, selectedBuildingName]);

  // Xử lý khi chọn căn hộ từ dropdown
  const handleSelectApartment = (aptId) => {
    const selected = apartments.find((a) => String(a.id) === String(aptId));
    if (selected) {
      setFormData({
        ...formData,
        apartmentId: selected.id,
        apartmentCode:
          selected.apartmentCode || selected.code || selected.roomNumber || "",
        residentName:
          selected.ownerName || selected.residentName || formData.residentName,
        phone: selected.phone || formData.phone,
        buildingName: selected.buildingName || formData.buildingName,
      });
    } else {
      setFormData({
        ...formData,
        apartmentId: "",
        apartmentCode: "",
      });
    }
  };

  // Tính tổng tiền dự tính
  const calculatedTotal =
    (Number(formData?.managementFee) || 0) +
    (Number(formData?.vehicleFee) || 0) +
    (Number(formData?.electricityFee) || 0) +
    (Number(formData?.waterFee) || 0) +
    (Number(formData?.otherFee) || 0);

  if (!show) return null;

  return (
    <div className="modal-overlay" onClick={() => onClose()}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 560 }}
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
          <div className="modal-body">
            {/* Hàng 1: Chọn Tòa nhà & Căn hộ */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Tòa Nhà *</label>
                {editingItem ? (
                  <input
                    type="text"
                    disabled
                    className="form-control-input bg-stone-100 text-stone-600 cursor-not-allowed"
                    value={formData.buildingName}
                  />
                ) : (
                  <select
                    className="form-control-input"
                    value={formData.buildingName}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        buildingName: e.target.value,
                      })
                    }
                  >
                    <option value="">-- Chọn tòa nhà --</option>
                    {buildings.map((b) => (
                      <option key={b.id || b.name} value={b.name}>
                        {b.name} {b.code ? `(${b.code})` : ""}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="form-field-group">
                <label>Căn Hộ *</label>
                {editingItem ? (
                  <input
                    type="text"
                    disabled
                    className="form-control-input bg-stone-100 text-stone-600 font-semibold cursor-not-allowed"
                    value={formData.apartmentCode}
                  />
                ) : (
                  <select
                    required
                    className="form-control-input font-medium"
                    value={formData.apartmentId || ""}
                    onChange={(e) => handleSelectApartment(e.target.value)}
                  >
                    <option value="">-- Chọn căn hộ --</option>
                    {filteredApartments.map((a) => {
                      const code = a.apartmentCode || a.code || a.roomNumber || `Căn #${a.id}`;
                      const owner = a.ownerName || a.residentName ? ` - ${a.ownerName || a.residentName}` : "";
                      return (
                        <option key={a.id} value={a.id}>
                          {code} {owner}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>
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
                    setFormData({ ...formData, residentName: e.target.value })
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
                  onChange={(e) =>
                    setFormData({ ...formData, month: e.target.value })
                  }
                />
              </div>
            </div>

            {/* Hàng 3: Phí quản lý & Phí gửi xe */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Phí Quản Lý Dịch Vụ (₫) *</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="1000"
                  className="form-control-input"
                  value={formData.managementFee}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      managementFee: Number(e.target.value) || 0,
                    })
                  }
                />
              </div>

              <div className="form-field-group">
                <label>Phí Gửi Xe (₫)</label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  className="form-control-input"
                  value={formData.vehicleFee}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      vehicleFee: Number(e.target.value) || 0,
                    })
                  }
                />
              </div>
            </div>

            {/* Hàng 4: Tiền điện & Tiền nước */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Tiền Điện Tiêu Thụ (₫)</label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  className="form-control-input"
                  value={formData.electricityFee}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      electricityFee: Number(e.target.value) || 0,
                    })
                  }
                />
              </div>

              <div className="form-field-group">
                <label>Tiền Nước Tiêu Thụ (₫)</label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  className="form-control-input"
                  value={formData.waterFee}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      waterFee: Number(e.target.value) || 0,
                    })
                  }
                />
              </div>
            </div>

            {/* Hàng 5: Hạn thanh toán & Trạng thái */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Hạn Thanh Toán</label>
                <input
                  type="text"
                  placeholder="VD: 30/11/2026 hoặc 2026-11-30"
                  className="form-control-input"
                  value={formData.dueDate || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, dueDate: e.target.value })
                  }
                />
              </div>

              <div className="form-field-group">
                <label>Trạng Thái Thanh Toán</label>
                <select
                  className="form-control-input"
                  value={formData.status || "UNPAID"}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value })
                  }
                >
                  <option value="UNPAID">Chờ thanh toán</option>
                  <option value="PARTIALLY_PAID">Thanh toán 1 phần</option>
                  <option value="PAID">Đã thanh toán</option>
                  <option value="OVERDUE">Quá hạn nợ</option>
                </select>
              </div>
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

import React, { useState } from "react";
import { Car, X, Info, CheckCircle2, Clock } from "lucide-react";
import { calculateVehicleMonthlyFee } from "../../api/vehicleApi";

export default function ResidentRegisterVehicleModal({
  isOpen,
  onClose,
  onSubmit,
  submitting,
  apartmentCode = "A-1204",
}) {
  const initialForm = {
    licensePlate: "",
    vehicleType: "MOTORBIKE",
    brand: "",
    color: "",
    status: "PENDING", 
  };

  const [formData, setFormData] = useState(initialForm);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      licensePlate: formData.licensePlate.trim().toUpperCase(),
    });
  };

  const currentFee = calculateVehicleMonthlyFee(formData.vehicleType);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 540 }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <Car size={18} className="text-stone-800" />
            <h3 className="font-semibold text-base text-stone-900">
              Đăng Ký Phương Tiện & Cấp Thẻ Xe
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
            {/* Thông tin căn hộ đăng ký */}
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl flex items-center justify-between text-xs">
              <div>
                <span className="text-stone-500 block">Đăng ký cho căn hộ:</span>
                <strong className="text-stone-900 font-bold text-sm">
                  {apartmentCode} (Căn hộ chính chủ)
                </strong>
              </div>
              <span className="status-pill status-paid">Xác thực cư dân</span>
            </div>

            {/* Biển số xe & Loại xe */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>
                  Biển số xe <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  className="form-control-input font-mono font-bold tracking-wider"
                  placeholder="Ví dụ: 30G-888.99 hoặc 29H1-567.89"
                  value={formData.licensePlate}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      licensePlate: e.target.value.toUpperCase(),
                    })
                  }
                  required
                />
                <span className="text-[11px] text-stone-500 mt-1">
                  Nhập đúng định dạng trên đăng ký xe
                </span>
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
                  <option value="MOTORBIKE">Xe máy (100.000 đ/tháng)</option>
                  <option value="CAR">Xe Ô tô (1.200.000 đ/tháng)</option>
                  <option value="ELECTRIC_BIKE">Xe đạp điện (50.000 đ/tháng)</option>
                  <option value="BICYCLE">Xe đạp (50.000 đ/tháng)</option>
                </select>
              </div>
            </div>

            {/* Hãng xe & Màu sắc */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>
                  Hãng / Dòng xe <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  className="form-control-input"
                  placeholder="Ví dụ: Honda SH, Mazda CX-5, VinFast"
                  value={formData.brand}
                  onChange={(e) =>
                    setFormData({ ...formData, brand: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-field-group">
                <label>Màu sắc phương tiện</label>
                <input
                  type="text"
                  className="form-control-input"
                  placeholder="Ví dụ: Trắng, Đen, Xanh, Đỏ"
                  value={formData.color}
                  onChange={(e) =>
                    setFormData({ ...formData, color: e.target.value })
                  }
                />
              </div>
            </div>

            {/* Trạng thái gửi yêu cầu (PENDING hoặc ACTIVE theo yêu cầu người dùng) */}
            <div className="form-field-group">
              <label className="flex items-center justify-between">
                <span>Trạng thái gửi yêu cầu</span>
                <span className="text-[11px] text-stone-500">Tùy chọn quy trình</span>
              </label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <button
                  type="button"
                  className={`p-2.5 rounded-lg border text-left flex items-start gap-2 transition ${
                    formData.status === "PENDING"
                      ? "border-amber-500 bg-amber-50/50 text-amber-900"
                      : "border-stone-200 bg-white hover:bg-stone-50 text-stone-700"
                  }`}
                  onClick={() => setFormData({ ...formData, status: "PENDING" })}
                >
                  <Clock size={16} className="text-amber-600 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-xs">Chờ BQL duyệt (PENDING)</div>
                    <div className="text-[11px] text-stone-500 leading-tight mt-0.5">
                      Gửi đơn chờ lễ tân/an ninh xét chỗ đỗ
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  className={`p-2.5 rounded-lg border text-left flex items-start gap-2 transition ${
                    formData.status === "ACTIVE"
                      ? "border-emerald-500 bg-emerald-50/50 text-emerald-900"
                      : "border-stone-200 bg-white hover:bg-stone-50 text-stone-700"
                  }`}
                  onClick={() => setFormData({ ...formData, status: "ACTIVE" })}
                >
                  <CheckCircle2 size={16} className="text-emerald-600 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-xs">Kích hoạt ngay (ACTIVE)</div>
                    <div className="text-[11px] text-stone-500 leading-tight mt-0.5">
                      Đăng ký trực tiếp vào hệ thống
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Thông tin biểu phí */}
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl flex items-center justify-between text-xs">
              <div className="space-y-0.5">
                <span className="font-semibold text-stone-900 block">
                  Phí trông giữ xe tháng:
                </span>
                <span className="text-stone-500 text-[11px]">
                  Tính từ ngày kích hoạt và cộng vào kỳ hóa đơn tiếp theo
                </span>
              </div>
              <div className="font-mono font-bold text-stone-900 text-sm">
                {currentFee.toLocaleString("vi-VN")} đ / tháng
              </div>
            </div>

            {/* Hướng dẫn nhận thẻ */}
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <Info size={14} className="text-blue-600" /> Hướng dẫn nhận thẻ từ:
              </div>
              <div className="text-[11px] text-blue-800 leading-relaxed">
                Sau khi Ban quản lý xét duyệt thông tin và phân bổ vị trí đỗ, bạn sẽ nhận được thông báo để tới quầy Lễ tân sảnh nhận thẻ từ RFID hoặc đồng bộ trực tiếp vào thẻ cư dân hiện tại.
              </div>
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
              disabled={submitting || !formData.licensePlate.trim() || !formData.brand.trim()}
            >
              {submitting ? "Đang gửi đơn..." : "Gửi Đăng Ký Phương Tiện"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

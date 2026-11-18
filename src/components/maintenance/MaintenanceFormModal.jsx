import React from "react";
import { Wrench, X } from "lucide-react";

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
  if (!show) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 540 }}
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
          <div className="modal-body">
            {/* Chọn Căn Hộ */}
            <div className="form-field-group">
              <label>Căn Hộ Báo Cáo Sự Cố *</label>
              <select
                className="form-control-input"
                required
                value={formData.apartmentId || ""}
                onChange={(e) =>
                  setFormData({ ...formData, apartmentId: e.target.value })
                }
                disabled={submitting}
              >
                <option value="">-- Chọn căn hộ --</option>
                {apartments.map((apt) => (
                  <option key={apt.id} value={apt.id}>
                    {apt.apartmentCode || apt.code || `Căn hộ #${apt.id}`}
                    {apt.buildingName ? ` - ${apt.buildingName}` : ""}
                  </option>
                ))}
              </select>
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

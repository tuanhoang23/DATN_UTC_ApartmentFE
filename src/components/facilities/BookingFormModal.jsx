import React from "react";
import { Calendar, X } from "lucide-react";

export default function BookingFormModal({
  show,
  onClose,
  editingItem,
  formData,
  setFormData,
  facilities = [],
  onSubmit,
}) {
  if (!show) return null;

  return (
<div className="modal-overlay" onClick={() => onClose()}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <h3>{editingItem ? "Chỉnh Sửa Đặt Tiện Ích" : "Đăng Ký Đặt Tiện Ích Mới"}</h3>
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
                <div className="form-field-group">
                  <label>Chọn Tiện Ích *</label>
                  <select
                    className="form-control-input"
                    value={formData.facilityName}
                    onChange={(e) => setFormData({ ...formData, facilityName: e.target.value })}
                  >
                    {facilities.map((f) => (
                      <option key={f.id} value={f.name}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Mã Căn Hộ *</label>
                    <input
                      type="text"
                      required
                      placeholder="VD: A-1204"
                      className="form-control-input"
                      value={formData.apartmentCode}
                      onChange={(e) => setFormData({ ...formData, apartmentCode: e.target.value })}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Tên Người Đăng Ký</label>
                    <input
                      type="text"
                      placeholder="VD: Nguyễn Văn An"
                      className="form-control-input"
                      value={formData.residentName}
                      onChange={(e) => setFormData({ ...formData, residentName: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Ngày Sử Dụng *</label>
                    <input
                      type="text"
                      required
                      placeholder="VD: 25/10/2026"
                      className="form-control-input"
                      value={formData.bookingDate}
                      onChange={(e) => setFormData({ ...formData, bookingDate: e.target.value })}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Khung Giờ</label>
                    <input
                      type="text"
                      placeholder="VD: 18:00 - 21:00"
                      className="form-control-input"
                      value={formData.timeSlot}
                      onChange={(e) => setFormData({ ...formData, timeSlot: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Số Lượng Khách</label>
                    <input
                      type="number"
                      className="form-control-input"
                      value={formData.guestCount}
                      onChange={(e) => setFormData({ ...formData, guestCount: e.target.value })}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Phí Sử Dụng (₫)</label>
                    <input
                      type="number"
                      className="form-control-input"
                      value={formData.totalFee}
                      onChange={(e) => setFormData({ ...formData, totalFee: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-field-group">
                  <label>Ghi Chú Thêm</label>
                  <textarea
                    rows={2}
                    placeholder="Mục đích sử dụng, yêu cầu hỗ trợ thêm..."
                    className="form-control-input py-2"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onClose()}
                >
                  Hủy bỏ
                </button>
                <button type="submit" className="btn-brand-primary">
                  {editingItem ? "Cập Nhật" : "Xác Nhận Đặt Chỗ"}
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}

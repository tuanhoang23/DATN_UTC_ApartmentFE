import React from "react";
import { Sparkles, X } from "lucide-react";

export default function FacilityFormModal({
  show,
  onClose,
  editingFacility,
  facilityForm,
  setFacilityForm,
  onSubmit,
}) {
  if (!show) return null;

  return (
<div className="modal-overlay" onClick={() => onClose()}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h3>{editingFacility ? "Chỉnh Sửa Tiện Ích" : "Thêm Tiện Ích Mới"}</h3>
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
                  <label>Tên Tiện Ích *</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Sân Bóng Rổ Mini"
                    className="form-control-input"
                    value={facilityForm.name}
                    onChange={(e) => setFacilityForm({ ...facilityForm, name: e.target.value })}
                  />
                </div>

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Vị Trí Khu Vực *</label>
                    <input
                      type="text"
                      required
                      placeholder="VD: Tầng 3 - Tháp A"
                      className="form-control-input"
                      value={facilityForm.location}
                      onChange={(e) => setFacilityForm({ ...facilityForm, location: e.target.value })}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Sức Chứa</label>
                    <input
                      type="text"
                      placeholder="VD: 10 - 20 người"
                      className="form-control-input"
                      value={facilityForm.capacity}
                      onChange={(e) => setFacilityForm({ ...facilityForm, capacity: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Đơn Giá Thuê / Giờ (₫)</label>
                    <input
                      type="number"
                      placeholder="0 nếu miễn phí"
                      className="form-control-input"
                      value={facilityForm.pricePerHour}
                      onChange={(e) => setFacilityForm({ ...facilityForm, pricePerHour: e.target.value })}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Giờ Hoạt Động</label>
                    <input
                      type="text"
                      placeholder="VD: 06:00 - 21:00"
                      className="form-control-input"
                      value={facilityForm.openTime}
                      onChange={(e) => setFacilityForm({ ...facilityForm, openTime: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-field-group">
                  <label>Mô Tả Tiện Ích</label>
                  <textarea
                    rows={2}
                    placeholder="Mô tả cơ sở vật chất, trang thiết bị đi kèm..."
                    className="form-control-input py-2"
                    value={facilityForm.description}
                    onChange={(e) => setFacilityForm({ ...facilityForm, description: e.target.value })}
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
                  {editingFacility ? "Cập Nhật Tiện Ích" : "Lưu Tiện Ích"}
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}

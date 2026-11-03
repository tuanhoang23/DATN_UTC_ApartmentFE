import React from "react";
import { Users, X } from "lucide-react";

export default function ResidentFormModal({
  show,
  onClose,
  editingItem,
  formData,
  setFormData,
  submitting,
  onSubmit,
}) {
  if (!show) return null;

  return (
<div className="modal-overlay" onClick={() => onClose()}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingItem ? "Chỉnh Sửa Hồ Sơ Cư Dân" : "Thêm Hồ Sơ Cư Dân Mới"}</h3>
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
                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Họ Và Tên Cư Dân *</label>
                    <input
                      type="text"
                      required
                      placeholder="VD: Nguyễn Văn An"
                      className="form-control-input"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Số Điện Thoại *</label>
                    <input
                      type="tel"
                      required
                      placeholder="VD: 0903123456"
                      className="form-control-input"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Email Liên Hệ *</label>
                    <input
                      type="email"
                      required
                      placeholder="VD: an.nguyen@email.com"
                      className="form-control-input"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Số CCCD / CMND *</label>
                    <input
                      type="text"
                      required
                      placeholder="VD: 001201012345"
                      className="form-control-input"
                      value={formData.citizenId}
                      onChange={(e) => setFormData({ ...formData, citizenId: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Căn Hộ Lưu Trú</label>
                    <input
                      type="text"
                      disabled
                      placeholder="VD: A-1204"
                      className="form-control-input"
                      value={formData.apartmentCode}
                      onChange={(e) => setFormData({ ...formData, apartmentCode: e.target.value })}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Loại Cư Trú</label>
                    <select
                      className="form-control-input"
                      value={formData.residenceType}
                      onChange={(e) => setFormData({ ...formData, residenceType: e.target.value })}
                    >
                      <option value="PERMANENT_RESIDENCE">Thường trú (Chủ hộ / Gia đình)</option>
                      <option value="TEMPORARY_RESIDENCE">Tạm trú (Khách thuê dài hạn)</option>
                    </select>
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Ngày Sinh</label>
                    <input
                      type="date"
                      className="form-control-input"
                      value={formData.dateOfBirth}
                      onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Giới Tính</label>
                    <select
                      className="form-control-input"
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    >
                      <option value="MALE">Nam</option>
                      <option value="FEMALE">Nữ</option>
                      <option value="OTHER">Khác</option>
                    </select>
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Ngày Chuyển Đến</label>
                    <input
                      type="date"
                      className="form-control-input"
                      value={formData.moveInDate}
                      onChange={(e) => setFormData({ ...formData, moveInDate: e.target.value })}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Ghi Chú & Nghề Nghiệp</label>
                    <input
                      type="text"
                      placeholder="Ghi chú thêm..."
                      className="form-control-input"
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    />
                  </div>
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
                  {submitting ? "Đang lưu..." : editingItem ? "Cập Nhật Hồ Sơ" : "Lưu Hồ Sơ Cư Dân"}
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}

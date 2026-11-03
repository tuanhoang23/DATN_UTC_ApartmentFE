import React from "react";
import { Wrench, X } from "lucide-react";

export default function MaintenanceFormModal({
  show,
  onClose,
  editingItem,
  formData,
  setFormData,
  onSubmit,
}) {
  if (!show) return null;

  return (
<div className="modal-overlay" onClick={() => onClose()}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <div className="modal-header">
              <h3>{editingItem ? "Cập Nhật Sự Cố Kỹ Thuật" : "Tiếp Nhận Sự Cố Kỹ Thuật Mới"}</h3>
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
                    <label>Căn Hộ Báo Cáo *</label>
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
                    <label>Người Báo Cáo / Chủ Hộ</label>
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
                    <label>Danh Mục Sự Cố *</label>
                    <select
                      className="form-control-input"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    >
                      <option value="PLUMBING">Điện nước (Đường ống, vòi sen, thoát sàn)</option>
                      <option value="ELECTRICAL">Hệ thống điện (Aptomat, ổ cắm, bóng đèn)</option>
                      <option value="CARDS">Thẻ từ & An ninh (Thẻ thang máy, thẻ xe)</option>
                      <option value="CARPENTRY">Cửa & Nhôm kính (Khóa, bản lề, ban công)</option>
                      <option value="OTHER">Sự cố khác</option>
                    </select>
                  </div>

                  <div className="form-field-group">
                    <label>Mức Độ Ưu Tiên</label>
                    <select
                      className="form-control-input"
                      value={formData.priority}
                      onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    >
                      <option value="HIGH">Khẩn cấp (Cần xử lý ngay)</option>
                      <option value="MEDIUM">Bình thường</option>
                      <option value="LOW">Thấp (Trong vòng 48h)</option>
                    </select>
                  </div>
                </div>

                <div className="form-field-group">
                  <label>Tiêu Đề Sự Cố *</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Rò rỉ ống nước khu vực ban công..."
                    className="form-control-input"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>

                <div className="form-field-group">
                  <label>Mô Tả Chi Tiết</label>
                  <textarea
                    rows={3}
                    placeholder="Mô tả hiện tượng, vị trí cụ thể và thời gian cư dân có nhà..."
                    className="form-control-input py-2"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Phân Công Kỹ Thuật Viên</label>
                    <input
                      type="text"
                      placeholder="VD: Lê Hoàng Long (Kỹ thuật điện)"
                      className="form-control-input"
                      value={formData.assignedTechnician}
                      onChange={(e) => setFormData({ ...formData, assignedTechnician: e.target.value })}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Trạng Thái</label>
                    <select
                      className="form-control-input"
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    >
                      <option value="PENDING">Chờ duyệt</option>
                      <option value="IN_PROGRESS">Đang xử lý</option>
                      <option value="COMPLETED">Đã hoàn thành</option>
                      <option value="CANCELLED">Hủy bỏ</option>
                    </select>
                  </div>
                </div>

                <div className="form-field-group">
                  <label>Ghi Chú Tiến Độ & Vật Tư Thay Thế</label>
                  <input
                    type="text"
                    placeholder="Ghi nhận phương án xử lý, vật tư thay..."
                    className="form-control-input"
                    value={formData.resolutionNotes}
                    onChange={(e) => setFormData({ ...formData, resolutionNotes: e.target.value })}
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
                  {editingItem ? "Cập Nhật Yêu Cầu" : "Tạo Yêu Cầu"}
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}

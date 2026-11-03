import { X } from "lucide-react";

export default function UserFormModal({
  show,
  onClose,
  editingItem,
  formData,
  setFormData,
  formErrors = {},
  setFormErrors = () => {},
  submitting = false,
  onSubmit,
}) {
  if (!show) return null;

  // Xử lý giá trị vai trò đồng bộ (chấp nhận cả số 1,2,3 hoặc chuỗi ADMIN, RESIDENT)
   const currentRoleId = Number(
    formData.roleId ||
      (formData.role === "ROLE_ADMIN" || formData.role === "ADMIN"
        ? 1
        : formData.role === "ROLE_SECURITY" || formData.role === "SECURITY"
        ? 2
        : 3)
  );

  const handleRoleChange = (e) => {
    const val = Number(e.target.value);
    setFormData({
      ...formData,
      roleId: val,
      role: val === 1 ? "ROLE_ADMIN" : val === 2 ? "ROLE_SECURITY" : "ROLE_RESIDENT",
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 540 }}
      >
        <div className="modal-header">
          <h3>{editingItem ? "Chỉnh Sửa Tài Khoản" : "Thêm Tài Khoản Mới"}</h3>
          <button
            type="button"
            className="table-action-btn"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="modal-body">
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Tên đăng nhập *</label>
                <input
                  type="text"
                  required
                  className="form-control-input"
                  placeholder="VD: nguyenvana"
                  value={formData.username}
                  disabled={Boolean(editingItem)}
                  onChange={(e) => {
                    setFormData({ ...formData, username: e.target.value });
                    if (formErrors.username) setFormErrors({ ...formErrors, username: null });
                  }}
                />
                {formErrors.username && (
                  <span className="text-xs text-rose-500 block mt-1">{formErrors.username}</span>
                )}
              </div>

              <div className="form-field-group">
                <label>{editingItem ? "Mật khẩu mới" : "Mật khẩu *"}</label>
                <input
                  type="password"
                  className="form-control-input"
                  placeholder={editingItem ? "Nhập nếu muốn đổi" : "Tối thiểu 6 ký tự"}
                  value={formData.password}
                  onChange={(e) => {
                    setFormData({ ...formData, password: e.target.value });
                    if (formErrors.password) setFormErrors({ ...formErrors, password: null });
                  }}
                />
                {formErrors.password && (
                  <span className="text-xs text-rose-500 block mt-1">{formErrors.password}</span>
                )}
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Họ và tên *</label>
                <input
                  type="text"
                  required
                  className="form-control-input"
                  placeholder="VD: Nguyễn Văn An"
                  value={formData.fullName}
                  onChange={(e) => {
                    setFormData({ ...formData, fullName: e.target.value });
                    if (formErrors.fullName) setFormErrors({ ...formErrors, fullName: null });
                  }}
                />
                {formErrors.fullName && (
                  <span className="text-xs text-rose-500 block mt-1">{formErrors.fullName}</span>
                )}
              </div>

              <div className="form-field-group">
                <label>Số điện thoại *</label>
                <input
                  type="tel"
                  required
                  className="form-control-input"
                  placeholder="VD: 0912345678"
                  value={formData.phone}
                  onChange={(e) => {
                    setFormData({ ...formData, phone: e.target.value });
                    if (formErrors.phone) setFormErrors({ ...formErrors, phone: null });
                  }}
                />
                {formErrors.phone && (
                  <span className="text-xs text-rose-500 block mt-1">{formErrors.phone}</span>
                )}
              </div>
            </div>

            <div className="form-field-group">
              <label>Email</label>
              <input
                type="email"
                className="form-control-input"
                placeholder="VD: an.nguyen@email.com"
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  if (formErrors.email) setFormErrors({ ...formErrors, email: null });
                }}
              />
              {formErrors.email && (
                <span className="text-xs text-rose-500 block mt-1">{formErrors.email}</span>
              )}
            </div>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Vai trò *</label>
                <select
                  className="form-control-input"
                  value={currentRoleId}
                  onChange={handleRoleChange}
                >
                  <option value={3}>Cư dân (RESIDENT)</option>
                  <option value={1}>Quản trị viên (ADMIN)</option>
                  <option value={2}>Bảo vệ (SECURITY)</option>
                </select>
              </div>

              <div className="form-field-group">
                <label>Trạng thái</label>
                <select
                  className="form-control-input"
                  value={formData.status || "ACTIVE"}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                >
                  <option value="ACTIVE">Hoạt động</option>
                  <option value="LOCKED">Khóa tài khoản</option>
                  <option value="INACTIVE">Ngừng hoạt động</option>
                </select>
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
              disabled={submitting}
            >
              {submitting
                ? "Đang lưu..."
                : editingItem
                ? "Cập nhật"
                : "Thêm mới"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

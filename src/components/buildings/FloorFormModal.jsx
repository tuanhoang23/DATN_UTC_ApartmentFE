import React from "react";
import { Layers, X } from "lucide-react";

export default function FloorFormModal({
  show,
  onClose,
  editingFloor,
  floorForm,
  setFloorForm,
  buildings = [],
  onSubmit,
}) {
  if (!show) return null;

  return (
<div className="modal-overlay" onClick={() => onClose()}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h3>{editingFloor ? "Chỉnh Sửa Tầng" : "Thêm Tầng Mới"}</h3>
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
                  <label>Thuộc Tòa Nhà *</label>
                  <select
                    className="form-control-input"
                    value={floorForm.buildingId}
                    onChange={(e) => setFloorForm({ ...floorForm, buildingId: e.target.value })}
                  >
                    {buildings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Số Tầng *</label>
                    <input
                      type="number"
                      required
                      placeholder="VD: 12"
                      className="form-control-input"
                      value={floorForm.floorNumber}
                      onChange={(e) => setFloorForm({ ...floorForm, floorNumber: e.target.value })}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Trạng Thái</label>
                    <select
                      className="form-control-input"
                      value={floorForm.status}
                      onChange={(e) => setFloorForm({ ...floorForm, status: e.target.value })}
                    >
                      <option value="ACTIVE">Hoạt động</option>
                      <option value="MAINTENANCE">Bảo trì</option>
                    </select>
                  </div>
                </div>

                <div className="form-field-group">
                  <label>Tên / Chức Năng Tầng</label>
                  <input
                    type="text"
                    placeholder="VD: Tầng 12 (Tầng cao cấp)"
                    className="form-control-input"
                    value={floorForm.name}
                    onChange={(e) => setFloorForm({ ...floorForm, name: e.target.value })}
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
                  {editingFloor ? "Cập Nhật Tầng" : "Lưu Tầng"}
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}

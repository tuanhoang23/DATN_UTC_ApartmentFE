import React from "react";
import { Building2, X } from "lucide-react";

export default function BuildingFormModal({
  show,
  onClose,
  editingBuilding,
  buildingForm,
  setBuildingForm,
  onSubmit,
}) {
  if (!show) return null;

  return (
<div className="modal-overlay" onClick={() => onClose()}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h3>{editingBuilding ? "Chỉnh Sửa Tòa Nhà" : "Thêm Tòa Nhà Mới"}</h3>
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
                  <label>Tên Tòa Nhà *</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Tòa Tháp A - The Lotus"
                    className="form-control-input"
                    value={buildingForm.name}
                    onChange={(e) => setBuildingForm({ ...buildingForm, name: e.target.value })}
                  />
                </div>

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Mã Tòa Nhà *</label>
                    <input
                      type="text"
                      required
                      placeholder="VD: BLOCK_A"
                      className="form-control-input"
                      value={buildingForm.code}
                      onChange={(e) => setBuildingForm({ ...buildingForm, code: e.target.value })}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Số Tầng</label>
                    <input
                      type="number"
                      placeholder="VD: 30"
                      className="form-control-input"
                      value={buildingForm.numberOfFloors}
                      onChange={(e) => setBuildingForm({ ...buildingForm, numberOfFloors: e.target.value })}
                    />
                  </div>
                </div>

                {/* <div className="form-field-group">
                  <label>Trạng Thái</label>
                  <select
                    className="form-control-input"
                    value={buildingForm.status}
                    onChange={(e) => setBuildingForm({ ...buildingForm, status: e.target.value })}
                  >
                    <option value="ACTIVE">Đang hoạt động</option>
                    <option value="MAINTENANCE">Đang bảo trì</option>
                  </select>
                </div> */}

                              
                <div className="form-field-group">
                  <label>Địa chỉ</label>
                  <textarea
                    rows={3}
                    placeholder="Địa chỉ của tòa nhà..."
                    className="form-control-input py-2"
                    value={buildingForm.address}
                    onChange={(e) => setBuildingForm({ ...buildingForm, address: e.target.value })}
                  />
                </div>

                <div className="form-field-group">
                  <label>Mô Tả / Ghi Chú</label>
                  <textarea
                    rows={3}
                    placeholder="Ghi chú thêm về tòa nhà..."
                    className="form-control-input py-2"
                    value={buildingForm.description}
                    onChange={(e) => setBuildingForm({ ...buildingForm, description: e.target.value })}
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
                  {editingBuilding ? "Cập Nhật Tòa Nhà" : "Lưu Tòa Nhà"}
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}

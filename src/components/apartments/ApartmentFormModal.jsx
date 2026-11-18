import React from "react";
import { X } from "lucide-react";

export default function ApartmentFormModal({
  show,
  onClose,
  editingItem,
  formData,
  setFormData,
  buildings,
  floors,
  loadingFloors,
  loadFloors,
  submitting,
  onSubmit,
}) {
  if (!show) return null;

  return (
<div className="modal-overlay" onClick={onClose}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingItem ? "Chỉnh Sửa Thông Tin Căn Hộ" : "Thêm Căn Hộ Mới"}</h3>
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
                    <label>Tòa Nhà *</label>
                    <select
                      className="form-control-input"
                      value={formData.building}
                      required
                      onChange={(e) =>{
                        const buildingId = e.target.value;
                        setFormData({
                          ...formData,
                          building:buildingId,
                          floorId:"",
                        })
                        loadFloors && loadFloors(buildingId)
                      }}>
                      <option value="">-- Chọn tòa nhà --</option>
                      {buildings.map((building) => (
                        <option key={building.id} value={building.id}>
                          {building.name}
                        </option>
                      ))}
                    </select>
                  </div>

                   <div className="form-field-group">
                    <label>Tầng</label>
                      <select
                        className="form-control-input"
                        value={formData.floorId}
                        required
                        disabled={!formData.building || loadingFloors}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            floorId: e.target.value,
                          })
                        }
                      >
                        <option value="">
                          {!formData.building
                            ? "-- Chọn tòa nhà trước --"
                            : loadingFloors
                              ? "-- Đang tải tầng --"
                              : "-- Chọn tầng --"}
                        </option>

                        {floors.map((floor, index) => {
                          const fKey = floor.id ?? floor.floorId ?? `floor-${floor.floorNumber ?? index}-${index}`;
                          const fVal = floor.id ?? floor.floorId ?? floor.floorNumber;
                          return (
                            <option key={fKey} value={fVal}>
                              Tầng {floor.floorNumber}
                            </option>
                          );
                        })}
                      </select>
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Mã / Số Căn Hộ *</label>
                    <input
                      type="text"
                      required
                      placeholder="VD: A-1204"
                      className="form-control-input"
                      value={formData.roomNumber}
                      onChange={(e) =>
                      setFormData({
                        ...formData,
                        roomNumber: e.target.value,
                      })}/>
                  </div>

                  <div className="form-field-group">
                    <label>Diện Tích (m²)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="VD: 75.5"
                      className="form-control-input"
                      value={formData.area}
                      onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label>Số Phòng Ngủ</label>
                    <select
                      className="form-control-input"
                      value={formData.bedrooms}
                      onChange={(e) => setFormData({ ...formData, bedrooms: e.target.value })}
                    >
                      <option value="1">1 Phòng ngủ</option>
                      <option value="2">2 Phòng ngủ</option>
                      <option value="3">3 Phòng ngủ</option>
                      <option value="4">4+ Phòng ngủ</option>
                    </select>
                  </div>

                  <div className="form-field-group">
                  <label>Trạng Thái Hiện Tại</label>
                      <select
                        className="form-control-input"
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      >
                        <option value="AVAILABLE">Còn trống (Sẵn sàng)</option>
                        <option value="OWNER_NOT_OCCUPIED">Đã mua chưa ở</option>
                        <option value="OWNER_OCCUPIED">Đang sinh sống</option>
                        <option value="RENTED">Cho thuê</option>
                        <option value="MAINTENANCE">Đang sửa chữa / Bảo trì</option>
                      </select>
                  </div>
                </div>

                <div className="form-field-group">
                  <label>Ghi Chú & Mô Tả</label>
                  <textarea
                    rows={3}
                    placeholder="Nhập thông tin mô tả chi tiết, nội thất, hướng ban công..."
                    className="form-control-textarea"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
                  {submitting ? "Đang lưu..." : editingItem ? "Cập Nhật Căn Hộ" : "Lưu Căn Hộ Mới"}
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}

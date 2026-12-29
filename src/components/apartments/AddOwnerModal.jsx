import {
  X,
  Search,
  CheckCircle2,
  UserCheck,
  Phone,
  CreditCard,
  Mail,
  Home,
} from "lucide-react";

export default function AddOwnerModal({
  show,
  onClose,
  selectedApartmentForOwner,
  addOwnerForm,
  setAddOwnerForm,
  submitting,
  onSubmit,
  availableResidents = [],
  loadingResidentSearch = false,
  residentSearchKeyword = "",
  setResidentSearchKeyword,
  searchResidentsFiltered = [],
  showAllResidents = false,
  setShowAllResidents,
  selectedResidentInfo,
  onSelectResident,
  onClearSelectedResident,
}) {
  if (!show) return null;

  return (
    <div className="modal-overlay" onClick={() => onClose()}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
              <UserCheck size={18} />
            </div>
            <div>
              <h3>Thêm Chủ Sở Hữu</h3>
              <p
                style={{
                  fontSize: 12,
                  color: "var(--ad-text-muted)",
                  marginTop: 2,
                }}
              >
                Căn hộ:{" "}
                <strong>
                  {selectedApartmentForOwner?.apartmentCode ||
                    selectedApartmentForOwner?.roomNumber ||
                    "--"}
                </strong>
                {selectedApartmentForOwner?.buildingName
                  ? ` • ${selectedApartmentForOwner.buildingName}`
                  : ""}
                {selectedApartmentForOwner?.floorNumber
                  ? ` • Tầng ${selectedApartmentForOwner.floorNumber}`
                  : ""}
              </p>
            </div>
          </div>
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
            {/* Panel Tìm kiếm cư dân có sẵn trong hệ thống */}
            <div className="resident-search-panel">
              <div className="flex items-center justify-between">
                <span className="resident-search-title flex items-center gap-1.5">
                  <Search size={14} className="text-stone-500" />
                  Tìm kiếm cư dân (Tên, CCCD, SĐT, Email)
                </span>
                {availableResidents.length > 0 && (
                  <button
                    type="button"
                    className="text-xs text-blue-600 hover:text-blue-800 underline font-medium"
                    onClick={() => setShowAllResidents(!showAllResidents)}
                  >
                    {showAllResidents
                      ? "Thu gọn"
                      : `Xem danh sách (${availableResidents.length})`}
                  </button>
                )}
              </div>

              <div className="resident-search-input-wrap">
                <Search size={15} className="search-icon" />
                <input
                  type="text"
                  className="form-control-input"
                  placeholder="Nhập tên, số CCCD, SĐT hoặc email để tự động điền..."
                  value={residentSearchKeyword}
                  onChange={(e) => {
                    setResidentSearchKeyword(e.target.value);
                    if (!showAllResidents && e.target.value.trim()) {
                      setShowAllResidents(true);
                    }
                  }}
                />
                {residentSearchKeyword && (
                  <button
                    type="button"
                    className="resident-search-clear-btn"
                    onClick={() => setResidentSearchKeyword("")}
                    title="Xóa tìm kiếm"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Danh sách kết quả cư dân */}
              {(residentSearchKeyword.trim() || showAllResidents) && (
                <div className="resident-search-results-list">
                  {loadingResidentSearch ? (
                    <div className="p-3 text-xs text-stone-500 text-center">
                      Đang tải danh sách cư dân từ Backend...
                    </div>
                  ) : searchResidentsFiltered.length > 0 ? (
                    searchResidentsFiltered.map((res, idx) => (
                      <div
                        key={res.id || res.nationalId || res.phoneNumber || idx}
                        className="resident-result-item"
                        onClick={() => onSelectResident(res)}
                        title="Nhấn để tự động điền toàn bộ thông tin cư dân này"
                      >
                        <div className="resident-result-avatar">
                          {(res.fullName || res.name || "U")
                            .substring(0, 2)
                            .toUpperCase()}
                        </div>
                        <div className="resident-result-info">
                          <div className="resident-result-name">
                            {res.fullName || res.name || "Chưa có tên"}
                            {res.apartmentNumber || res.roomNumber ? (
                              <span className="text-xs font-normal text-stone-500 ml-1.5">
                                (Phòng {res.apartmentNumber || res.roomNumber})
                              </span>
                            ) : null}
                          </div>
                          <div className="resident-result-meta flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-stone-500 mt-1">
                            <span className="flex items-center gap-1">
                              <Phone size={12} className="text-stone-400" />
                              {res.phoneNumber || res.phone || "Chưa có SĐT"}
                            </span>
                            <span className="flex items-center gap-1">
                              <CreditCard size={12} className="text-stone-400" />
                              {res.nationalId ||
                                res.identityCard ||
                                res.citizenId ||
                                "Chưa có CCCD"}
                            </span>
                            {res.email && (
                              <span className="flex items-center gap-1">
                                <Mail size={12} className="text-stone-400" />
                                {res.email}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Home size={12} className="text-stone-400" />
                              {res.apartment_code ||
                                res.apartmentCode ||
                                "Chưa ở căn hộ nào"}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="resident-select-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectResident(res);
                          }}
                        >
                          Chọn
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="p-3 text-xs text-stone-500 text-center">
                      Không tìm thấy cư dân nào phù hợp với "
                      {residentSearchKeyword}". Bạn có thể nhập trực tiếp vào các ô
                      bên dưới.
                    </div>
                  )}
                </div>
              )}

              {/* Banner đã chọn cư dân */}
              {selectedResidentInfo && (
                <div className="selected-resident-banner">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2
                      size={16}
                      className="text-emerald-600 flex-shrink-0"
                    />
                    <div className="text-xs text-emerald-900 truncate">
                      Đã điền tự động từ:{" "}
                      <strong>
                        {selectedResidentInfo.fullName ||
                          selectedResidentInfo.name}
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="text-xs text-emerald-700 hover:text-emerald-900 underline flex-shrink-0 font-medium"
                    onClick={() =>
                      onClearSelectedResident && onClearSelectedResident()
                    }
                  >
                    Hủy chọn
                  </button>
                </div>
              )}
            </div>

            {/* Các trường thông tin chủ sở hữu */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Họ Và Tên Chủ Sở Hữu *</label>
                <input
                  type="text"
                  required
                  placeholder="VD: Nguyễn Văn An"
                  className="form-control-input"
                  value={addOwnerForm.ownerName}
                  onChange={(e) =>
                    setAddOwnerForm({
                      ...addOwnerForm,
                      ownerName: e.target.value,
                    })
                  }
                />
              </div>
              <div className="form-field-group">
                <label>Số Điện Thoại *</label>
                <input
                  type="tel"
                  required
                  placeholder="VD: 0903123456"
                  className="form-control-input"
                  value={addOwnerForm.phoneNumber}
                  onChange={(e) =>
                    setAddOwnerForm({
                      ...addOwnerForm,
                      phoneNumber: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Số CCCD / CMND *</label>
                <input
                  type="text"
                  required
                  placeholder="VD: 001201012345"
                  className="form-control-input"
                  value={addOwnerForm.nationalId}
                  onChange={(e) =>
                    setAddOwnerForm({
                      ...addOwnerForm,
                      nationalId: e.target.value,
                    })
                  }
                />
              </div>
              <div className="form-field-group">
                <label>Email Liên Hệ</label>
                <input
                  type="email"
                  placeholder="VD: an.nguyen@email.com"
                  className="form-control-input"
                  value={addOwnerForm.email}
                  onChange={(e) =>
                    setAddOwnerForm({ ...addOwnerForm, email: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Ngày Sở Hữu</label>
                <input
                  type="date"
                  className="form-control-input"
                  value={addOwnerForm.ownershipDate}
                  onChange={(e) =>
                    setAddOwnerForm({
                      ...addOwnerForm,
                      ownershipDate: e.target.value,
                    })
                  }
                />
              </div>
              <div className="form-field-group">
                <label>Trạng Thái Sau Khi Thêm Chủ</label>
                {Number(selectedApartmentForOwner?.memberCount || 0) === 0 ? (
                  <>
                    <input
                      type="text"
                      className="form-control-input"
                      value="Đã mua"
                      readOnly
                      disabled
                      style={{ backgroundColor: "#f7f7f7", color: "#52525b", fontWeight: 600 }}
                    />
                    <span className="text-[11px] text-stone-500">
                      Căn hộ chưa lập hộ nên sẽ ở trạng thái Đã mua; tự chuyển sang Đang sinh sống khi thêm chủ hộ vào ở.
                    </span>
                  </>
                ) : (
                  <select
                    className="form-control-input"
                    value={addOwnerForm.status}
                    onChange={(e) =>
                      setAddOwnerForm({
                        ...addOwnerForm,
                        status: e.target.value,
                      })
                    }
                  >
                    <option value="OWNER_NOT_OCCUPIED">Đã mua</option>
                    <option value="OWNER_OCCUPIED">Đang sinh sống</option>
                    <option value="RENTED">Cho thuê</option>
                  </select>
                )}
              </div>
            </div>

            <div className="form-field-group">
              <label>Ghi Chú</label>
              <textarea
                rows={2}
                placeholder="Ghi chú về chủ sở hữu, hợp đồng mua bán..."
                className="form-control-textarea"
                value={addOwnerForm.notes}
                onChange={(e) =>
                  setAddOwnerForm({ ...addOwnerForm, notes: e.target.value })
                }
              />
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
              style={{ display: "flex", alignItems: "center", gap: 6 }}
            >
              <UserCheck size={14} />
              {submitting ? "Đang lưu..." : "Xác Nhận Thêm Chủ Sở Hữu"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

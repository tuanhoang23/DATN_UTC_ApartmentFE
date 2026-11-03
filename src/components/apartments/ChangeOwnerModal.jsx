import {
  X,
  Search,
  CheckCircle2,
  ArrowLeftRight,
  Phone,
  CreditCard,
  Mail,
  Home,
  AlertTriangle,
} from "lucide-react";

export default function ChangeOwnerModal({
  show,
  onClose,
  selectedApartmentForChange,
  changeOwnerForm,
  setChangeOwnerForm,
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
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
              <ArrowLeftRight size={18} />
            </div>
            <div>
              <h3>Đổi Chủ Sở Hữu</h3>
              <p
                style={{
                  fontSize: 12,
                  color: "var(--ad-text-muted)",
                  marginTop: 2,
                }}
              >
                Căn hộ:{" "}
                <strong>
                  {selectedApartmentForChange?.apartmentCode ||
                    selectedApartmentForChange?.roomNumber ||
                    "--"}
                </strong>
                {selectedApartmentForChange?.buildingName
                  ? ` • ${selectedApartmentForChange.buildingName}`
                  : ""}
                {selectedApartmentForChange?.floorNumber
                  ? ` • Tầng ${selectedApartmentForChange.floorNumber}`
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
            <div
              style={{
                padding: "10px 14px",
                borderRadius: 8,
                background: "#fffbeb",
                border: "1px solid #fde68a",
                fontSize: 12,
                color: "#92400e",
                marginBottom: 2,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <AlertTriangle size={16} className="text-amber-600 flex-shrink-0" />
              <span>
                Thao tác này sẽ thay thế chủ sở hữu hiện tại bằng chủ mới. Vui
                lòng kiểm tra kỹ thông tin trước khi xác nhận.
              </span>
            </div>

            {/* Panel Tìm kiếm cư dân mới có sẵn trong hệ thống */}
            <div className="resident-search-panel">
              <div className="flex items-center justify-between">
                <span className="resident-search-title flex items-center gap-1.5">
                  <Search size={14} className="text-stone-500" />
                  Tìm kiếm cư dân mới (Tên, CCCD, SĐT, Email)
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
                  placeholder="Nhập tên, số CCCD, SĐT hoặc email chủ mới để tự động điền..."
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
                        title="Nhấn để tự động điền toàn bộ thông tin chủ mới"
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

            {/* Các trường thông tin chủ mới */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Họ Và Tên Chủ Mới *</label>
                <input
                  type="text"
                  required
                  placeholder="VD: Trần Thị Bình"
                  className="form-control-input"
                  value={changeOwnerForm.newOwnerName}
                  onChange={(e) =>
                    setChangeOwnerForm({
                      ...changeOwnerForm,
                      newOwnerName: e.target.value,
                    })
                  }
                />
              </div>
              <div className="form-field-group">
                <label>Số Điện Thoại *</label>
                <input
                  type="tel"
                  required
                  placeholder="VD: 0912345678"
                  className="form-control-input"
                  value={changeOwnerForm.phoneNumber}
                  onChange={(e) =>
                    setChangeOwnerForm({
                      ...changeOwnerForm,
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
                  placeholder="VD: 001201067890"
                  className="form-control-input"
                  value={changeOwnerForm.nationalId}
                  onChange={(e) =>
                    setChangeOwnerForm({
                      ...changeOwnerForm,
                      nationalId: e.target.value,
                    })
                  }
                />
              </div>
              <div className="form-field-group">
                <label>Email Liên Hệ</label>
                <input
                  type="email"
                  placeholder="VD: binh.tran@email.com"
                  className="form-control-input"
                  value={changeOwnerForm.email}
                  onChange={(e) =>
                    setChangeOwnerForm({
                      ...changeOwnerForm,
                      email: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Ngày Bàn Giao / Sang Nhượng</label>
                <input
                  type="date"
                  className="form-control-input"
                  value={changeOwnerForm.transferDate}
                  onChange={(e) =>
                    setChangeOwnerForm({
                      ...changeOwnerForm,
                      transferDate: e.target.value,
                    })
                  }
                />
              </div>
              <div className="form-field-group">
                <label>Trạng Thái Sử Dụng Mới</label>
                <select
                  className="form-control-input"
                  value={changeOwnerForm.status}
                  onChange={(e) =>
                    setChangeOwnerForm({
                      ...changeOwnerForm,
                      status: e.target.value,
                    })
                  }
                >
                  <option value="OWNER_OCCUPIED">Đang sinh sống</option>
                  <option value="OWNER_NOT_OCCUPIED">Đã mua chưa ở</option>
                  <option value="RENTED">Cho thuê</option>
                </select>
              </div>
            </div>

            <div className="form-field-group">
              <label>Lý Do Sang Nhượng / Đổi Chủ</label>
              <textarea
                rows={2}
                placeholder="VD: Mua bán căn hộ, thừa kế, tặng cho..."
                className="form-control-textarea"
                value={changeOwnerForm.transferReason}
                onChange={(e) =>
                  setChangeOwnerForm({
                    ...changeOwnerForm,
                    transferReason: e.target.value,
                  })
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
              <ArrowLeftRight size={14} />
              {submitting ? "Đang xử lý..." : "Xác Nhận Đổi Chủ"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

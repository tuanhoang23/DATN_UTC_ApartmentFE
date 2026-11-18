import {
  X,
  Search,
  CheckCircle2,
  Plus,
  Users,
  Phone,
  CreditCard,
  Mail,
  Home,
} from "lucide-react";

export default function AddMemberModal({
  show,
  onClose,
  selectedApartmentForMember,
  addMemberForm,
  setAddMemberForm,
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
  apartmentMembers = [],
  loadingMembers = false,
}) {
  if (!show) return null;

  return (
    <div className="modal-overlay" onClick={() => onClose()}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 660 }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
              <Users size={18} />
            </div>
            <div>
              <h3>Thêm Thành Viên Vào Căn Hộ</h3>
              <p
                style={{
                  fontSize: 12,
                  color: "var(--ad-text-muted)",
                  marginTop: 2,
                }}
              >
                Căn hộ:{" "}
                <strong>
                  {selectedApartmentForMember?.apartmentCode ||
                    selectedApartmentForMember?.roomNumber ||
                    "--"}
                </strong>
                {selectedApartmentForMember?.buildingName
                  ? ` • ${selectedApartmentForMember.buildingName}`
                  : ""}
                {selectedApartmentForMember?.floorNumber
                  ? ` • Tầng ${selectedApartmentForMember.floorNumber}`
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
                  placeholder="Nhập tên, số CCCD, SĐT hoặc email để tự động điền thành viên..."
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
                        title="Nhấn để tự động điền toàn bộ thông tin thành viên này"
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
                              {res.citizenId ||
                                res.nationalId ||
                                res.identityCard ||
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

            {/* Các trường thông tin thành viên */}
            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Họ Và Tên Thành Viên *</label>
                <input
                  type="text"
                  required
                  placeholder="VD: Lê Thị Cúc"
                  className="form-control-input"
                  value={addMemberForm.fullName}
                  onChange={(e) =>
                    setAddMemberForm({
                      ...addMemberForm,
                      fullName: e.target.value,
                    })
                  }
                />
              </div>
              <div className="form-field-group">
                <label>Số Điện Thoại</label>
                <input
                  type="tel"
                  placeholder="VD: 0918888999"
                  className="form-control-input"
                  value={addMemberForm.phoneNumber}
                  onChange={(e) =>
                    setAddMemberForm({
                      ...addMemberForm,
                      phoneNumber: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Số CCCD / CMND</label>
                <input
                  type="text"
                  placeholder="VD: 001201089999"
                  className="form-control-input"
                  value={addMemberForm.nationalId}
                  onChange={(e) =>
                    setAddMemberForm({
                      ...addMemberForm,
                      nationalId: e.target.value,
                    })
                  }
                />
              </div>
              <div className="form-field-group">
                <label>Email Liên Hệ</label>
                <input
                  type="email"
                  placeholder="VD: cuc.le@email.com"
                  className="form-control-input"
                  value={addMemberForm.email}
                  onChange={(e) =>
                    setAddMemberForm({
                      ...addMemberForm,
                      email: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label>Mối Quan Hệ Với Chủ Hộ</label>
                <select
                  className="form-control-input"
                  value={addMemberForm.relationship}
                  onChange={(e) =>
                    setAddMemberForm({
                      ...addMemberForm,
                      relationship: e.target.value,
                    })
                  }
                >
                  <option value="FAMILY_MEMBER">
                    Người trong gia đình (Vợ / Chồng / Con / Bố Mẹ)
                  </option>
                  <option value="TENANT">Khách thuê</option>
                  <option value="OTHER">Khác</option>
                </select>
              </div>
              <div className="form-field-group">
                <label>Ghi Chú</label>
                <input
                  type="text"
                  placeholder="Ghi chú thêm về thành viên..."
                  className="form-control-input"
                  value={addMemberForm.notes}
                  onChange={(e) =>
                    setAddMemberForm({
                      ...addMemberForm,
                      notes: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            {/* Danh sách thành viên hiện tại trong căn hộ */}
            <div style={{ marginTop: 8 }}>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                  <Users size={14} className="text-stone-500" />
                  Danh Sách Thành Viên Đang Cư Trú Trong Căn Hộ (
                  {apartmentMembers.length})
                </label>
              </div>

              {loadingMembers ? (
                <div className="p-3 text-xs text-stone-500 text-center bg-stone-50 rounded-lg border border-stone-200">
                  Đang tải danh sách thành viên trong căn hộ...
                </div>
              ) : apartmentMembers.length === 0 ? (
                <div className="p-3 text-xs text-stone-500 text-center bg-stone-50 rounded-lg border border-stone-200">
                  Chưa ghi nhận thành viên nào trong căn hộ này. Điền form bên
                  trên và nhấn "Lưu Thành Viên" để thêm.
                </div>
              ) : (
                <div
                  style={{
                    maxHeight: 160,
                    overflowY: "auto",
                    border: "1px solid var(--ad-border)",
                    borderRadius: 8,
                    backgroundColor: "#ffffff",
                  }}
                >
                  {apartmentMembers.map((m, idx) => (
                    <div
                      key={m.id || idx}
                      style={{
                        padding: "8px 12px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        borderBottom:
                          idx === apartmentMembers.length - 1
                            ? "none"
                            : "1px solid var(--ad-border)",
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="resident-result-avatar"
                          style={{ width: 28, height: 28, fontSize: 11 }}
                        >
                          {(m.fullName || m.name || "U")
                            .substring(0, 2)
                            .toUpperCase()}
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-stone-900">
                            {m.fullName || m.name}
                          </div>
                          <div className="text-[11px] text-stone-500 flex items-center gap-3 mt-0.5">
                            {m.phoneNumber || m.phone ? (
                              <span className="flex items-center gap-1">
                                <Phone size={11} className="text-stone-400" />
                                {m.phoneNumber || m.phone}
                              </span>
                            ) : null}
                            {m.nationalId || m.citizenId || m.identityCard ? (
                              <span className="flex items-center gap-1">
                                <CreditCard
                                  size={11}
                                  className="text-stone-400"
                                />
                                {m.nationalId ||
                                  m.citizenId ||
                                  m.identityCard}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <div>
                        {m.relationship === "OWNER" ||
                        m.relationship === "HEAD" ||
                        m.isHead ||
                        selectedApartmentForMember?.ownerName === (m.fullName || m.name) ? (
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 600,
                              padding: "2px 8px",
                              borderRadius: 6,
                              backgroundColor: "#fef3c7",
                              color: "#b45309",
                              border: "1px solid #fde68a",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                            }}
                          >
                            <Home size={11} /> Chủ Hộ
                          </span>
                        ) : (
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 500,
                              padding: "2px 8px",
                              borderRadius: 6,
                              backgroundColor: "#f3f4f6",
                              color: "#4b5563",
                              border: "1px solid #e5e7eb",
                            }}
                          >
                            Thành viên
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onClose()}
              disabled={submitting}
            >
              Đóng
            </button>
            <button
              type="submit"
              className="btn-brand-primary"
              disabled={submitting}
              style={{ display: "flex", alignItems: "center", gap: 6 }}
            >
              <Plus size={14} />
              {submitting ? "Đang lưu..." : "Xác Nhận Thêm Thành Viên"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

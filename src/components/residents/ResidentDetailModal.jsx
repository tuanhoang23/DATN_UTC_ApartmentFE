import React from "react";
import { Users, Home, Phone, Mail, Calendar, KeyRound, ShieldCheck, Edit2, RefreshCw, X } from "lucide-react";

export default function ResidentDetailModal({
  resident,
  onClose,
  onOpenEdit,
  onRestore,
  renderResidenceBadge,
}) {
  if (!resident) return null;

  return (
<div className="modal-overlay" onClick={() => onClose()}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <div className="modal-header">
              <div className="flex items-center gap-2">
                <Users size={18} className="text-stone-800" />
                <h3 className="font-semibold text-base text-stone-900">Chi Tiết Hồ Sơ Cư Dân</h3>
              </div>
              <button
                type="button"
                className="table-action-btn"
                onClick={() => onClose()}
              >
                <X size={16} />
              </button>
            </div>

            <div className="modal-body">
              {/* Header Profile Badge */}
              <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl flex items-center gap-3.5 mb-4">
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-base text-stone-900">
                      {resident.fullName || resident.name}
                    </h4>
                  </div>
                  <div className="flex items-center justify-between">
                    <label style={{ marginRight: "8px" }} >Loại cư trú</label>
                    {renderResidenceBadge(resident.residenceType)}
                  </div>
                </div>
              </div>

              {/* Thông tin liên hệ & Căn cước */}
              <div className="form-grid-2">
                <div className="form-field-group">
                  <label>Số Điện Thoại</label>
                  <div className="form-control-input bg-stone-50 flex items-center gap-2 text-stone-800">
                    
                    <span>{resident.phone || "--"}</span>
                  </div>
                </div>
                <div className="form-field-group">
                  <label>Địa Chỉ Email</label>
                  <div className="form-control-input bg-stone-50 flex items-center gap-2 text-stone-800">
                   
                    <span className="truncate">{resident.email || "--"}</span>
                  </div>
                </div>
              </div>
              <div className="form-grid-2">
                <div className="form-field-group">
                  <label>Giới tính</label>
                  <div className="form-control-input bg-stone-50 flex items-center gap-2 text-stone-800">
                     <span>
                      {resident.gender === "FEMALE" ? "Nữ" : resident.gender === "MALE" ? "Nam" : "Khác"}
                    </span>
                  </div>
                </div>
                <div className="form-field-group">
                  <label>Ngày sinh</label>
                  <div className="form-control-input bg-stone-50 flex items-center gap-2 text-stone-800">
                   
                    <span >{resident.dateOfBirth ? resident.dateOfBirth.substring(0, 10) : "--"}</span>
                  </div>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-field-group">
                  <label>Số CCCD / CMND</label>
                  <div className="form-control-input bg-stone-50 flex items-center gap-2 font-mono text-stone-800">
                   
                    <span>{resident.citizenId || resident.nationalId || resident.identityCard || "--"}</span>
                  </div>
                </div>
                <div className="form-field-group">
                  <label>Căn Hộ Lưu Trú</label>
                  <div className="form-control-input bg-stone-50 flex items-center gap-2 text-stone-800">
                    
                    <span>{resident.apartmentCode || resident.apartmentCode || resident.roomNumber || "Chưa vào ở"}</span>
                  </div>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-field-group">
                  <label>Ngày Chuyển Vào</label>
                  <div className="form-control-input bg-stone-50 flex items-center gap-2 text-stone-800">
                  
                    <span>{resident.moveInDate ? resident.moveInDate.substring(0, 10) : "--"}</span>
                  </div>
                </div>
                <div className="form-field-group">
                  <label>Trạng Thái</label>
                  <div className="form-control-input bg-stone-50 flex items-center">
                    {resident.status === "ACTIVE" ? (
                      <span >Đang hoạt động (Active)</span>
                    ) : resident.status === "INACTIVE" ? (
                      <span >Ngừng hoạt động (Inactive)</span>
                    ) : (
                      <span >{resident.status || "Chưa xác định"}</span>
                    )}
                  </div>
                </div>
                  

              </div>

              {/* Ghi chú / Nghề nghiệp */}
              <div className="form-field-group">
                <label>Ghi Chú & Nghề Nghiệp</label>
                <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-xs text-stone-600 min-h-[60px]">
                  {resident.notes || resident.description || "Không có ghi chú nào cho cư dân này."}
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onClose()}
              >
                Đóng
              </button>
              {String(resident.status || "").toUpperCase() === "INACTIVE" && onRestore && (
                <button
                  type="button"
                  className="btn-brand-primary bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white"
                  onClick={() => {
                    const target = resident;
                    onClose();
                    onRestore(target);
                  }}
                >
                  <RefreshCw size={13} /> Khôi phục cư dân
                </button>
              )}
              <button
                type="button"
                className="btn-brand-primary"
                onClick={() => {
                  const target = resident;
                  onClose();
                  onOpenEdit(target);
                }}
              >
                <Edit2 size={13} /> Chỉnh sửa hồ sơ
              </button>
            </div>
          </div>
        </div>
    
  );
}

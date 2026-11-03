import React from "react";
import { Wrench, Home, Phone, Calendar, Clock, AlertCircle, CheckCircle2, User, Send, Edit2, X } from "lucide-react";

export default function MaintenanceDetailModal({
  request,
  onClose,
  onQuickStatusChange,
  getCategoryName,
  getStatusBadge,
  getPriorityBadge,
}) {
  if (!request) return null;

  return (
<div className="modal-overlay" onClick={() => onClose()}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <div className="modal-header">
              <div className="flex items-center gap-2">
                <Wrench size={18} className="text-stone-800" />
                <h3 className="font-semibold text-base text-stone-900">
                  Chi Tiết Sự Cố: {request.id}
                </h3>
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
              {/* Profile Card */}
              <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl mb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="apt-badge">{request.apartmentCode}</span>
                    <span className="font-bold text-sm text-stone-900">
                      {request.residentName}
                    </span>
                  </div>
                  {getStatusBadge ? getStatusBadge(request.status) : <span className="status-pill">{request.status}</span>}
                </div>
                <div className="text-xs text-stone-500 mt-1 flex items-center justify-between">
                  <span>SĐT liên hệ: <strong>{request.phone}</strong></span>
                  <span>Gửi lúc: <strong>{request.createdAt}</strong></span>
                </div>
              </div>

              <div className="form-field-group">
                <label>Tiêu Đề Báo Cáo</label>
                <div className="font-semibold text-stone-900 text-sm">
                  {request.title}
                </div>
              </div>

              <div className="form-field-group">
                <label>Mô Tả Chi Tiết Hiện Tượng</label>
                <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-xs text-stone-700 leading-relaxed">
                  {request.description || "Không có mô tả chi tiết."}
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-field-group">
                  <label>Chuyên Môn</label>
                  <div className="form-control-input bg-stone-50 flex items-center text-xs">
                    {getCategoryName ? getCategoryName(request.category) : request.category}
                  </div>
                </div>

                <div className="form-field-group">
                  <label>Mức Độ Ưu Tiên</label>
                  <div className="form-control-input bg-stone-50 flex items-center text-xs">
                    {getPriorityBadge ? getPriorityBadge(request.priority) : request.priority}
                  </div>
                </div>
              </div>

              <div className="form-field-group">
                <label>Kỹ Thuật Viên Tiếp Nhận</label>
                <div className="form-control-input bg-stone-50 flex items-center text-xs text-stone-800">
                  {request.assignedTechnician || "Chưa bàn giao kỹ thuật viên"}
                </div>
              </div>

              <div className="form-field-group">
                <label>Ghi Chú Tiến Độ / Kết Quả Xử Lý</label>
                <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-xs text-stone-600">
                  {request.resolutionNotes || "Đang chờ kỹ thuật viên kiểm tra thực tế."}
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
              {request.status === "PENDING" && (
                <button
                  type="button"
                  className="btn-brand-primary"
                  onClick={() => onQuickStatusChange(request, "IN_PROGRESS")}
                >
                  <Wrench size={14} /> Tiếp Nhận & Sửa Chữa
                </button>
              )}
              {request.status === "IN_PROGRESS" && (
                <button
                  type="button"
                  className="btn-brand-primary bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white"
                  onClick={() => onQuickStatusChange(request, "COMPLETED")}
                >
                  <CheckCircle2 size={14} /> Nghiệm Thu Đã Xong
                </button>
              )}
            </div>
          </div>
        </div>
  );
}

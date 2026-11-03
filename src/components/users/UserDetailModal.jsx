import React from "react";
import { Users, Mail, Phone, Calendar, Clock, Edit2, X } from "lucide-react";

export default function UserDetailModal({
  user,
  onClose,
  onOpenEdit,
  getRoleBadge,
  getStatusBadge,
  formatDateTime,
}) {
  if (!user) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 520 }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-stone-800" />
            <h3 className="font-semibold text-base text-stone-900">
              Chi Tiết Tài Khoản Người Dùng
            </h3>
          </div>
          <button
            type="button"
            className="table-action-btn"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {/* Header Profile Badge */}
          <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl flex items-center gap-3.5 mb-4">
            <div className="w-12 h-12 rounded-xl bg-stone-900 text-white flex items-center justify-center font-bold text-base shadow-sm">
              {(user.fullName || user.username || "U")
                .substring(0, 2)
                .toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-stone-900 text-sm truncate">
                {user.fullName || "Chưa cập nhật họ tên"}
              </h4>
              <p className="text-xs text-stone-500 font-mono">@{user.username}</p>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              {getRoleBadge ? getRoleBadge(user.roleId ?? user.role) : null}
              {getStatusBadge ? getStatusBadge(user.status) : null}
            </div>
          </div>

          {/* Grid thông tin chi tiết */}
          <div className="grid grid-cols-2 gap-3 text-xs mb-4">
            <div className="p-3 bg-stone-50/70 border border-stone-100 rounded-lg">
              <span className="text-stone-400 block mb-1">Mã định danh (ID):</span>
              <span className="font-mono font-medium text-stone-800">
                #{user.id}
              </span>
            </div>

            <div className="p-3 bg-stone-50/70 border border-stone-100 rounded-lg">
              <span className="text-stone-400 block mb-1 flex items-center gap-1">
                <Phone size={12} /> Số điện thoại:
              </span>
              <span className="font-medium text-stone-800 font-mono">
                {user.phone || "—"}
              </span>
            </div>

            <div className="p-3 bg-stone-50/70 border border-stone-100 rounded-lg col-span-2">
              <span className="text-stone-400 block mb-1 flex items-center gap-1">
                <Mail size={12} /> Địa chỉ Email:
              </span>
              <span className="font-medium text-stone-800 truncate block">
                {user.email || "—"}
              </span>
            </div>

            <div className="p-3 bg-stone-50/70 border border-stone-100 rounded-lg">
              <span className="text-stone-400 block mb-1 flex items-center gap-1">
                <Calendar size={12} /> Ngày khởi tạo:
              </span>
              <span className="font-medium text-stone-700">
                {formatDateTime ? formatDateTime(user.createdAt) : (user.createdAt || "--")}
              </span>
            </div>

            <div className="p-3 bg-stone-50/70 border border-stone-100 rounded-lg">
              <span className="text-stone-400 block mb-1 flex items-center gap-1">
                <Clock size={12} /> Đăng nhập gần nhất:
              </span>
              <span className="font-medium text-stone-700">
                {formatDateTime ? formatDateTime(user.lastLogin) : (user.lastLogin || "--")}
              </span>
            </div>
          </div>
        </div>

        <div className="modal-footer flex items-center justify-between">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
          >
            Đóng
          </button>
          <button
            type="button"
            className="btn-brand-primary flex items-center gap-1.5"
            onClick={() => {
              const target = { ...user };
              onClose();
              onOpenEdit(target);
            }}
          >
            <Edit2 size={13} /> Chỉnh sửa tài khoản
          </button>
        </div>
      </div>
    </div>
  );
}

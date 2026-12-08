import React from "react";
import { Eye } from "lucide-react";
import { getNoticeMeta, formatNoticeTime } from "../../utils/noticeMeta";

export default function NoticeTable({ notices = [], onOpenNotice }) {
  return (
    <div className="data-table-responsive">
      <table className="modern-table">
        <thead>
          <tr>
            <th>Phân loại</th>
            <th>Tiêu đề & Nội dung</th>
            <th>Thời gian</th>
            <th>Trạng thái</th>
            <th style={{ textAlign: "right" }}>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {notices.map((n) => {
            const meta = getNoticeMeta(n.notificationType);
            const IconComp = meta.Icon;
            const isUnread = !n.isRead;

            return (
              <tr
                key={n.id}
                onClick={() => onOpenNotice?.(n)}
                className={`cursor-pointer ${isUnread ? "row-selected-tint" : ""}`}
              >
                <td className="whitespace-nowrap">
                  <div className="inline-flex items-center gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${meta.iconBg}`}
                      aria-hidden="true"
                    >
                      <IconComp size={14} />
                    </div>
                    <span className={`status-pill ${meta.pillClass}`}>{meta.label}</span>
                  </div>
                </td>

                <td>
                  <div
                    className={`text-xs leading-snug max-w-[440px] truncate ${
                      isUnread ? "font-bold text-stone-900" : "font-semibold text-stone-800"
                    }`}
                  >
                    {n.title}
                  </div>
                  <div className="text-[11.5px] text-stone-500 mt-0.5 max-w-[460px] truncate">
                    {n.content}
                  </div>
                </td>

                <td className="whitespace-nowrap text-xs text-stone-500 tabular-nums">
                  {formatNoticeTime(n.createdAt)}
                </td>

                <td className="whitespace-nowrap">
                  {isUnread ? (
                    <span className="status-pill info">Chưa đọc</span>
                  ) : (
                    <span className="status-pill">Đã đọc</span>
                  )}
                </td>

                <td style={{ textAlign: "right" }} className="whitespace-nowrap">
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: "5px 10px", fontSize: 12 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenNotice?.(n);
                    }}
                  >
                    <Eye size={13} /> Chi tiết
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

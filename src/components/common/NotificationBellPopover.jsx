import React from "react";
import { Bell } from "lucide-react";

export default function NotificationBellPopover({
  notifications = [],
  unreadCount = 0,
  isOpen = false,
  onToggle,
  onClose,
  onOpenNotification,
  onMarkReadAll,
  buttonTitle = "Thông báo hệ thống",
  ariaLabel = "Mở danh sách thông báo",
}) {
  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        className="header-icon-action"
        onClick={onToggle}
        title={buttonTitle}
        aria-label={ariaLabel}
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span
            style={{
              position: "absolute",
              top: "-2px",
              right: "-2px",
              backgroundColor: "#ef4444",
              color: "#fff",
              borderRadius: "9999px",
              fontSize: "10px",
              fontWeight: "700",
              minWidth: "16px",
              height: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "0 4px",
              border: "2px solid #fff",
            }}
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className="notification-popover"
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 10px)",
            width: "360px",
            maxHeight: "480px",
            backgroundColor: "#fff",
            borderRadius: "12px",
            boxShadow:
              "0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)",
            border: "1px solid #e5e7eb",
            zIndex: 1000,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <div
            className="notif-header"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 16px",
              borderBottom: "1px solid #f3f4f6",
              backgroundColor: "#fafafa",
            }}
          >
            <div style={{ fontWeight: 600, fontSize: "13px", color: "#111827" }}>
              Thông báo ({unreadCount > 0 ? `${unreadCount} mới` : notifications.length})
            </div>
            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              {unreadCount > 0 && onMarkReadAll && (
                <button
                  type="button"
                  className="text-xs text-blue-600 hover:underline font-medium"
                  onClick={onMarkReadAll}
                >
                  Đọc tất cả
                </button>
              )}
              <button
                type="button"
                className="text-xs text-stone-500 hover:text-stone-800"
                onClick={onClose}
              >
                Đóng
              </button>
            </div>
          </div>

          <div style={{ maxHeight: "380px", overflowY: "auto" }}>
            {notifications.length === 0 ? (
              <div
                style={{
                  padding: "32px 16px",
                  textAlign: "center",
                  color: "#9ca3af",
                  fontSize: "12px",
                }}
              >
                Hiện không có thông báo nào
              </div>
            ) : (
              notifications.slice(0, 30).map((n) => {
                const isUnread = !n.isRead;
                return (
                  <div
                    key={n.id}
                    onClick={() => onOpenNotification?.(n)}
                    style={{
                      padding: "12px 16px",
                      borderBottom: "1px solid #f3f4f6",
                      cursor: "pointer",
                      backgroundColor: isUnread ? "#f0fdf4" : "#ffffff",
                      transition: "background-color 0.15s",
                      display: "flex",
                      gap: "10px",
                      alignItems: "flex-start",
                    }}
                    className="hover:bg-stone-50"
                  >
                    <div
                      style={{
                        width: "28px",
                        height: "28px",
                        borderRadius: "8px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        backgroundColor: isUnread ? "#dcfce7" : "#f3f4f6",
                        color: isUnread ? "#15803d" : "#6b7280",
                      }}
                    >
                      <Bell size={14} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "6px",
                        }}
                      >
                        <span
                          style={{
                            fontWeight: isUnread ? 700 : 500,
                            fontSize: "12.5px",
                            color: "#111827",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {n.title}
                        </span>
                        {isUnread && (
                          <span
                            style={{
                              width: "7px",
                              height: "7px",
                              borderRadius: "50%",
                              backgroundColor: "#22c55e",
                              flexShrink: 0,
                            }}
                          />
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: "11.5px",
                          color: "#6b7280",
                          marginTop: "2px",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {n.content}
                      </div>
                      <div
                        style={{
                          fontSize: "10.5px",
                          color: "#9ca3af",
                          marginTop: "4px",
                        }}
                      >
                        {n.createdAt
                          ? new Date(n.createdAt).toLocaleString("vi-VN", {
                              hour: "2-digit",
                              minute: "2-digit",
                              day: "2-digit",
                              month: "2-digit",
                            })
                          : ""}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

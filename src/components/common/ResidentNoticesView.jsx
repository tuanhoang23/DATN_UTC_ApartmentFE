import React, { useState, useMemo } from "react";
import { Bell, Search, RefreshCw, CheckCheck } from "lucide-react";
import NoticeTable from "./NoticeTable";

export default function ResidentNoticesView({
  notices = [],
  unreadCount = 0,
  loading = false,
  onOpenNotice,
  onMarkReadAll,
  onRefresh,
}) {
  const [readFilter, setReadFilter] = useState("ALL"); // ALL | UNREAD | READ
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  const stats = useMemo(() => {
    const total = notices.length;
    const unread = notices.filter((n) => !n.isRead).length;
    const read = total - unread;
    return { total, unread, read };
  }, [notices]);

  const filteredNotices = useMemo(() => {
    return notices.filter((n) => {
      if (readFilter === "UNREAD" && n.isRead) return false;
      if (readFilter === "READ" && !n.isRead) return false;
      if (
        typeFilter !== "ALL" &&
        String(n.notificationType || "SYSTEM").toUpperCase() !== typeFilter
      ) {
        return false;
      }
      if (searchTerm.trim()) {
        const kw = searchTerm.trim().toLowerCase();
        const match =
          String(n.title || "").toLowerCase().includes(kw) ||
          String(n.content || "").toLowerCase().includes(kw);
        if (!match) return false;
      }
      return true;
    });
  }, [notices, readFilter, typeFilter, searchTerm]);

  return (
    <div className="management-container">
      {/* Hero Banner */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Bảng Tin & Thông Báo Tòa Nhà</h1>
          <p className="dash-heading-subtitle">
            Cập nhật thông báo vận hành, lịch bảo trì, hóa đơn phí và lượt khách ra vào từ Ban Quản Lý.
          </p>
        </div>

        <div className="dash-actions-row">
          {onRefresh && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onRefresh}
              disabled={loading}
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
            </button>
          )}
          {unreadCount > 0 && (
            <button
              type="button"
              className="btn-brand-primary"
              onClick={onMarkReadAll}
            >
              <CheckCheck size={14} /> Đọc Tất Cả ({unreadCount})
            </button>
          )}
        </div>
      </div>

      {/* Bảng danh sách thông báo nằm ngang đồng bộ */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="segmented-pill-tabs">
            <button
              type="button"
              className={`seg-tab-btn ${readFilter === "ALL" ? "active" : ""}`}
              onClick={() => setReadFilter("ALL")}
            >
              Tất cả ({stats.total})
            </button>
            <button
              type="button"
              className={`seg-tab-btn ${readFilter === "UNREAD" ? "active" : ""}`}
              onClick={() => setReadFilter("UNREAD")}
            >
              Chưa đọc ({stats.unread})
            </button>
            <button
              type="button"
              className={`seg-tab-btn ${readFilter === "READ" ? "active" : ""}`}
              onClick={() => setReadFilter("READ")}
            >
              Đã đọc ({stats.read})
            </button>
          </div>

          <div className="table-filter-group">
            <select
              className="filter-select"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Lọc theo loại thông báo"
            >
              <option value="ALL">Tất cả danh mục</option>
              <option value="SYSTEM">Thông báo chung</option>
              <option value="INVOICE">Hóa đơn & Thu phí</option>
              <option value="REPAIR">Kỹ thuật & Bảo trì</option>
              <option value="VISITOR">Khách & Phương tiện</option>
              <option value="ELECTRICITY">Điện năng</option>
              <option value="WATER">Cấp nước</option>
            </select>

            <div className="table-search-input">
              <Search size={14} className="text-stone-400 shrink-0" />
              <input
                type="text"
                placeholder="Tìm tiêu đề, nội dung..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Tìm kiếm thông báo"
              />
            </div>
          </div>
        </div>

        {loading && notices.length === 0 ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải thông báo tòa nhà...</span>
          </div>
        ) : filteredNotices.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon-shield">
              <Bell size={26} />
            </div>
            <div className="empty-state-title">Chưa có thông báo nào</div>
            <p className="empty-state-desc">
              Không có tin tức hay thông báo nào phù hợp với bộ lọc hiện tại.
            </p>
          </div>
        ) : (
          <NoticeTable notices={filteredNotices} onOpenNotice={onOpenNotice} />
        )}
      </div>
    </div>
  );
}

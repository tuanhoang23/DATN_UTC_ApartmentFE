import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Home,
  Users,
  CreditCard,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Download,
  Send,
  Eye,
  CheckCircle2,
  Clock,
  AlertCircle,
  Search
} from "lucide-react";
import dashboardApi from "../../api/dashboardApi";
import { toast } from "react-toastify";

export default function AdminOverview({ setActiveMenu, setShowNoticeModal }) {
  const [loading, setLoading] = useState(false);
  const [chartMode, setChartMode] = useState("revenue"); // "revenue" | "requests"
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  // Dữ liệu tổng quan tính toán sẵn từ Backend API
  const [data, setData] = useState(null);

  // Gọi đúng 1 API duy nhất từ Backend: /v1/dashboard/overview
  const loadOverviewData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await dashboardApi.getOverview();
      const payload = res?.data?.data || res?.data;
      if (payload) {
        setData(payload);
      }
    } catch (err) {
      console.error("Lỗi khi tải số liệu tổng quan từ Backend:", err);
      toast.error("Không thể tải số liệu tổng quan từ máy chủ!");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverviewData();
  }, [loadOverviewData]);

  // Format tiền tệ gọn gàng
  const formatCurrency = (val) => {
    if (!val || val === 0) return "0 ₫";
    if (val >= 1_000_000_000) {
      return `${(val / 1_000_000_000).toFixed(2)} Tỷ ₫`;
    }
    if (val >= 1_000_000) {
      const mil = val / 1_000_000;
      return `${mil >= 100 ? Math.round(mil) : mil.toFixed(1)} Tr ₫`;
    }
    return `${Number(val).toLocaleString("vi-VN")} ₫`;
  };

  // 4 Thẻ thống kê chuẩn giao diện cũ với số liệu được tính từ Backend
  const statsList = useMemo(() => {
    if (!data) return [];

    const occRate = data.occupancyRate ?? 0;
    const mRate = data.monthRate ?? 0;
    const resRate = data.resolutionRate ?? 100;

    return [
      {
        title: "Tổng Căn Hộ",
        value: (data.totalApartments ?? 0).toString(),
        meta: `${data.livingApartments ?? 0} Đang ở • ${data.availableApartments ?? 0} Trống • ${data.maintenanceApartments ?? 0} Bảo trì`,
        trend: `${occRate}% lấp đầy`,
        isUp: occRate >= 50,
        icon: Home,
        targetMenu: "Danh sách Căn hộ",
      },
      {
        title: "Cư Dân & Nhân Khẩu",
        value: (data.totalResidents ?? 0).toLocaleString("vi-VN"),
        meta: `${data.headResidents ?? 0} Thường trú / Chủ hộ • ${data.tempResidents ?? 0} Thành viên`,
        trend: "+100%",
        isUp: true,
        icon: Users,
        targetMenu: "Hồ sơ Cư dân",
      },
      {
        title: "Doanh Thu Phí Tháng",
        value: formatCurrency(Number(data.monthBilled) > 0 ? data.monthBilled : data.monthCollected),
        meta: `Đã thu ${formatCurrency(data.monthCollected)} (${mRate}%) • Còn nợ ${formatCurrency(data.monthDebt)}`,
        trend: `${mRate}% đã thu`,
        isUp: mRate >= 50,
        icon: CreditCard,
        targetMenu: "Hóa đơn & Thu phí",
      },
      {
        title: "Sự Cố & Yêu Cầu",
        value: (data.totalRequests ?? 0).toString(),
        meta: `${data.pendingRequests ?? 0} Chờ duyệt • ${data.inProgressRequests ?? 0} Đang làm • ${data.completedRequests ?? 0} Đã xong`,
        trend: `${resRate}% hoàn thành`,
        isUp: resRate >= 70,
        icon: AlertTriangle,
        targetMenu: "Yêu cầu kỹ thuật",
      },
    ];
  }, [data]);

  // Biểu đồ 12 tháng từ BE
  const { chartData, maxChartVal } = useMemo(() => {
    const defaultMonths = Array.from({ length: 12 }, (_, i) => ({
      month: `T${i + 1}`,
      revenue: 0,
      requests: 0,
      isCurrent: i + 1 === new Date().getMonth() + 1,
    }));

    const list = data?.monthlyChart && data.monthlyChart.length === 12
      ? data.monthlyChart
      : defaultMonths;

    const maxRev = Math.max(...list.map((d) => d.revenue), 10);
    const maxReq = Math.max(...list.map((d) => d.requests), 5);
    const maxVal = chartMode === "revenue" ? Math.ceil(maxRev * 1.25) : Math.ceil(maxReq * 1.3);

    return { chartData: list, maxChartVal: maxVal };
  }, [data, chartMode]);

  // Bộ lọc cho danh sách 10 hoạt động gần đây nhất từ BE
  const filteredActivities = useMemo(() => {
    const list = data?.recentActivities || [];
    const term = searchTerm.toLowerCase().trim();

    return list.filter((act) => {
      const matchSearch =
        !term ||
        act.apt.toLowerCase().includes(term) ||
        act.resident.toLowerCase().includes(term) ||
        act.desc.toLowerCase().includes(term) ||
        (act.phone && act.phone.includes(term));

      const matchType = filterType === "all" || act.type === filterType;

      let matchStatus = true;
      if (filterStatus === "paid") {
        matchStatus = act.statusType === "success";
      } else if (filterStatus === "pending") {
        matchStatus = act.statusType === "warning" || act.statusType === "info";
      } else if (filterStatus === "overdue") {
        matchStatus = act.statusType === "danger";
      }

      return matchSearch && matchType && matchStatus;
    });
  }, [data, searchTerm, filterType, filterStatus]);

  return (
    <>
      {/* Banner chào mừng & Hành động nhanh */}
      <div className="dash-hero-banner">
        <div>
          <h1 className="dash-heading-title">Trung Tâm Điều Hành Chung Cư</h1>
          <p className="dash-heading-subtitle">
            Hôm nay là{" "}
            {new Date().toLocaleDateString("vi-VN", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}{" "}
            • Vận hành ổn định.
          </p>
        </div>
        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => window.print()}
          >
            <Download size={14} /> Xuất Báo Cáo
          </button>
          <button
            type="button"
            className="btn-brand-primary"
            onClick={() => setShowNoticeModal && setShowNoticeModal(true)}
          >
            <Send size={14} /> Phát Thông Báo
          </button>
        </div>
      </div>

      {/* 4 Thẻ KPI Chỉ Số Nổi Bật (Click để chuyển đến màn hình tương ứng) */}
      <div className="kpi-cards-grid">
        {statsList.map((st, i) => {
          const StIcon = st.icon;
          return (
            <div
              className="kpi-card"
              key={i}
              style={{ cursor: st.targetMenu ? "pointer" : "default" }}
              onClick={() => {
                if (st.targetMenu && setActiveMenu) setActiveMenu(st.targetMenu);
              }}
              title={st.targetMenu ? `Nhấp để xem ${st.targetMenu}` : undefined}
            >
              <div className="kpi-card-head">
                <span className="kpi-card-title">{st.title}</span>
                <div className="kpi-icon-pill">
                  <StIcon size={18} />
                </div>
              </div>
              <div className="kpi-card-number">{st.value}</div>
              <div className="kpi-card-meta">
                <span className={`kpi-trend-pill ${st.isUp ? "up" : "down"}`}>
                  {st.isUp ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                  {st.trend}
                </span>
                <span>{st.meta}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Analytics Layout (Biểu đồ doanh thu & Phân bổ căn hộ) */}
      <div className="charts-analytics-layout">
        {/* Biểu đồ tương tác */}
        <div className="surface-box">
          <div className="surface-box-header">
            <div className="box-title-group">
              <h3>Thống Kê Vận Hành 12 Tháng</h3>
              <p>Số liệu thu phí quản lý và số lượng phản ánh kỹ thuật theo chu kỳ</p>
            </div>
            <div className="segmented-pill-tabs">
              <button
                type="button"
                className={`seg-tab-btn ${chartMode === "revenue" ? "active" : ""}`}
                onClick={() => setChartMode("revenue")}
              >
                Doanh Thu Phí
              </button>
              <button
                type="button"
                className={`seg-tab-btn ${chartMode === "requests" ? "active" : ""}`}
                onClick={() => setChartMode("requests")}
              >
                Sự Cố Kỹ Thuật
              </button>
            </div>
          </div>

          {/* Biểu đồ cột Bar Chart */}
          <div className="bar-chart-stage">
            <div className="y-axis-labels">
              {chartMode === "revenue" ? (
                <>
                  <span>{maxChartVal} Tr</span>
                  <span>{Math.round(maxChartVal * 0.75)} Tr</span>
                  <span>{Math.round(maxChartVal * 0.5)} Tr</span>
                  <span>{Math.round(maxChartVal * 0.25)} Tr</span>
                  <span>0 Tr</span>
                </>
              ) : (
                <>
                  <span>{maxChartVal} Ca</span>
                  <span>{Math.round(maxChartVal * 0.75)} Ca</span>
                  <span>{Math.round(maxChartVal * 0.5)} Ca</span>
                  <span>{Math.round(maxChartVal * 0.25)} Ca</span>
                  <span>0 Ca</span>
                </>
              )}
            </div>

            <div className="chart-bars-viewport">
              <div className="chart-grid-line" style={{ top: "0%" }} />
              <div className="chart-grid-line" style={{ top: "25%" }} />
              <div className="chart-grid-line" style={{ top: "50%" }} />
              <div className="chart-grid-line" style={{ top: "75%" }} />

              {chartData.map((m, idx) => {
                const val = chartMode === "revenue" ? m.revenue : m.requests;
                const heightPercent = maxChartVal > 0 ? Math.min(100, Math.round((val / maxChartVal) * 100)) : 0;

                return (
                  <div
                    className={`bar-column-item ${m.isCurrent ? "highlight" : ""}`}
                    key={idx}
                  >
                    <div
                      className="bar-fill-body"
                      style={{ height: `${heightPercent}%` }}
                    />
                    <div className="bar-tooltip">
                      {chartMode === "revenue"
                        ? `${m.revenue} Triệu ₫`
                        : `${m.requests} Sự cố`}
                      {m.isCurrent ? " (Hiện tại)" : ""}
                    </div>
                    <span className="bar-x-label">{m.month}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Phân bổ tỷ lệ căn hộ */}
        <div className="surface-box">
          <div className="surface-box-header">
            <div className="box-title-group">
              <h3>Cơ Cấu Căn Hộ</h3>
              <p>Tỷ lệ lấp đầy cư dân theo phân khúc</p>
            </div>
          </div>

          <div className="occupancy-card-body">
            <div className="occupancy-hero-stat">
              <div>
                <div className="occupancy-hero-number">{data?.occupancyRate ?? 0}%</div>
                <div className="occupancy-hero-sub">Tỷ lệ lấp đầy toàn chung cư</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="text-stone-900 font-bold text-sm">
                  {data?.livingApartments ?? 0} / {data?.totalApartments ?? 0} Căn
                </div>
                <div className="text-stone-500 text-xs">
                  {data?.availableApartments ?? 0} căn sẵn sàng cho thuê
                </div>
              </div>
            </div>

            {(data?.apartmentBreakdown || []).map((item, idx) => (
              <div className="breakdown-row" key={idx}>
                <div className="breakdown-label-row">
                  <span>{item.label}</span>
                  <span className="breakdown-count">{item.countText}</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bảng hoạt động & Hóa đơn gần đây (10 bản ghi mới nhất từ BE) */}
      <section className="table-section-card">
        <div className="table-toolbar-head">
          <div className="box-title-group">
            <h3>Nhật Ký Giao Dịch & Sự Cố Gần Đây</h3>
            <p>10 bản ghi mới nhất từ các hoạt động thu phí, sự cố và tiện ích</p>
          </div>

          <div className="table-filter-group">
            <div className="table-search-input">
              <Search size={14} className="text-stone-400" />
              <input
                type="text"
                placeholder="Lọc số phòng, tên..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <select
              className="filter-select"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="all">Tất cả danh mục</option>
              <option value="Phí dịch vụ">Phí dịch vụ</option>
              <option value="Báo cáo sự cố">Báo cáo sự cố</option>
              <option value="Thẻ & Tiện ích">Thẻ & Tiện ích</option>
            </select>

            <select
              className="filter-select"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="paid">Đã thanh toán / Xong</option>
              <option value="pending">Đang xử lý / Chờ thu</option>
              <option value="overdue">Quá hạn thanh toán</option>
            </select>
          </div>
        </div>

        <div className="data-table-responsive">
          <table className="modern-table">
            <thead>
              <tr>
                <th>Mã Căn Hộ</th>
                <th>Cư Dân Đại Diện</th>
                <th>Nội Dung Yêu Cầu / Thu Phí</th>
                <th>Số Tiền / Mức Độ</th>
                <th>Thời Gian</th>
                <th>Trạng Thái</th>
                <th style={{ textAlign: "right" }}>Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredActivities.length > 0 ? (
                filteredActivities.map((act) => (
                  <tr key={act.id}>
                    <td>
                      <div className="apartment-cell">
                        <span className="apt-badge">{act.apt}</span>
                        <span className="text-xs text-stone-400">{act.floor}</span>
                      </div>
                    </td>
                    <td>
                      <span className="resident-name-title">{act.resident}</span>
                      <span className="resident-sub-info">{act.phone}</span>
                    </td>
                    <td>
                      <span className="font-medium text-stone-900">
                        {act.desc}
                      </span>
                      <span className="block text-xs text-stone-400">{act.type}</span>
                    </td>
                    <td>
                      <span className="amount-value">{act.amount}</span>
                    </td>
                    <td>
                      <span className="text-xs text-stone-400">{act.date}</span>
                    </td>
                    <td>
                      <span className={`status-pill ${act.statusType}`}>
                        {act.statusType === "success" && <CheckCircle2 size={12} />}
                        {act.statusType === "warning" && <Clock size={12} />}
                        {act.statusType === "danger" && <AlertCircle size={12} />}
                        {act.statusType === "info" && <CheckCircle2 size={12} />}
                        {act.status}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className="table-action-btn"
                        title="Xem chi tiết"
                        onClick={() => {
                          if (act.targetMenu && setActiveMenu) {
                            setActiveMenu(act.targetMenu);
                          } else {
                            toast.info(`Xem chi tiết hồ sơ căn hộ ${act.apt}`);
                          }
                        }}
                      >
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "32px" }}>
                    <span className="text-stone-400 text-sm">
                      {loading
                        ? "Đang tải dữ liệu tổng quan từ Backend..."
                        : `Không tìm thấy dữ liệu giao dịch phù hợp với từ khóa "${searchTerm}".`}
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

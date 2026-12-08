import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function ApartmentPagination({
  currentPage = 0,
  totalPages: totalPagesProp,
  totalItems,
  pageSize = 10,
  loading = false,
  setCurrentPage,
  onPageChange,
  setPageSize,
  onPageSizeChange,
}) {
  const handlePageChange = setCurrentPage || onPageChange;
  const handlePageSizeChange = setPageSize || onPageSizeChange;
  const totalPages =
    typeof totalPagesProp === "number"
      ? totalPagesProp
      : typeof totalItems === "number" && pageSize > 0
      ? Math.ceil(totalItems / pageSize)
      : 0;

  const currentDisplayPage = totalPages === 0 ? 0 : currentPage + 1;

  return (
    <div
      className="pagination-bar"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "12px",
        paddingTop: "16px",
        marginTop: "12px",
        borderTop: "1px solid var(--ad-border, #e5e7eb)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          fontSize: "13px",
          color: "var(--ad-text-muted, #71717a)",
        }}
      >
        <span>Trang</span>
        <span
          style={{
            fontWeight: 700,
            color: "var(--ad-ink, #09090b)",
            backgroundColor: "#f4f4f5",
            padding: "2px 8px",
            borderRadius: "6px",
            border: "1px solid #e4e4e7",
          }}
        >
          {currentDisplayPage}
        </span>
        <span>/</span>
        <span style={{ fontWeight: 700, color: "var(--ad-ink, #09090b)" }}>
          {totalPages}
        </span>
        {typeof totalItems === "number" && (
          <span style={{ marginLeft: "6px", color: "var(--ad-text-muted, #71717a)" }}>
            (Tổng <strong style={{ color: "var(--ad-ink, #09090b)" }}>{totalItems}</strong>)
          </span>
        )}
      </div>

      <div
        className="pagination-actions"
        style={{ display: "flex", alignItems: "center", gap: "8px" }}
      >
        {handlePageSizeChange && (
          <select
            className="filter-select"
            style={{
              height: "34px",
              padding: "0 10px",
              fontSize: "12.5px",
              borderRadius: "8px",
              cursor: "pointer",
            }}
            value={pageSize}
            disabled={loading}
            onChange={(e) => {
              const nextSize = Number(e.target.value);
              handlePageSizeChange(nextSize);
              if (handlePageChange) handlePageChange(0);
            }}
          >
            <option value={5}>5 / trang</option>
            <option value={10}>10 / trang</option>
            <option value={20}>20 / trang</option>
            <option value={50}>50 / trang</option>
            <option value={100}>100 / trang</option>
          </select>
        )}

        <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <button
            type="button"
            className="pagination-btn"
            disabled={currentPage === 0 || loading || !handlePageChange}
            onClick={() => handlePageChange?.(Math.max(0, currentPage - 1))}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              height: "34px",
            }}
          >
            <ChevronLeft size={14} /> Trang trước
          </button>

          <button
            type="button"
            className="pagination-btn"
            disabled={
              loading ||
              !handlePageChange ||
              totalPages === 0 ||
              currentPage >= totalPages - 1
            }
            onClick={() => handlePageChange?.(Math.min(totalPages - 1, currentPage + 1))}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              height: "34px",
            }}
          >
            Trang sau <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
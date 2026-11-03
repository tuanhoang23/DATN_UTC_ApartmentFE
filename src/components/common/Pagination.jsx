import React from "react";

export default function ApartmentPagination({
  currentPage,
  totalPages,
  pageSize,
  loading,
  setCurrentPage,
  setPageSize,
}) {
  return (
    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 p-3 mt-3" style={{ marginTop: "10px" }}>
      <div className="d-flex flex-wrap align-items-center gap-2">
        <button
          type="button"
          className="btn btn-outline-secondary"
          disabled={currentPage === 0 || loading}
          onClick={() => {
            setCurrentPage((prev) => Math.max(0, prev - 1));
          }}
        >
          Trang trước
        </button>

        <span style={{marginLeft: "10px"}}>
          Trang {totalPages === 0 ? 0 : currentPage + 1}
          {" / "}
          {totalPages}
        </span>

        <button
          type="button"
          style={{marginLeft: "10px"}}
          className="btn btn-outline-secondary"
          disabled={
            loading ||
            totalPages === 0 ||
            currentPage >= totalPages - 1
          }
          onClick={() => {
            setCurrentPage((prev) => prev + 1);
          }}
        >
          Trang sau
        </button>

        <select
          className="form-select"
          style={{ width: "115px" ,  marginLeft: "10px"}}
          value={pageSize}
          disabled={loading}
          onChange={(e) => {
            setPageSize(Number(e.target.value));
            setCurrentPage(0);
          }}
        >
          <option value={5}>5 / trang</option>
          <option value={10}>10 / trang</option>
          <option value={20}>20 / trang</option>
          <option value={50}>50 / trang</option>
          <option value={100}>100 / trang</option>
        </select>
      </div>
    </div>
  );
}
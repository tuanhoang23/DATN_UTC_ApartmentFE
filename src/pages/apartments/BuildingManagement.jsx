import React, { useState, useEffect, useMemo } from "react";
import {
  Building2,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Edit2,
  Trash2,
  X,
  AlertCircle,
  Home
} from "lucide-react";
import {toast} from "react-toastify"
import buildingApi from "../../api/buildingApi";
import ApartmentPagination from "../../components/common/Pagination";
import BuildingFormModal from "../../components/buildings/BuildingFormModal";
import FloorFormModal from "../../components/buildings/FloorFormModal";
import BuildingDeleteModal from "../../components/buildings/BuildingDeleteModal";


function BuildingManagement() {
  // Tab điều hướng: "buildings" (Tòa nhà) hoặc "floors" (Tầng)
  const [activeTab, setActiveTab] = useState("buildings");

  // Dữ liệu Tòa nhà & Tầng
  const [buildings, setBuildings] = useState([]);
  const [floors, setFloors] = useState([]);
  const [loading, setLoading] = useState(false);

  // Bộ lọc, tìm kiếm & phân trang
  const [searchTerm, setSearchTerm] = useState("");
  const [filterBuilding, setFilterBuilding] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // State Modal Tòa Nhà
  const [showBuildingModal, setShowBuildingModal] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState(null);
  const [buildingForm, setBuildingForm] = useState({
    name: "",
    code: "",
    address:"",
    numberOfFloors: "",
    description: "",
    status: "ACTIVE",
  });

  // State Modal Tầng
  const [showFloorModal, setShowFloorModal] = useState(false);
  const [editingFloor, setEditingFloor] = useState(null);
  const [floorForm, setFloorForm] = useState({
    buildingId: "",
    floorNumber: "",
    name: "",
    status: "ACTIVE",
  });

  // Modal Xóa
  const [deleteTarget, setDeleteTarget] = useState(null); 


  const loadData = async () => {
    setLoading(true);
    try {
      const res = await buildingApi.getAll();
      console.log(">>> [BE RESPONSE - res]:", res);
      console.log(">>> [BE DATA - res.data]:", res.data);

      const data = Array.isArray(res.data) ? res.data : res.data?.content || res.data?.data;
      console.log(">>> [PARSED BUILDINGS DATA]:", data);

      if (Array.isArray(data) && data.length > 0) {
        setBuildings(data);
      } else {
        console.warn(">>> [BE DATA EMPTY OR INVALID]:", data);
      }
    } catch (err) {
      console.error(">>> [API ERROR]:", err);
      if (err.response) {
        console.error(">>> [BE ERROR RESPONSE]:", err.response.status, err.response.data);
      }
      console.log("Sử dụng dữ liệu tòa nhà có sẵn");
    } finally {
      setLoading(false);
    }
  };



  const loadFloor = async () => {
    setLoading(true);
    try {
      const res = await buildingApi.getFloor();
      console.log(">>> Dữ liệu Tầng từ BE:", res.data);

      const rawData = Array.isArray(res.data)
        ? res.data
        : res.data?.content || res.data?.data || [];

      // Chuẩn hóa dữ liệu: đảm bảo id không bao giờ bị null
      const data = rawData.map((f, idx) => ({
        ...f,
        id: f.id ?? f.floorId ?? (idx + 1),
        floorNumber: f.floorNumber ?? (idx + 1),
        name: f.name || f.description || `Tầng ${f.floorNumber ?? (idx + 1)}`,
        apartmentCount: f.totalApartments ?? f.apartmentCount ?? 0,
        status: f.status || "ACTIVE",
      }));

      if (Array.isArray(data) && data.length > 0) {
        setFloors(data);
      } else {
        console.warn("Backend không có dữ liệu tầng hoặc mảng rỗng");
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách tầng:", err);
      console.log("Sử dụng dữ liệu tầng có sẵn");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    loadFloor();
  }, []);


  // Lọc danh sách Tòa Nhà
  const filteredBuildings = useMemo(() => {
    return buildings.filter((b) => {
      const term = searchTerm.toLowerCase().trim();
      const matchSearch =
        !term ||
        (b.name && b.name.toLowerCase().includes(term)) ||
        (b.code && b.code.toLowerCase().includes(term)) ||
        (b.description && b.description.toLowerCase().includes(term));

      const matchStatus =
        filterStatus === "all" || String(b.status).toUpperCase() === filterStatus.toUpperCase();

      return matchSearch && matchStatus;
    });
  }, [buildings, searchTerm, filterStatus]);

  // Lọc danh sách Tầng
  const filteredFloors = useMemo(() => {
    return floors
      .filter((f) => {
        const term = searchTerm.toLowerCase().trim();
        const bName = buildings.find((b) => b.id === Number(f.buildingId))?.name || "";
        const matchSearch =
          !term ||
          String(f.floorNumber).includes(term) ||
          (f.name && f.name.toLowerCase().includes(term)) ||
          bName.toLowerCase().includes(term);

        const matchBuilding =
          filterBuilding === "all" || String(f.buildingId) === String(filterBuilding);

        const matchStatus =
          filterStatus === "all" || String(f.status).toUpperCase() === filterStatus.toUpperCase();

        return matchSearch && matchBuilding && matchStatus;
      })
      .sort((a, b) => a.buildingId - b.buildingId || a.floorNumber - b.floorNumber);
  }, [floors, buildings, searchTerm, filterBuilding, filterStatus]);

  // Phân trang danh sách hiển thị
  const activeList = activeTab === "buildings" ? filteredBuildings : filteredFloors;
  const totalElements = activeList.length;
  const totalPages = Math.ceil(totalElements / pageSize) || 1;
  const displayItems = activeList.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  // Mở modal thêm tòa nhà
  const handleOpenAddBuilding = () => {
    setEditingBuilding(null);
    setBuildingForm({
      name: "",
      code: "",
      address: "",
      numberOfFloors: "15",
      description: "",
      // status: "ACTIVE",
    });
    setShowBuildingModal(true);
  };

  // Mở modal sửa tòa nhà
  const handleOpenEditBuilding = (b) => {
    setEditingBuilding(b);
    setBuildingForm({
      name: b.name || "",
      code: b.buildingCode  || "",
      address: b.address || "",
      numberOfFloors: b.numberOfFloors || "",
      description: b.description || "",
      // status: b.status || "ACTIVE",
    });
    setShowBuildingModal(true);
  };

  // Submit Lưu Tòa Nhà
  const handleSubmitBuilding = async (e) => {
    e.preventDefault();

    if (!buildingForm.name.trim() || !buildingForm.code.trim()) {
      toast.error("Vui lòng nhập tên và mã tòa nhà!");
      return;
    }

    setLoading(true);

    try{
      const payload = {
        name : buildingForm.name.trim(),
        buildingCode : buildingForm.code.trim().toLocaleUpperCase(),
        numberOfFloors: Number(buildingForm.numberOfFloors) || 0,
        description: buildingForm.description?.trim() || "",
        address: buildingForm.address?.trim() || "",
      }

      if (editingBuilding) {
        await buildingApi.update(editingBuilding.id, payload);
        toast.success(`Đã cập nhật tòa nhà ${payload.name} thành công!`);
      } else {
        await buildingApi.create(payload);
        toast.success(`Đã thêm mới tòa nhà ${payload.name} thành công!`);
      }

      setShowBuildingModal(false);
      await loadData();

    }catch (err) {
      console.error("Lỗi thêm tòa nhà:", err);
      const errorMsg = err.response?.data?.message || err.response?.data || "Thêm tòa nhà thất bại!";
      toast.error(typeof errorMsg === "string" ? errorMsg : "Thêm tòa nhà thất bại!");
    } finally {
      setLoading(false);
    }

  };

  // Mở modal thêm tầng
  const handleOpenAddFloor = () => {
    setEditingFloor(null);
    setFloorForm({
      buildingId: buildings[0]?.id || 1,
      floorNumber: "",
      name: "",
      status: "ACTIVE",
    });
    setShowFloorModal(true);
  };

  // Mở modal sửa tầng
  const handleOpenEditFloor = (f) => {
    setEditingFloor(f);
    setFloorForm({
      buildingId: f.buildingId,
      floorNumber: f.floorNumber,
      name: f.name || `Tầng ${f.floorNumber}`,
    });
    setShowFloorModal(true);
  };

  // Submit Lưu Tầng
  const handleSubmitFloor = async (e) => {
    e.preventDefault();
    if (!floorForm.buildingId) {
      toast.error("Vui lòng chọn tòa nhà cho tầng!");
      return;
    }
    if (!floorForm.floorNumber) {
      toast.error("Vui lòng nhập số tầng!");
      return;
    }
        setLoading(true);
    try {
      const payload = {
        buildingId: Number(floorForm.buildingId),
        floorNumber: Number(floorForm.floorNumber),
        description: floorForm.name?.trim() || `Tầng ${floorForm.floorNumber}`,
      };
      if (editingFloor) {
        await buildingApi.updateFloor(editingFloor.id, payload);
        toast.success(`Đã cập nhật Tầng ${payload.floorNumber} thành công!`);
      } else {
        await buildingApi.createFloor(payload);
        toast.success(`Đã thêm mới Tầng ${payload.floorNumber} thành công!`);
      }
      setShowFloorModal(false);
      await loadFloor(); 
    } catch (err) {
      console.error("Lỗi khi lưu tầng:", err);
      const errorMsg =
      err.response?.data?.message || err.response?.data || "Thao tác tầng thất bại!";
      toast.error(typeof errorMsg === "string" ? errorMsg : "Thao tác tầng thất bại!");
    } finally {
      setLoading(false);
    }
    
  };

  // Xóa Tòa nhà hoặc Tầng
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setLoading(true);
    try {
      const { type, item } = deleteTarget;
      if (type === "building") {
        await buildingApi.delete(item.id);
        toast.success(`Đã xóa thành công tòa nhà "${item.name}"!`);
        await Promise.all([loadData(), loadFloor()]);
      } else {
  
        await buildingApi.deleteFloor(item.id);
        toast.success(`Đã xóa thành công ${item.name || `Tầng ${item.floorNumber}`}!`);
        await loadFloor();
      }
      // Đóng popup xác nhận xóa
      setDeleteTarget(null);
    } catch (err) {
      console.error("Lỗi khi xóa:", err);
      const errorMsg =
        err.response?.data?.message || err.response?.data || "Xóa không thành công! Vui lòng thử lại.";
      toast.error(typeof errorMsg === "string" ? errorMsg : "Xóa không thành công!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="management-container">
      {/* Tiêu đề & Hành động chuẩn hệ thống */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Quản Lý Tòa Nhà & Tầng</h1>
          <p className="dash-heading-subtitle">
            Hệ thống quản lý cơ sở hạ tầng chung cư, cấu trúc tòa nhà và danh sách tầng
          </p>
        </div>
        <div className="dash-actions-row">
          <button type="button" 
            className="btn-secondary" 
            onClick={() => {
              loadData();
              loadFloor();
            }}
            disabled={loading}>
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
          </button>
          {activeTab === "buildings" ? (
            <button type="button" className="btn-brand-primary" onClick={handleOpenAddBuilding}>
              <Plus size={14} /> Thêm Tòa Nhà
            </button>
          ) : (
            <button type="button" className="btn-brand-primary" onClick={handleOpenAddFloor}>
              <Plus size={14} /> Thêm Tầng
            </button>
          )}
        </div>
      </div>

      {/* Bảng Dữ Liệu & Toolbar - Đồng bộ 100% với ApartmentList và ResidentList */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="toolbar-controls-cluster">
            {/* Bộ chọn danh mục Tab */}
            <select
              className="filter-select font-semibold"
              value={activeTab}
              onChange={(e) => {
                setActiveTab(e.target.value);
                setCurrentPage(0);
                setSearchTerm("");
              }}
              style={{ fontWeight: 600, color: "var(--ad-ink)" }}
            >
              <option value="buildings">Danh sách Tòa nhà ({buildings.length})</option>
              <option value="floors">Cấu trúc Tầng theo Tòa ({floors.length})</option>
            </select>

            {/* Tìm kiếm */}
            <div className="table-search-input" style={{ width: 260 }}>
              <Search size={14} className="text-stone-400" />
              <input
                type="text"
                placeholder={
                  activeTab === "buildings" ? "Tìm tên tòa, mã tòa..." : "Tìm số tầng, tên tầng..."
                }
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(0);
                }}
              />
            </div>

            {/* Lọc Tòa nhà (khi ở Tab Tầng) */}
            {activeTab === "floors" && (
              <select
                className="filter-select"
                value={filterBuilding}
                onChange={(e) => {
                  setFilterBuilding(e.target.value);
                  setCurrentPage(0);
                }}
              >
                <option value="all">Tất cả tòa nhà</option>
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}

            {/* Lọc trạng thái */}
            {/* <select
              className="filter-select"
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setCurrentPage(0);
              }}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="MAINTENANCE">Đang bảo trì</option>
            </select> */}
          </div>

          <div className="text-xs text-stone-500 font-medium">
            Tổng cộng: <strong>{totalElements}</strong> {activeTab === "buildings" ? "tòa nhà" : "tầng"}
          </div>
        </div>

        {/* Nội dung bảng hoặc Trạng thái rỗng */}
        {loading ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải dữ liệu từ Backend...</span>
          </div>
        ) : displayItems.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon-shield">
              <Building2 size={26} />
            </div>
            <div className="empty-state-title">
              {activeTab === "buildings" ? "Chưa có dữ liệu tòa nhà" : "Chưa có dữ liệu tầng"}
            </div>
            <p className="empty-state-desc">
              Không tìm thấy dữ liệu nào phù hợp với điều kiện tìm kiếm.
            </p>
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              {activeTab === "buildings" ? (
                /* BẢNG 1: DANH SÁCH TÒA NHÀ */
                <>
                  <thead>
                    <tr>
                      <th>Tên Tòa Nhà</th>
                      <th>Mã Tòa</th>
                      <th>Số Tầng</th>
                      <th>Tổng Căn Hộ</th>
                      {/* <th>Trạng Thái</th> */}
                      <th>Mô Tả / Ghi Chú</th>
                      <th style={{ textAlign: "right" }}>Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayItems.map((item, index) => (
                      <tr
                        key={item.id ?? `building-${item.code ?? index}-${index}`}
                        onClick={() => {
                          setFilterBuilding(String(item.id));
                          setActiveTab("floors");
                          setCurrentPage(0);
                        }}
                        style={{ cursor: "pointer" }}
                        className="hover:bg-stone-50 transition-colors"
                      >
                        <td>
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center font-bold text-xs text-stone-900">
                              {item.code ? item.code.substring(0, 2) : "BL"}
                            </div>
                            <div>
                              <span className="resident-name-title">{item.name}</span>
                              {/* <span className="resident-sub-info">ID: #{item.id}</span> */}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="apartment-cell">
                            <span className="apt-badge">{item.buildingCode || `BLOCK_${item.id}`}</span>
                          </div>
                        </td>
                        <td>
                          <span className="font-medium text-stone-900 text-xs">
                            {item.numberOfFloors || "--"} Tầng
                          </span>
                        </td>
                        <td>
                          <span className="text-xs text-stone-700">
                            {item.totalApartments || 0} Căn
                          </span>
                        </td>
                        {/* <td>
                          {item.status === "ACTIVE" ? (
                            <span className="status-pill success">Hoạt động</span>
                          ) : (
                            <span className="status-pill warning">Bảo trì</span>
                          )}
                        </td> */}
                        <td>
                          <span className="text-xs text-stone-500">
                            {item.description || "Không có ghi chú"}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              className="table-action-btn"
                              title="Chỉnh sửa tòa nhà"
                              onClick={() => handleOpenEditBuilding(item)}
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              type="button"
                              className="table-action-btn text-rose-600 hover:text-rose-700"
                              title="Xóa tòa nhà"
                              onClick={() => setDeleteTarget({ type: "building", item })}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </>
              ) : (
                /* BẢNG 2: CẤU TRÚC TẦNG THEO TÒA */
                <>
                  <thead>
                    <tr>
                      <th>Số Tầng</th>
                      <th>Thuộc Tòa Nhà</th>
                      <th>Tên / Chức Năng Tầng</th>
                      <th>Số Căn Hộ</th>
                      <th>Trạng Thái</th>
                      <th style={{ textAlign: "right" }}>Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayItems.map((item, index) => {
                      const bObj = buildings.find((b) => b.id === Number(item.buildingId));
                      const rowKey =
                        item.id ??
                        item.floorId ??
                        `floor-${item.buildingId ?? "b"}-${item.floorNumber ?? index}-${index}`;
                      return (
                        <tr key={rowKey} className="hover:bg-stone-50 transition-colors">
                          <td>
                            <div className="apartment-cell">
                              <span className="apt-badge">Tầng {item.floorNumber}</span>
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <Building2 size={14} className="text-stone-400" />
                              <span className="font-semibold text-stone-900 text-xs">
                                {bObj?.name || `Tòa #${item.buildingId}`}
                              </span>
                            </div>
                          </td>
                          <td>
                            <span className="resident-name-title">{item.name || `Tầng ${item.floorNumber}`}</span>
                          </td>
                          <td>
                            <span className="font-medium text-stone-900 text-xs">
                              {item.totalApartments || 0} Căn hộ
                            </span>
                          </td>
                          <td>
                            {item.status === "ACTIVE" ? (
                              <span className="status-pill success">Hoạt động</span>
                            ) : (
                              <span className="status-pill warning">Bảo trì</span>
                            )}
                          </td>
                          <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                className="table-action-btn"
                                title="Chỉnh sửa tầng"
                                onClick={() => handleOpenEditFloor(item)}
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                type="button"
                                className="table-action-btn text-rose-600 hover:text-rose-700"
                                title="Xóa tầng"
                                onClick={() => setDeleteTarget({ type: "floor", item })}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </>
              )}
            </table>

            <ApartmentPagination
              currentPage={currentPage}
              totalPages={totalPages}
              pageSize={pageSize}
              loading={loading}
              setCurrentPage={setCurrentPage}
              setPageSize={setPageSize}
            />
          </div>
        )}
      </div>

      {/* ================= MODAL THÊM / SỬA TÒA NHÀ ================= */}
      <BuildingFormModal
        show={showBuildingModal}
        onClose={() => setShowBuildingModal(false)}
        editingBuilding={editingBuilding}
        buildingForm={buildingForm}
        setBuildingForm={setBuildingForm}
        onSubmit={handleSubmitBuilding}
      />

      {/* ================= MODAL THÊM / SỬA TẦNG ================= */}
      <FloorFormModal
        show={showFloorModal}
        onClose={() => setShowFloorModal(false)}
        editingFloor={editingFloor}
        floorForm={floorForm}
        setFloorForm={setFloorForm}
        buildings={buildings}
        onSubmit={handleSubmitFloor}
      />

      {/* ================= MODAL XÁC NHẬN XÓA ================= */}
      <BuildingDeleteModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default BuildingManagement;
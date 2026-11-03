import { useState, useMemo, useEffect } from "react";
import {
  Users,
  UserPlus,
  RefreshCw,
  Search,
  Edit2,
  Trash2,
  Phone,
  Mail,
  Shield,
} from "lucide-react";
import ApartmentPagination from "../../components/common/Pagination";
import UserFormModal from "../../components/users/UserFormModal";
import UserDetailModal from "../../components/users/UserDetailModal";
import UserDeleteModal from "../../components/users/UserDeleteModal";
import { toast } from "react-toastify";

import userApi from "../../api/userApi";


function UserList() {
  // State quản lý danh sách người dùng (hoàn toàn client-side UI)
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  // Bộ lọc, tìm kiếm và phân trang
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // State Modal Chi tiết User khi nhấn vào dòng
  const [selectedUserForDetail, setSelectedUserForDetail] = useState(null);

  // State Modal Thêm / Chỉnh sửa User
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  // State Modal Xác nhận Xóa
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Form State cho Thêm / Sửa
  const initialForm = {
    username: "",
    fullName: "",
    email: "",
    phone: "",
    password: "",
    roleId: 2, // 1: ADMIN, 2: RESIDENT, 3: STAFF
    status: "ACTIVE", // ACTIVE | INACTIVE
  };
  const [formData, setFormData] = useState(initialForm);


  const handleRefresh = () => {
    fetchUsers();
  };

  const fetchUsers = async () => {
    setLoading(true);
    try{
      const response = await userApi.getAll();
      console.log(">>> Dữ liệu User từ BE:", response.data);

      const rawData = Array.isArray(response.data)
      ? response.data
      : response.data?.content || response.data?.data || [];

      setUsers(rawData);

    }catch (err) {
      console.error("Lỗi khi tải danh sách người dùng:", err);
      toast.error(
        err?.response?.data?.message || "Lỗi khi tải danh sách người dùng từ máy chủ!"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUsers();
  }, []);


  // Lọc và tìm kiếm người dùng
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const term = searchTerm.toLowerCase().trim();
      const matchSearch =
        !term ||
        (u.username && u.username.toLowerCase().includes(term)) ||
        (u.fullName && u.fullName.toLowerCase().includes(term)) ||
        (u.email && u.email.toLowerCase().includes(term)) ||
        (u.phone && u.phone.toLowerCase().includes(term));

      const matchRole =
        filterRole === "all" || String(u.roleId) === String(filterRole);

      const matchStatus =
        filterStatus === "all" ||
        String(u.status || "ACTIVE").toUpperCase() === filterStatus.toUpperCase();

      return matchSearch && matchRole && matchStatus;
    });
  }, [users, searchTerm, filterRole, filterStatus]);

  // Phân trang dữ liệu
  const totalElements = filteredUsers.length;
  const totalPages = Math.ceil(totalElements / pageSize) || 1;
  const displayUsers = useMemo(() => {
    return filteredUsers.slice(
      currentPage * pageSize,
      (currentPage + 1) * pageSize
    );
  }, [filteredUsers, currentPage, pageSize]);

  // Mở modal Thêm mới
  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormData(initialForm);
    setFormErrors({});
    setShowPassword(false);
    setShowModal(true);
  };

  // Mở modal Sửa
  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormData({
      username: item.username || "",
      fullName: item.fullName || "",
      email: item.email || "",
      phone: item.phone || "",
      password: "",
      roleId: item.roleId || 2,
      status: item.status || "ACTIVE",
    });
    setFormErrors({});
    setShowPassword(false);
    setShowModal(true);
  };

  // Submit Thêm / Cập nhật người dùng qua Backend API
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!editingItem && !formData.username.trim()) {
      toast.error("Vui lòng nhập tên đăng nhập!");
      return;
    }

    if (!formData.fullName.trim()) {
      toast.error("Vui lòng nhập họ và tên người dùng!");
      return;
    }

    if (!formData.phone.trim()) {
      toast.error("Vui lòng nhập số điện thoại liên hệ!");
      return;
    }

    if (!editingItem && !formData.password.trim()) {
      toast.error("Vui lòng nhập mật khẩu cho tài khoản mới!");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        username: formData.username.trim(),
        fullName: formData.fullName.trim(),
        email: formData.email ? formData.email.trim() : "",
        phone: formData.phone.trim(),
        roleId: Number(formData.roleId) || 2,
        status: formData.status || "ACTIVE",
      };

      if (formData.password && formData.password.trim()) {
        payload.password = formData.password.trim();
      }

      if (editingItem) {
        await userApi.update(editingItem.id, payload);
        toast.success(`Đã cập nhật thông tin tài khoản @${editingItem.username} thành công!`);
      } else {
        await userApi.create(payload);
        toast.success(`Đã thêm mới tài khoản @${payload.username} thành công!`);
      }

      setShowModal(false);
      await fetchUsers();
    } catch (err) {
      console.error("Lỗi khi lưu tài khoản:", err);
      const errorMsg =
        err?.response?.data?.message ||
        err?.response?.data ||
        "Thao tác không thành công, vui lòng thử lại!";
      toast.error(typeof errorMsg === "string" ? errorMsg : "Thao tác không thành công!");
    } finally {
      setSubmitting(false);
    }
  };




  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await userApi.delete(deleteTarget.id);
      toast.success(`Đã xóa vĩnh viễn tài khoản @${deleteTarget.username}!`);
      setDeleteTarget(null);
      await fetchUsers();
    } catch (err) {
      console.error("Lỗi khi xóa tài khoản:", err);
      toast.error(
        err?.response?.data?.message || "Không thể xóa tài khoản, vui lòng thử lại!"
      );
      
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  // Helper định dạng ngày giờ
  const formatDateTime = (dt) => {
    if (!dt) return "--";
    return String(dt).replace("T", " ").substring(0, 16);
  };

  // Helper Render Badge Vai Trò
  const renderRoleBadge = (roleId) => {
    let id = Number(roleId);
    if (!id && typeof roleId === "string") {
      if (roleId === "ROLE_ADMIN" || roleId === "ADMIN") id = 1;
      else if (roleId === "ROLE_SECURITY" || roleId === "SECURITY") id = 2;
      else if (roleId === "ROLE_RESIDENT" || roleId === "RESIDENT") id = 3;
    }
    if (id === 1) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
          <Shield size={12} /> Admin
        </span>
      );
    }
    if (id === 2) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
          <Users size={12} /> Bảo vệ
        </span>
      );
    }
    if (id === 3) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <Shield size={12} /> Cư dân
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-700 border border-stone-200">
        Vai trò #{id || "--"}
      </span>
    );
  };

  // Helper Render Badge Trạng Thái
  const renderStatusBadge = (status) => {
    const s = String(status || "ACTIVE").toUpperCase();
    if (s === "ACTIVE") {
      return <span className="status-pill success">Hoạt động</span>;
    }
    if (s === "LOCKED") {
      return <span className="status-pill warning">Đã khóa</span>;
    }
    return <span className="status-pill danger">Ngừng hoạt động</span>;
  };

  return (
    <div className="management-container">
      {/* Tiêu đề & Hành động */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Quản Lý Tài Khoản Người Dùng</h1>
          <p className="dash-heading-subtitle">
            Giao diện quản lý danh sách tài khoản đăng nhập
          </p>
        </div>
        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleRefresh}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
          </button>
          <button
            type="button"
            className="btn-brand-primary"
            onClick={handleOpenAdd}
          >
            <UserPlus size={14} /> Thêm Tài Khoản
          </button>
        </div>
      </div>

      {/* Bảng Dữ Liệu & Toolbar */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="toolbar-controls-cluster">
            {/* Tìm kiếm */}
            <div className="table-search-input" style={{ width: 280 }}>
              <Search size={14} className="text-stone-400" />
              <input
                type="text"
                placeholder="Tìm username, họ tên, email, SĐT..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(0);
                }}
              />
            </div>

            {/* Lọc vai trò */}
            <select
              className="filter-select"
              value={filterRole}
              onChange={(e) => {
                setFilterRole(e.target.value);
                setCurrentPage(0);
              }}
            >
              <option value="all">Tất cả vai trò</option>
              <option value="1">Quản trị viên</option>
              <option value="3">Cư dân</option>
              <option value="2">Bảo vệ</option>
            </select>

            {/* Lọc trạng thái */}
            <select
              className="filter-select"
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setCurrentPage(0);
              }}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="INACTIVE">Đã khóa / Vô hiệu</option>
            </select>
          </div>

          <div className="text-xs text-stone-500 font-medium">
            Tổng cộng: <strong>{totalElements}</strong> tài khoản
          </div>
        </div>

        {/* Nội dung bảng hoặc Trạng thái rỗng */}
        {loading ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải danh sách tài khoản...</span>
          </div>
        ) : displayUsers.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon-shield">
              <Users size={26} />
            </div>
            <div className="empty-state-title">Chưa có tài khoản người dùng</div>
            <p className="empty-state-desc">
              Không tìm thấy tài khoản người dùng nào phù hợp với bộ lọc hiện tại.
              Bạn có thể nhấn nút <strong>"Thêm Tài Khoản"</strong> để tạo mới tài khoản.
            </p>
            <button
              type="button"
              className="btn-brand-primary mt-2"
              onClick={handleOpenAdd}
            >
              <UserPlus size={14} /> Thêm Tài Khoản Ngay
            </button>
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Người Dùng (User)</th>
                  <th>Tên Đăng Nhập</th>
                  <th>Thông Tin Liên Hệ</th>
                  <th>Vai Trò (Role)</th>
                  <th>Trạng Thái</th>
                  <th>Ngày Tạo</th>
                  <th style={{ textAlign: "right" }}>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {displayUsers.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedUserForDetail(item)}
                    style={{ cursor: "pointer" }}
                    className="hover:bg-stone-50 transition-colors"
                  >
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center font-bold text-xs text-stone-900">
                          {(item.fullName || item.username || "U").substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <span className="resident-name-title">
                            {item.fullName || item.username}
                          </span>
                          <span className="resident-sub-info">
                            ID: #{item.id}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="font-mono text-xs font-semibold text-stone-800 bg-stone-100 px-2 py-0.5 rounded">
                        @{item.username}
                      </span>
                    </td>
                    <td>
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium text-stone-900 flex items-center gap-1.5 text-xs">
                          <Phone size={12} className="text-stone-400" />
                          {item.phone || "--"}
                        </span>
                        {item.email && (
                          <span className="text-stone-400 flex items-center gap-1.5 text-xs">
                            <Mail size={12} />
                            {item.email}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>{renderRoleBadge(item.roleId)}</td>
                    <td>{renderStatusBadge(item.status)}</td>
                    <td>
                      <span className="text-xs text-stone-500">
                        {item.createdAt ? String(item.createdAt).replace("T", " ").substring(0, 16) : "--"}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          className="table-action-btn"
                          title="Chỉnh sửa tài khoản"
                          onClick={() => handleOpenEdit(item)}
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="table-action-btn text-rose-600 hover:text-rose-700"
                          title="Xóa tài khoản"
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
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

      {/* ================= MODAL THÊM / SỬA USER ================= */}
      <UserFormModal
        show={showModal}
        onClose={() => setShowModal(false)}
        editingItem={editingItem}
        formData={formData}
        setFormData={setFormData}
        formErrors={formErrors}
        setFormErrors={setFormErrors}
        showPassword={showPassword}
        setShowPassword={setShowPassword}
        submitting={submitting}
        onSubmit={handleSubmit}
      />

      {/* ================= MODAL CHI TIẾT USER ================= */}
      <UserDetailModal
        user={selectedUserForDetail}
        onClose={() => setSelectedUserForDetail(null)}
        onOpenEdit={handleOpenEdit}
        getRoleBadge={renderRoleBadge}
        getStatusBadge={renderStatusBadge}
        formatDateTime={formatDateTime}
      />

      {/* ================= MODAL XÁC NHẬN XÓA ================= */}
      <UserDeleteModal
        user={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        deleting={deleting}
      />
    </div>
  );
}

export default UserList;

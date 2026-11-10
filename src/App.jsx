import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/auth/login";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import AdminDashboard from "./pages/dashboard/AdminDashboard";
import ResidentDashboard from "./pages/dashboard/ResidentDashboard";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import PublicOnlyRoute from "./components/auth/PublicOnlyRoute";
import "./assets/css/toast.css";

function App() {
  return (
    <>
      <Routes>
        
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<Login />} />
        </Route>

        {/* ADMIN */}
        <Route element={<ProtectedRoute allowedRoles={["ADMIN", "ROLE_ADMIN"]} />}>
          <Route path="/admin" element={<AdminDashboard initialView="Tổng quan" />} />
          <Route path="/admin/buildings" element={<AdminDashboard initialView="Tòa nhà & Tầng" />} />
          <Route path="/admin/apartments" element={<AdminDashboard initialView="Danh sách Căn hộ" />} />
          <Route path="/admin/residents" element={<AdminDashboard initialView="Hồ sơ Cư dân" />} />
          <Route path="/admin/users" element={<AdminDashboard initialView="Quản lý Tài khoản" />} />
          <Route path="/admin/invoices" element={<AdminDashboard initialView="Hóa đơn & Thu phí" />} />
          <Route path="/admin/maintenance" element={<AdminDashboard initialView="Yêu cầu kỹ thuật" />} />
          <Route path="/admin/facilities" element={<AdminDashboard initialView="Tiện ích & Đặt chỗ" />} />
          <Route path="/admin/vehicles" element={<AdminDashboard initialView="Thẻ ra vào & Xe" />} />
        </Route>

        {/* RESIDENT */}
        <Route element={<ProtectedRoute allowedRoles={["RESIDENT", "ROLE_RESIDENT"]} />}>
          <Route path="/resident" element={<ResidentDashboard />} />
          <Route path="/resident/vehicles" element={<ResidentDashboard initialView="Thẻ xe & Ra vào" />} />
          <Route path="/my-vehicles" element={<ResidentDashboard initialView="Thẻ xe & Ra vào" />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>

      <ToastContainer
        position="top-right"
        autoClose={3500}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnFocusLoss={false}
        draggable
        pauseOnHover
        theme="light"
        toastClassName="smart-toast-custom"
        bodyClassName="smart-toast-body"
      />
    </>
  );
}

export default App;
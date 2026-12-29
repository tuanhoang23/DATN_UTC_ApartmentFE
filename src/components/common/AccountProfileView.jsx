import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  User,
  Building2,
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  Circle,
  RefreshCw,
  Copy,
  Check,
  RotateCcw,
} from "lucide-react";
import userApi from "../../api/userApi";
import residentApi from "../../api/residentApi";
import { getAuthUser, normalizeRole } from "../../utils/auth";
import { toast } from "react-toastify";

function ProfileField({ label, value, mono = false, muted = false }) {
  return (
    <div className="profile-data-item">
      <div className="profile-data-label">{label}</div>
      <div
        className={`profile-data-value${mono ? " is-mono" : ""}${muted ? " is-muted" : ""}`}
        title={typeof value === "string" ? value : undefined}
      >
        {value}
      </div>
    </div>
  );
}

export default function AccountProfileView({ residentProfileData = null }) {
  const authUser = getAuthUser();
  const userRole = normalizeRole(authUser?.role);

  const [activeTab, setActiveTab] = useState(
    localStorage.getItem("mustChangePassword") === "true" ? "security" : "account"
  );
  const [userProfile, setUserProfile] = useState(null);
  const [residentProfile, setResidentProfile] = useState(residentProfileData);
  const [loading, setLoading] = useState(true);
  const [copiedUsername, setCopiedUsername] = useState(false);

  // Form Đổi mật khẩu
  const [pwdForm, setPwdForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwdErrors, setPwdErrors] = useState({});
  const [showOldPwd, setShowOldPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [changingPwd, setChangingPwd] = useState(false);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    try {
      const requests = [userApi.getMyProfile()];
      if (userRole === "RESIDENT" && !residentProfileData) {
        requests.push(residentApi.getMyProfile());
      }

      const results = await Promise.allSettled(requests);

      if (results[0]?.status === "fulfilled") {
        const data = results[0].value?.data?.data || results[0].value?.data;
        if (data) setUserProfile(data);
      }

      if (results[1]?.status === "fulfilled") {
        const resData = results[1].value?.data?.data || results[1].value?.data;
        if (resData) setResidentProfile(resData);
      }
    } catch (err) {
      console.error("Lỗi tải hồ sơ cá nhân:", err);
    } finally {
      setLoading(false);
    }
  }, [userRole, residentProfileData]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    if (residentProfileData) {
      setResidentProfile(residentProfileData);
    }
  }, [residentProfileData]);

  const passwordMetrics = useMemo(() => {
    const val = pwdForm.newPassword || "";
    const minLen = val.length >= 6;
    const hasLetterAndDigit = /[A-Za-z]/.test(val) && /\d/.test(val);
    const hasSpecialOrUpper = /[^A-Za-z0-9]/.test(val) || /[A-Z]/.test(val);
    const matchesConfirm =
      pwdForm.confirmPassword.length > 0 && val === pwdForm.confirmPassword;

    let score = 0;
    if (minLen) score += 1;
    if (val.length >= 8) score += 1;
    if (hasLetterAndDigit) score += 1;
    if (hasSpecialOrUpper) score += 1;

    const passedChecks = [minLen, hasLetterAndDigit, matchesConfirm].filter(Boolean).length;

    const strengthLabel = !val
      ? "Chưa nhập"
      : score <= 1
      ? "Yếu"
      : score === 2
      ? "Trung bình"
      : score === 3
      ? "Khá tốt"
      : "Mạnh";

    const barColor =
      score <= 1
        ? "#e11d48"
        : score === 2
        ? "#d97706"
        : score === 3
        ? "#0284c7"
        : "#16a34a";

    const badgeTone =
      score <= 1
        ? "danger"
        : score === 2
        ? "warning"
        : score === 3
        ? "info"
        : "success";

    return {
      minLen,
      hasLetterAndDigit,
      matchesConfirm,
      passedChecks,
      score,
      strengthLabel,
      barColor,
      badgeTone,
    };
  }, [pwdForm]);

  const hasPwdInput = Boolean(
    pwdForm.oldPassword || pwdForm.newPassword || pwdForm.confirmPassword
  );

  const handleFieldChange = (field, value) => {
    setPwdForm((prev) => ({ ...prev, [field]: value }));
    if (pwdErrors[field]) {
      setPwdErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleResetPwdForm = () => {
    setPwdForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
    setPwdErrors({});
    setShowOldPwd(false);
    setShowNewPwd(false);
    setShowConfirmPwd(false);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    const errors = {};

    if (!pwdForm.oldPassword.trim()) {
      errors.oldPassword = "Vui lòng nhập mật khẩu hiện tại";
    }
    if (!pwdForm.newPassword.trim()) {
      errors.newPassword = "Vui lòng nhập mật khẩu mới";
    } else if (pwdForm.newPassword.trim().length < 6) {
      errors.newPassword = "Mật khẩu mới phải có tối thiểu 6 ký tự";
    } else if (pwdForm.oldPassword && pwdForm.oldPassword === pwdForm.newPassword) {
      errors.newPassword = "Mật khẩu mới không được trùng với mật khẩu hiện tại";
    }

    if (!pwdForm.confirmPassword.trim()) {
      errors.confirmPassword = "Vui lòng nhập lại mật khẩu mới để xác nhận";
    } else if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      errors.confirmPassword = "Mật khẩu xác nhận chưa trùng khớp";
    }

    if (Object.keys(errors).length > 0) {
      setPwdErrors(errors);
      return;
    }

    setChangingPwd(true);
    try {
      await userApi.updatePassword({
        oldPassword: pwdForm.oldPassword,
        newPassword: pwdForm.newPassword,
      });
      localStorage.removeItem("mustChangePassword");
      toast.success(
        "Đổi mật khẩu thành công! Vui lòng sử dụng mật khẩu mới cho lần đăng nhập sau."
      );
      handleResetPwdForm();
    } catch (err) {
      console.error("Lỗi đổi mật khẩu:", err);
      const errMsg =
        typeof err.response?.data === "string"
          ? err.response.data
          : err.response?.data?.message ||
            "Mật khẩu hiện tại không chính xác hoặc không hợp lệ!";
      setPwdErrors({ oldPassword: errMsg });
      toast.error(errMsg);
    } finally {
      setChangingPwd(false);
    }
  };

  const displayName =
    residentProfile?.fullName ||
    userProfile?.fullName ||
    authUser?.sub ||
    "Người dùng";
  const displayUsername = userProfile?.username || authUser?.sub || "---";
  const displayEmail = userProfile?.email || residentProfile?.email || "";
  const displayPhone = userProfile?.phone || residentProfile?.phone || "";
  const avatarInitial =
    displayName.trim().split(/\s+/).pop()?.charAt(0)?.toUpperCase() || "U";

  const isActiveAccount = !userProfile?.status || userProfile.status === "ACTIVE";

  const roleLabel =
    userRole === "SECURITY"
      ? "Bảo vệ / An ninh"
      : userRole === "ADMIN"
      ? "Quản trị viên"
      : "Cư dân";

  const statusLabel = isActiveAccount
    ? "Đang hoạt động"
    : userProfile.status === "INACTIVE"
    ? "Ngừng hoạt động"
    : userProfile.status;

  const handleCopyUsername = () => {
    if (!displayUsername || displayUsername === "---") return;
    navigator.clipboard.writeText(displayUsername);
    setCopiedUsername(true);
    toast.success(`Đã sao chép tên đăng nhập: ${displayUsername}`);
    setTimeout(() => setCopiedUsername(false), 1800);
  };

  const renderResidenceType = (type) => {
    const upper = String(type || "").toUpperCase();
    switch (upper) {
      case "PERMANENT_RESIDENCE":
      case "PERMANENT":
        return "Thường trú";
      case "TEMPORARY_RESIDENCE":
      case "TEMPORARY":
        return "Tạm trú";
      case "OWNER":
        return "Chủ sở hữu";
      case "TENANT":
        return "Người thuê";
      case "FAMILY_MEMBER":
        return "Thành viên gia đình";
      case "UNKNOWN":
        return "Chưa xác định";
      default:
        return type || "Cư dân";
    }
  };

  const renderGender = (g) => {
    if (!g) return "Chưa cập nhật";
    const upper = String(g).toUpperCase();
    if (upper === "MALE" || upper === "NAM") return "Nam";
    if (upper === "FEMALE" || upper === "NỮ" || upper === "NU") return "Nữ";
    return g;
  };

  const profileTabs = useMemo(() => {
    const items = [{ id: "account", label: "Tài khoản", icon: User }];
    if (userRole === "RESIDENT") {
      items.push({ id: "residence", label: "Cư trú", icon: Building2 });
    }
    items.push({ id: "security", label: "Bảo mật", icon: ShieldCheck });
    return items;
  }, [userRole]);

  const sectionMeta =
    activeTab === "account"
      ? {
          step: "01",
          title: "Thông tin tài khoản",
          subtitle: "Thông tin đăng nhập và liên hệ xác thực trên hệ thống",
        }
      : activeTab === "residence"
      ? {
          step: "02",
          title: "Hồ sơ nhân khẩu & căn hộ",
          subtitle: "Dữ liệu cư trú đã đăng ký với Ban Quản Lý tòa nhà",
        }
      : {
          step: userRole === "RESIDENT" ? "03" : "02",
          title: "Bảo mật & Đổi mật khẩu",
          subtitle: "Cập nhật mật khẩu định kỳ để đảm bảo an toàn cho tài khoản",
        };

  return (
    <div className="management-container">
      {/* Header Banner chuẩn dự án */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Hồ Sơ Cá Nhân & Bảo Mật Tài Khoản</h1>
          <p className="dash-heading-subtitle">
            Thông tin định danh trong hệ thống Smart Apartment và thiết lập mật khẩu đăng nhập.
          </p>
        </div>
        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={fetchProfile}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
          </button>
        </div>
      </div>

      <div className="profile-page-wrap">
        {/* 1. Identity Summary Card */}
        <section className="profile-hero-card" aria-label="Tóm tắt tài khoản">
          <div className="profile-hero-identity">
            <div className="profile-avatar-badge" aria-hidden="true">
              {avatarInitial}
              {isActiveAccount && <span className="profile-avatar-dot" />}
            </div>

            <div className="profile-hero-meta">
              <h2 className="profile-hero-name">{displayName}</h2>
              <div className="profile-hero-username">{displayUsername}</div>
              <div className="profile-hero-pills">
                <span className={`status-pill ${isActiveAccount ? "success" : "warning"}`}>
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isActiveAccount ? "bg-emerald-600" : "bg-amber-600"
                    }`}
                  />
                  {statusLabel}
                </span>
                <span className="status-pill info">{roleLabel}</span>
                {userRole === "RESIDENT" && residentProfile?.apartmentCode && (
                  <span className="profile-apt-pill">
                    Căn hộ {residentProfile.apartmentCode}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="profile-hero-actions">
            <button
              type="button"
              onClick={handleCopyUsername}
              className="btn-secondary"
              style={{ fontSize: 12.5, padding: "8px 14px" }}
              title="Sao chép tên đăng nhập"
            >
              {copiedUsername ? (
                <>
                  <Check size={14} className="text-emerald-600" /> Đã sao chép
                </>
              ) : (
                <>
                  <Copy size={14} /> Sao chép tài khoản
                </>
              )}
            </button>
          </div>
        </section>

        {/* 2. Equal-Width Tab Navigation Bar */}
        <div
          className={`profile-tab-bar${profileTabs.length === 2 ? " two-cols" : ""}`}
          role="tablist"
          aria-label="Danh mục hồ sơ cá nhân"
        >
          {profileTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`profile-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`profile-panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`profile-tab-btn${isActive ? " active" : ""}`}
              >
                <Icon size={16} strokeWidth={isActive ? 2.2 : 1.8} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* 3. Main Content Surface */}
        <section
          id={`profile-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`profile-tab-${activeTab}`}
          className="profile-content-card"
        >
          <div className="profile-section-head">
            <div>
              <div className="profile-section-title-row">
                <span className="profile-step-index">{sectionMeta.step}</span>
                <h3 className="profile-section-title">{sectionMeta.title}</h3>
              </div>
              <p className="profile-section-subtitle">{sectionMeta.subtitle}</p>
            </div>
          </div>

          {loading && activeTab !== "security" ? (
            <div className="loading-spinner-box" style={{ padding: "40px 16px" }}>
              <div className="spinner-ring" />
              <span className="loading-text">Đang tải thông tin hồ sơ...</span>
            </div>
          ) : activeTab === "account" ? (
            <>
              <div className="profile-data-grid">
                <ProfileField label="Tên đăng nhập" value={displayUsername} mono />
                <ProfileField
                  label="Số điện thoại"
                  value={displayPhone || "Chưa cập nhật"}
                  mono={Boolean(displayPhone)}
                  muted={!displayPhone}
                />
                <ProfileField
                  label="Email xác thực"
                  value={displayEmail || "Chưa cập nhật"}
                  muted={!displayEmail}
                />
                <ProfileField
                  label="Ngày tham gia"
                  value={
                    userProfile?.createdAt
                      ? new Date(userProfile.createdAt).toLocaleDateString("vi-VN")
                      : "Hệ thống quản trị"
                  }
                />
              </div>

              <div className="profile-footnote">
                Thông tin tài khoản được quản lý tập trung bởi Ban Quản Lý tòa nhà. Nếu cần cập
                nhật số điện thoại hoặc email xác thực, vui lòng liên hệ quầy lễ tân hoặc gửi yêu
                cầu hỗ trợ.
              </div>
            </>
          ) : activeTab === "residence" && userRole === "RESIDENT" ? (
            residentProfile ? (
              <>
                {residentProfile.apartmentCode && (
                  <div className="profile-apartment-banner">
                    <div>
                      <div className="profile-apartment-eyebrow">CĂN HỘ ĐANG CƯ TRÚ</div>
                      <div className="profile-apartment-code">
                        {residentProfile.apartmentCode}
                      </div>
                      <div className="profile-apartment-meta">
                        {residentProfile.buildingName
                          ? `${residentProfile.buildingName} · Căn hộ ${residentProfile.apartmentCode}`
                          : `Căn hộ ${residentProfile.apartmentCode}`}
                      </div>
                    </div>

                    <span className="status-pill info">
                      {renderResidenceType(residentProfile.residenceType)}
                    </span>
                  </div>
                )}

                <div className="profile-data-grid">
                  <ProfileField
                    label="Họ và tên đăng ký"
                    value={residentProfile.fullName || displayName}
                  />
                  <ProfileField
                    label="Số CCCD / CMND"
                    value={residentProfile.citizenId || "Chưa cập nhật"}
                    mono={Boolean(residentProfile.citizenId)}
                    muted={!residentProfile.citizenId}
                  />
                  <ProfileField
                    label="Loại hình cư trú"
                    value={renderResidenceType(residentProfile.residenceType)}
                  />
                  <ProfileField
                    label="Ngày chuyển vào"
                    value={
                      residentProfile.moveInDate
                        ? new Date(residentProfile.moveInDate).toLocaleDateString("vi-VN")
                        : "---"
                    }
                    muted={!residentProfile.moveInDate}
                  />
                  <ProfileField
                    label="Ngày sinh"
                    value={
                      residentProfile.dateOfBirth
                        ? new Date(residentProfile.dateOfBirth).toLocaleDateString("vi-VN")
                        : "---"
                    }
                    muted={!residentProfile.dateOfBirth}
                  />
                  <ProfileField
                    label="Giới tính"
                    value={renderGender(residentProfile.gender)}
                    muted={!residentProfile.gender}
                  />
                </div>
              </>
            ) : (
              <div className="p-4 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl">
                Tài khoản chưa liên kết với hồ sơ nhân khẩu cư dân.
              </div>
            )
          ) : (
            <form
              onSubmit={handleChangePassword}
              className="profile-security-grid"
              noValidate
            >
              {/* Form đổi mật khẩu bên trái */}
              <div className="profile-pwd-form">
                <div className="form-field-group">
                  <label htmlFor="pwd-old">
                    Mật khẩu hiện tại <span className="text-rose-500">*</span>
                  </label>
                  <div className="profile-pwd-input-wrap">
                    <input
                      id="pwd-old"
                      type={showOldPwd ? "text" : "password"}
                      autoComplete="current-password"
                      value={pwdForm.oldPassword}
                      onChange={(e) => handleFieldChange("oldPassword", e.target.value)}
                      placeholder="Nhập mật khẩu hiện tại"
                      aria-invalid={Boolean(pwdErrors.oldPassword)}
                      className={`profile-pwd-input${pwdErrors.oldPassword ? " has-error" : ""}`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowOldPwd(!showOldPwd)}
                      aria-label={showOldPwd ? "Ẩn mật khẩu hiện tại" : "Hiện mật khẩu hiện tại"}
                      className="profile-pwd-toggle"
                    >
                      {showOldPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {pwdErrors.oldPassword && (
                    <span className="text-xs text-rose-600 font-medium" role="alert">
                      {pwdErrors.oldPassword}
                    </span>
                  )}
                </div>

                <div className="form-field-group">
                  <label htmlFor="pwd-new">
                    Mật khẩu mới <span className="text-rose-500">*</span>
                  </label>
                  <div className="profile-pwd-input-wrap">
                    <input
                      id="pwd-new"
                      type={showNewPwd ? "text" : "password"}
                      autoComplete="new-password"
                      value={pwdForm.newPassword}
                      onChange={(e) => handleFieldChange("newPassword", e.target.value)}
                      placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
                      aria-invalid={Boolean(pwdErrors.newPassword)}
                      className={`profile-pwd-input${pwdErrors.newPassword ? " has-error" : ""}`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPwd(!showNewPwd)}
                      aria-label={showNewPwd ? "Ẩn mật khẩu mới" : "Hiện mật khẩu mới"}
                      className="profile-pwd-toggle"
                    >
                      {showNewPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {pwdErrors.newPassword && (
                    <span className="text-xs text-rose-600 font-medium" role="alert">
                      {pwdErrors.newPassword}
                    </span>
                  )}

                  {pwdForm.newPassword.length > 0 && (
                    <div className="profile-strength-box">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-stone-500">
                          Mức độ an toàn mật khẩu
                        </span>
                        <span className={`status-pill ${passwordMetrics.badgeTone}`}>
                          {passwordMetrics.strengthLabel}
                        </span>
                      </div>
                      <div className="profile-strength-bars" aria-hidden="true">
                        {[1, 2, 3, 4].map((step) => (
                          <div
                            key={step}
                            className="profile-strength-seg"
                            style={{
                              backgroundColor:
                                passwordMetrics.score >= step
                                  ? passwordMetrics.barColor
                                  : undefined,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="form-field-group">
                  <label htmlFor="pwd-confirm">
                    Xác nhận mật khẩu mới <span className="text-rose-500">*</span>
                  </label>
                  <div className="profile-pwd-input-wrap">
                    <input
                      id="pwd-confirm"
                      type={showConfirmPwd ? "text" : "password"}
                      autoComplete="new-password"
                      value={pwdForm.confirmPassword}
                      onChange={(e) => handleFieldChange("confirmPassword", e.target.value)}
                      placeholder="Nhập lại mật khẩu mới để xác nhận"
                      aria-invalid={Boolean(pwdErrors.confirmPassword)}
                      className={`profile-pwd-input${
                        pwdErrors.confirmPassword ? " has-error" : ""
                      }`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                      aria-label={
                        showConfirmPwd ? "Ẩn mật khẩu xác nhận" : "Hiện mật khẩu xác nhận"
                      }
                      className="profile-pwd-toggle"
                    >
                      {showConfirmPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {pwdErrors.confirmPassword && (
                    <span className="text-xs text-rose-600 font-medium" role="alert">
                      {pwdErrors.confirmPassword}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={changingPwd}
                    aria-busy={changingPwd}
                    className="btn-brand-primary justify-center"
                    style={{ height: 42, paddingLeft: 22, paddingRight: 22 }}
                  >
                    <KeyRound size={15} />
                    {changingPwd ? "Đang cập nhật..." : "Cập Nhật Mật Khẩu"}
                  </button>

                  {hasPwdInput && (
                    <button
                      type="button"
                      onClick={handleResetPwdForm}
                      disabled={changingPwd}
                      className="btn-secondary"
                      style={{ height: 42, paddingLeft: 16, paddingRight: 16 }}
                    >
                      <RotateCcw size={14} /> Xóa nhập liệu
                    </button>
                  )}
                </div>
              </div>

              {/* Tiêu chuẩn bảo mật bên phải */}
              <aside className="profile-security-aside" aria-label="Tiêu chuẩn mật khẩu">
                <div className="profile-security-aside-head">
                  <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                    <ShieldCheck size={16} className="text-stone-900 shrink-0" />
                    Tiêu chuẩn mật khẩu
                  </div>
                  <span
                    className={`status-pill ${
                      passwordMetrics.passedChecks === 3 ? "success" : "info"
                    }`}
                  >
                    {passwordMetrics.passedChecks}/3 đạt
                  </span>
                </div>

                <div className="profile-checklist">
                  <div
                    className={`profile-check-row${passwordMetrics.minLen ? " passed" : ""}`}
                  >
                    {passwordMetrics.minLen ? (
                      <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-emerald-600" />
                    ) : (
                      <Circle size={15} className="shrink-0 mt-0.5 text-stone-300" />
                    )}
                    <span>Tối thiểu 6 ký tự (khuyên dùng từ 8 ký tự trở lên)</span>
                  </div>

                  <div
                    className={`profile-check-row${
                      passwordMetrics.hasLetterAndDigit ? " passed" : ""
                    }`}
                  >
                    {passwordMetrics.hasLetterAndDigit ? (
                      <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-emerald-600" />
                    ) : (
                      <Circle size={15} className="shrink-0 mt-0.5 text-stone-300" />
                    )}
                    <span>Kết hợp chữ cái và chữ số để tăng độ phức tạp</span>
                  </div>

                  <div
                    className={`profile-check-row${
                      passwordMetrics.matchesConfirm ? " passed" : ""
                    }`}
                  >
                    {passwordMetrics.matchesConfirm ? (
                      <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-emerald-600" />
                    ) : (
                      <Circle size={15} className="shrink-0 mt-0.5 text-stone-300" />
                    )}
                    <span>Mật khẩu xác nhận trùng khớp với mật khẩu mới</span>
                  </div>
                </div>

                <div className="profile-security-tip">
                  Không chia sẻ mật khẩu đăng nhập hoặc mã QR ra vào với người khác để bảo vệ an
                  toàn cho tài khoản và căn hộ của bạn.
                </div>
              </aside>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

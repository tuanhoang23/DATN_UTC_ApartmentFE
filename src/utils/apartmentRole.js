export function getApartmentUserRole(apt) {
  if (!apt) {
    return {
      isOwner: false,
      roleLabel: "Cư dân",
      headerTag: "Cư dân",
      isRentedOutView: false,
    };
  }

  const rawOwnership = String(apt.ownershipStatus || "").toUpperCase();
  const isOwner =
    apt.isOwner === true ||
    rawOwnership === "ACTIVE" ||
    rawOwnership === "OWNER";

  if (isOwner) {
    const isRentedOutView = apt.status === "RENTED" && !apt.isLivingHere;
    return {
      isOwner: true,
      roleLabel: "Chính chủ",
      headerTag: isRentedOutView ? "Cho thuê (Chỉ xem)" : "Chính chủ",
      isRentedOutView,
    };
  }

  if (
    rawOwnership === "TENANT" ||
    (rawOwnership === "RESIDING" && apt.status === "RENTED")
  ) {
    return {
      isOwner: false,
      roleLabel: "Người thuê",
      headerTag: "Đang thuê",
      isRentedOutView: false,
    };
  }

  if (rawOwnership === "MEMBER" || rawOwnership === "RESIDING") {
    return {
      isOwner: false,
      roleLabel: "Thành viên",
      headerTag: "Thành viên",
      isRentedOutView: false,
    };
  }

  if (rawOwnership === "INACTIVE" || rawOwnership === "PAST") {
    return {
      isOwner: false,
      roleLabel: "Đã chuyển đi",
      headerTag: "Đã chuyển đi",
      isRentedOutView: false,
    };
  }

  return {
    isOwner: false,
    roleLabel: "Thành viên",
    headerTag: "Thành viên",
    isRentedOutView: false,
  };
}

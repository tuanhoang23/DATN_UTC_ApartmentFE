import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Home,
  Plus,
  RefreshCw,
  Search,
  Filter,
  Eye,
  Edit2,
  Trash2,
  AlertCircle,
  X,
  CheckCircle2,
  Layers,
  Building2,
  Info,
  UserPlus,
  ArrowLeftRight,
  UserCheck,
  Users
} from "lucide-react";
import apartmentApi from "../../api/apartmentApi";
import buildingApi from "../../api/buildingApi";
import residentApi from "../../api/residentApi";
import ApartmentPagination from "../../components/common/Pagination";
import ApartmentFormModal from "../../components/apartments/ApartmentFormModal";
import ApartmentDeleteModal from "../../components/apartments/ApartmentDeleteModal";
import AddOwnerModal from "../../components/apartments/AddOwnerModal";
import ChangeOwnerModal from "../../components/apartments/ChangeOwnerModal";
import AddMemberModal from "../../components/apartments/AddMemberModal";
import ApartmentDetailModal from "../../components/apartments/ApartmentDetailModal";
import { toast } from "react-toastify";


function ApartmentList() {
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Bộ lọc & Tìm kiếm
  const [searchTerm, setSearchTerm] = useState("");
  const [filterBuilding, setFilterBuilding] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // State Modal Chi Tiết Căn Hộ
  const [detailApartment, setDetailApartment] = useState(null);

  // State Modal Thêm / Sửa
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [buildings, setBuildings] = useState([]);
  const [floors, setFloors] = useState([]);
  const [loadingFloors, setLoadingFloors] = useState(false);


  // Form State
  const initialForm = {
    roomNumber: "",
    building: "",
    floorId: "",
    area: "",
    numberOfRooms: "2",
    status: "AVAILABLE",
    monthlyFee: "",
    description: "",
  };
  const [formData, setFormData] = useState(initialForm);

  // Modal Xóa
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Modal Thêm Chủ Sở Hữu
  const [showAddOwnerModal, setShowAddOwnerModal] = useState(false);
  const [selectedApartmentForOwner, setSelectedApartmentForOwner] = useState(null);
  const [addOwnerForm, setAddOwnerForm] = useState({
    ownerName: "",
    phoneNumber: "",
    nationalId: "",
    email: "",
    ownershipDate: new Date().toISOString().substring(0, 10),
    status: "OWNER_NOT_OCCUPIED",
    notes: "",
  });
  const [submittingAddOwner, setSubmittingAddOwner] = useState(false);

  // Modal Đổi Chủ Sở Hữu
  const [showChangeOwnerModal, setShowChangeOwnerModal] = useState(false);
  const [selectedApartmentForChange, setSelectedApartmentForChange] = useState(null);
  const [changeOwnerForm, setChangeOwnerForm] = useState({
    newOwnerName: "",
    phoneNumber: "",
    nationalId: "",
    email: "",
    transferDate: new Date().toISOString().substring(0, 10),
    status: "OWNER_OCCUPIED",
    transferReason: "",
  });
  const [submittingChangeOwner, setSubmittingChangeOwner] = useState(false);

  // Tìm kiếm cư dân để điền thông tin tự động vào Modal Thêm / Đổi chủ sở hữu
  const [availableResidents, setAvailableResidents] = useState([]);
  const [loadingResidentSearch, setLoadingResidentSearch] = useState(false);
  const [residentSearchKeyword, setResidentSearchKeyword] = useState("");
  const [selectedResidentInfo, setSelectedResidentInfo] = useState(null);
  const [showAllResidents, setShowAllResidents] = useState(false);

  // Modal Thêm Thành Viên Căn Hộ
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [selectedApartmentForMember, setSelectedApartmentForMember] = useState(null);
  const [addMemberForm, setAddMemberForm] = useState({
    fullName: "",
    phoneNumber: "",
    nationalId: "",
    email: "",
    relationship: "FAMILY_MEMBER",
    notes: "",
  });
  const [submittingAddMember, setSubmittingAddMember] = useState(false);
  const [apartmentMembers, setApartmentMembers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  // Gọi API lấy dữ liệu căn hộ từ Backend
  // const loadApartments = async () => {
  //   setLoading(true);
  //   setError(null);
  //   try {
  //     const params = {};
  //     if (searchTerm) params.search = searchTerm;
  //     if (filterBuilding !== "all") params.building = filterBuilding;
  //     if (filterStatus !== "all") params.status = filterStatus;

  //     const res = await apartmentApi.getAll(params);
  //     console.log("Dữ liệu căn hộ từ Backend:", res.data);

  //     // Xử lý dữ liệu trả về từ Spring Boot (Array hoặc Page Object)
  //     const resultData = Array.isArray(res.data)
  //       ? res.data
  //       : res.data?.content || res.data?.data || [];

  //     setApartments(resultData);
  //   } catch (err) {
  //     console.error("Lỗi gọi API /apartments:", err);
  //     setError(
  //       err.response?.data?.message ||
  //       "Không thể tải danh sách căn hộ từ Backend (http://lrenderStatusBadgealhost:8080/apartments). Vui lòng kiểm tra server Backend!"
  //     );
  //     setApartments([]);
  //   } finally {
  //     setLoading(false);
  //   }
  // };
  const loadApartments = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const fetchSize = 500;
      const firstRes = await apartmentApi.getAll({ page: 0, size: fetchSize });
      const resData = firstRes.data;

      // Xử lý linh hoạt cả 3 kiểu response: Spring Page, Array thuần hoặc bọc ApiResponse
      let items = [];
      if (Array.isArray(resData)) {
        items = resData;
      } else if (resData?.content && Array.isArray(resData.content)) {
        items = [...resData.content];
        const apiTotalPages = Number(resData.totalPages || 1);
        if (apiTotalPages > 1) {
          const restRequests = [];
          for (let p = 1; p < apiTotalPages; p += 1) {
            restRequests.push(apartmentApi.getAll({ page: p, size: fetchSize }));
          }
          const restResponses = await Promise.allSettled(restRequests);
          restResponses.forEach((r) => {
            if (r.status === "fulfilled" && Array.isArray(r.value?.data?.content)) {
              items.push(...r.value.data.content);
            }
          });
        }
      } else if (resData?.data && Array.isArray(resData.data)) {
        items = resData.data;
      } else if (resData?.result && Array.isArray(resData.result)) {
        items = resData.result;
      }

      // Chuẩn hóa và đồng bộ trạng thái thực tế:
      // Nếu căn hộ có 0 thành viên cư trú (memberCount === 0):
      // - Nếu ĐÃ CÓ CHỦ SỞ HỮU (ownerName / ownerId): Trạng thái chuẩn là OWNER_NOT_OCCUPIED (Đã mua - màu tím).
      // - Nếu CHƯA CÓ CHỦ SỞ HỮU: Trạng thái chuẩn là AVAILABLE (Còn trống - màu đỏ).
      const normalizedItems = items.map((apt) => {
        const count = Number(apt.memberCount || 0);
        const hasOwner = Boolean(apt.ownerName || apt.ownerId);

        if (count === 0 && apt.status !== "MAINTENANCE") {
          const expectedStatus = hasOwner ? "OWNER_NOT_OCCUPIED" : "AVAILABLE";
          if (apt.status !== expectedStatus) {
            // Tự động đồng bộ cập nhật Backend nếu trạng thái chưa chuẩn
            apartmentApi.updateStatus(apt.id, expectedStatus).catch(() => {});
            return { ...apt, status: expectedStatus };
          }
        }
        return apt;
      });

      setApartments(normalizedItems);
    } catch (error) {
      console.error("Lỗi tải danh sách căn hộ:", error);

      setError(
        error.response?.data?.message ??
        "Không thể tải danh sách căn hộ."
      );

      setApartments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApartments();
  }, [loadApartments]);

  const filteredApartments = useMemo(() => {
    const list = Array.isArray(apartments) ? apartments : [];
    const keyword = searchTerm.trim().toLowerCase();
    const selectedBuildingObj =
      filterBuilding && filterBuilding !== "all"
        ? buildings.find((b) => String(b.id) === String(filterBuilding))
        : null;
    const selectedBuildingName = selectedBuildingObj?.name
      ? String(selectedBuildingObj.name).trim().toLowerCase()
      : "";

    return list.filter((item) => {
      // 1. Lọc theo tòa nhà
      if (filterBuilding && filterBuilding !== "all") {
        const matchId =
          item.buildingId != null && String(item.buildingId) === String(filterBuilding);
        const matchName =
          selectedBuildingName &&
          String(item.buildingName || "").trim().toLowerCase() === selectedBuildingName;
        if (!matchId && !matchName) return false;
      }

      // 2. Lọc theo trạng thái
      if (filterStatus && filterStatus !== "all") {
        if (String(item.status || "").toUpperCase() !== String(filterStatus).toUpperCase()) {
          return false;
        }
      }

      // 3. Tìm kiếm tức thì client-side (không gọi lại BE, không nháy bảng)
      if (keyword) {
        const code = String(item.apartmentCode || item.roomNumber || "").toLowerCase();
        const building = String(item.buildingName || "").toLowerCase();
        const floor = item.floorNumber != null ? String(item.floorNumber).toLowerCase() : "";
        const floorText = floor ? `tầng ${floor}` : "";
        const owner = String(item.ownerName || "").toLowerCase();
        const phone = String(item.ownerPhone || item.phone || "").toLowerCase();
        const desc = String(item.description || "").toLowerCase();

        if (
          !code.includes(keyword) &&
          !building.includes(keyword) &&
          !floor.includes(keyword) &&
          !floorText.includes(keyword) &&
          !owner.includes(keyword) &&
          !phone.includes(keyword) &&
          !desc.includes(keyword)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [apartments, buildings, searchTerm, filterBuilding, filterStatus]);

  const totalElements = filteredApartments.length;
  const totalPages = Math.ceil(totalElements / pageSize);

  const displayApartments = useMemo(() => {
    const safePage = totalPages > 0 ? Math.min(currentPage, totalPages - 1) : 0;
    const start = safePage * pageSize;
    return filteredApartments.slice(start, start + pageSize);
  }, [filteredApartments, currentPage, pageSize, totalPages]);

  // load tòa nhà abvc
  useEffect(() => {
  const loadBuildings = async () => {
    try {
      const res = await buildingApi.getAll();
      console.log("Dữ liệu tòa nhà:", res.data);

      const data = Array.isArray(res.data)
        ? res.data
        : res.data?.content || res.data?.data || [];

      setBuildings(data);
    } catch (error) {
      console.error("Lỗi tải danh sách tòa nhà:", error);
    }
  };

  loadBuildings();
}, []);

  // Mở modal Thêm mới
  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormData(initialForm);
    setShowModal(true);
  };

  // Mở modal Chỉnh sửa
  const handleOpenEdit = async  (item) => {
    const buildingId = String(
    buildings.find((b) => b.name === item.buildingName)?.id ?? ""
    );

    setEditingItem(item);

    setFormData({
      roomNumber: item.apartmentCode || item.code || "",
      building: buildingId,
      floorId: String(item.floorId ?? ""),
      area: item.area ?? "",
      bedrooms: String(item.numberOfRooms ?? ""),
      status: item.status || "AVAILABLE",
      monthlyFee: item.monthlyFee || item.price || "",
      description: item.description || "",
    });

    if (buildingId) {
      await loadFloors(buildingId);
    } else {
      setFloors([]);
    }

    setShowModal(true);
  };

  // Submit Form tạo hoặc cập nhật
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.building) {
      toast.warning("Vui lòng chọn tòa nhà!");
      return;
    }

    if (!formData.floorId) {
      toast.warning("Vui lòng chọn tầng!");
      return;
    }

    if (!formData.roomNumber.trim()) {
      toast.warning("Vui lòng nhập mã căn hộ!");
      return;
    }

    if (!formData.area || Number(formData.area) <= 0) {
      toast.warning("Diện tích phải lớn hơn 0!");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        apartmentCode: formData.roomNumber.trim(),
        floorId: Number(formData.floorId),
        area: Number(formData.area),
        numberOfRooms: Number(formData.bedrooms),
        status: formData.status,
        description: formData.description.trim(),
      };

      console.log("Payload căn hộ gửi lên:", payload);

      if (editingItem) {
        await apartmentApi.update(editingItem.id, payload);
        toast.success("Cập nhật căn hộ thành công!");
      } else {
        await apartmentApi.create(payload);
        toast.success("Thêm căn hộ thành công!");
      }

      setShowModal(false);
      setFormData(initialForm);

      await loadApartments();
    } catch (err) {
      console.error("Lỗi khi lưu căn hộ:", err);
      toast.error(
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Không thể lưu căn hộ. Vui lòng kiểm tra lại!"
      );
        console.error("Lỗi khi lưu căn hộ:", err);
        console.log("Base URL:", err.config?.baseURL);
        console.log("API URL:", err.config?.url);
        console.log("HTTP Method:", err.config?.method);
        console.log("HTTP Status:", err.response?.status);
        console.log("Response:", err.response?.data);
        console.log("Error message:", err.message);
        console.error("Lỗi khi lưu căn hộ:", error);

        const status = error.response?.status;
        const responseData = error.response?.data;

        let message = "Có lỗi xảy ra khi lưu căn hộ. Vui lòng thử lại.";

        if (status === 409) {
            message = "Mã căn hộ đã tồn tại, vui lòng nhập mã khác.";
        } else if (status === 500) {
            const backendMessage = responseData?.message || "";

            if (
                backendMessage.includes("Duplicate entry") ||
                backendMessage.includes("UK1y4ci8oku55pj7jty5xia18el")
            ) {
                message = "Mã căn hộ đã tồn tại, vui lòng nhập mã khác.";
            } else {
                message = "Lỗi hệ thống khi lưu căn hộ.";
            }
        } else if (error.response?.data?.message) {
            message = error.response.data.message;
        } else if (!error.response) {
            message = "Không thể kết nối đến máy chủ.";
        }

        setError(message);

    } finally {
      setSubmitting(false);
    }
  };
  //tải tầng khi chọn tòa nhà
  const loadFloors = async (buildingId) =>{
    if(!buildingId){
      setFloors([]);
      return;
    }
    setLoadingFloors(true);

    try{
      const res = await apartmentApi.getFloorByBuildingId(buildingId);

      const data = Array.isArray(res.data) ? res.data : res.data?.content || res.data?.data ||[];
      
      setFloors(data);
    
    }catch (error) {
      console.error("Lỗi tải danh sách tầng:", error);
      setFloors([]);
    } finally {
      setLoadingFloors(false);
    }
  }

  // Xác nhận Xóa căn hộ
const handleDelete = async (item) => {
  if (!item || item.id == null) {
    toast.error("Không tìm thấy ID căn hộ!");
    return;
  }

  const apartmentCode =
    item.apartmentCode ||
    item.roomNumber ||
    item.code ||
    "không xác định";

  try {
    await apartmentApi.delete(item.id);

    setDeleteTarget(null);
    toast.success(`Đã xóa căn hộ ${apartmentCode} thành công!`);

    await loadApartments();
  } catch (error) {
    console.error("Lỗi khi xóa căn hộ:", error);
    toast.error(
      error.response?.data?.message ||
      error.response?.data?.error ||
      "Không thể xóa căn hộ!"
    );
  }
};

  // Tải danh sách cư dân từ Backend để tìm kiếm và fill tự động
      useEffect(() => {
        // Chỉ kích hoạt tìm kiếm khi một trong các modal đang mở
        const isModalOpen = showAddOwnerModal || showChangeOwnerModal ||
        showAddMemberModal;
        if (!isModalOpen) return;

        const delayTimer = setTimeout(async () => {
          setLoadingResidentSearch(true);
          try {
            const params = {
              page: 0,
              size: 100, // Lấy tối đa 100 kết quả để hiển thị đầy đủ danh sách
              status: "ACTIVE", // Chỉ lấy cư dân đang hoạt động
            };

            const kw = residentSearchKeyword.trim();
            if (kw) {
              params.keyword = kw; // Gửi từ khóa xuống tham số keyword

            }

            const res = await residentApi.getAll(params);
            const raw = res.data;
            const resultData = Array.isArray(raw)
              ? raw
              : raw?.content || raw?.data || raw?.result || [];

            setAvailableResidents(resultData);
          } catch (err) {
            console.error("Lỗi khi tìm kiếm cư dân từ Backend:", err);
            setAvailableResidents([]);
          } finally {
            setLoadingResidentSearch(false);
          }
        }, 300);

        return () => clearTimeout(delayTimer);
      }, [
        residentSearchKeyword,
        showAddOwnerModal,
        showChangeOwnerModal,
        showAddMemberModal,
      ]);

      // Chọn cư dân để điền vào Form Thêm Chủ Sở Hữu
      const handleSelectResidentForAddOwner = (resident) => {
        setAddOwnerForm((prev) => ({
          ...prev,
          ownerName: resident.fullName || resident.name || "",
          phoneNumber: resident.phoneNumber || resident.phone || "",
          nationalId: resident.nationalId || resident.identityCard ||
          resident.citizenId || "",
          email: resident.email || "",
        }));
        setSelectedResidentInfo(resident);
        setResidentSearchKeyword("");
        setShowAllResidents(false);
      };

      // Chọn cư dân để điền vào Form Đổi Chủ Sở Hữu
      const handleSelectResidentForChangeOwner = (resident) => {
        setChangeOwnerForm((prev) => ({
          ...prev,
          newOwnerName: resident.fullName || resident.name || "",
          phoneNumber: resident.phone || resident.phoneNumber || "",
          nationalId:
            resident.citizenId ||
            resident.nationalId ||
            resident.identityCard ||
            "",
          email: resident.email || "",
        }));
        setSelectedResidentInfo(resident);
        setResidentSearchKeyword("");
        setShowAllResidents(false);
      };

      // Chọn cư dân để điền vào Form Thêm Thành Viên
      const handleSelectResidentForAddMember = (resident) => {
        setAddMemberForm((prev) => ({
          ...prev,
          fullName: resident.fullName || resident.name || "",
          phoneNumber: resident.phone || resident.phoneNumber || "",
          nationalId:
            resident.citizenId ||
            resident.nationalId ||
            resident.identityCard ||
            "",
          email: resident.email || "",
        }));
        setSelectedResidentInfo(resident);
        setResidentSearchKeyword("");
        setShowAllResidents(false);
      };

      const searchResidentsFiltered = availableResidents;

  // Mở modal Thêm Chủ Sở Hữu
  const handleOpenAddOwner = (item) => {
    const hasMembers = Number(item?.memberCount || 0) > 0;
    setSelectedApartmentForOwner(item);
    setAddOwnerForm({
      ownerName: "",
      phoneNumber: "",
      nationalId: "",
      email: "",
      ownershipDate: new Date().toISOString().substring(0, 10),
      status: hasMembers ? (item?.status || "OWNER_OCCUPIED") : "OWNER_NOT_OCCUPIED",
      notes: "",
    });
    setResidentSearchKeyword("");
    setSelectedResidentInfo(null);
    setShowAllResidents(false);
    setShowAddOwnerModal(true);
  };

  // Submit Thêm Chủ Sở Hữu
  const handleSubmitAddOwner = async (e) => {
    e.preventDefault();
    if (!addOwnerForm.ownerName.trim()) {
      toast.warning("Vui lòng nhập họ tên chủ sở hữu!");
      return;
    }
    if (!addOwnerForm.phoneNumber.trim()) {
      toast.warning("Vui lòng nhập số điện thoại!");
      return;
    }
    if (!addOwnerForm.nationalId.trim()) {
      toast.warning("Vui lòng nhập số CCCD/CMND!");
      return;
    }

    setSubmittingAddOwner(true);
    try {
      const payload = {
        apartmentId: selectedApartmentForOwner?.id,
        residentId: selectedResidentInfo?.id,
        ownerName: addOwnerForm.ownerName.trim(),
        phoneNumber: addOwnerForm.phoneNumber.trim(),
        nationalId: addOwnerForm.nationalId.trim(),
        email: addOwnerForm.email.trim(),
        ownershipDate: addOwnerForm.ownershipDate,
        status: addOwnerForm.status,
        notes: addOwnerForm.notes.trim(),
      };

      await apartmentApi.addOwner(selectedApartmentForOwner?.id, payload);
      toast.success(`Thêm chủ sở hữu cho căn hộ ${selectedApartmentForOwner?.apartmentCode || selectedApartmentForOwner?.roomNumber || ""} thành công!`);
      setShowAddOwnerModal(false);
      await loadApartments();
    } catch (err) {
      console.error("Lỗi khi thêm chủ sở hữu:", err);
      toast.error(
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Không thể thêm chủ sở hữu. Vui lòng kiểm tra lại!"
      );
    } finally {
      setSubmittingAddOwner(false);
    }
  };

  // Mở modal Đổi Chủ Sở Hữu
  const handleOpenChangeOwner = (item) => {
    const hasMembers = Number(item?.memberCount || 0) > 0;
    setSelectedApartmentForChange(item);
    setChangeOwnerForm({
      newOwnerName: "",
      phoneNumber: "",
      nationalId: "",
      email: "",
      transferDate: new Date().toISOString().substring(0, 10),
      status: hasMembers
        ? item?.status === "RENTED"
          ? "RENTED"
          : "OWNER_OCCUPIED"
        : "OWNER_NOT_OCCUPIED",
      transferReason: "",
    });
    setResidentSearchKeyword("");
    setSelectedResidentInfo(null);
    setShowAllResidents(false);
    setShowChangeOwnerModal(true);
  };

  // Submit Đổi Chủ Sở Hữu
  
const handleSubmitChangeOwner = async (e) => {
  e.preventDefault();

  // Bắt buộc phải chọn cư dân từ danh sách Backend
  if (!selectedResidentInfo?.id) {
    toast.warning("Vui lòng tìm kiếm và chọn chủ sở hữu mới từ danh sách cư dân!");
    return;
  }

  if (!selectedApartmentForChange?.id) {
    toast.error("Không tìm thấy ID căn hộ cần đổi chủ!");
    return;
  }

  setSubmittingChangeOwner(true);

  try {
    const payload = {
      apartmentId: Number(selectedApartmentForChange.id),
      newResidentId: Number(selectedResidentInfo.id),
      status: changeOwnerForm.status,
    };

    await apartmentApi.changeOwner(payload);

    toast.success(
      `Đổi chủ sở hữu căn hộ ${
        selectedApartmentForChange.apartmentCode ||
        selectedApartmentForChange.roomNumber ||
        ""
      } thành công!`
    );

    setShowChangeOwnerModal(false);
    setSelectedResidentInfo(null);
    setResidentSearchKeyword("");

    await loadApartments();
  } catch (err) {
    console.error("Lỗi khi đổi chủ sở hữu:", err);
    toast.error(
      err.response?.data?.message ||
      err.response?.data?.error ||
      "Không thể đổi chủ sở hữu. Vui lòng kiểm tra lại!"
    );
  } finally {
    setSubmittingChangeOwner(false);
  }
};

  // Mở modal Thêm Thành Viên Căn Hộ
  const handleOpenAddMember = async (item) => {
   setSelectedApartmentForMember(item);

  setAddMemberForm({
    fullName: "",
    phoneNumber: "",
    nationalId: "",
    email: "",
    relationship: "FAMILY_MEMBER",
    notes: "",
  });

  setResidentSearchKeyword("");
  setSelectedResidentInfo(null);
  setShowAllResidents(false);
  setShowAddMemberModal(true);


  // Gọi BE lấy thành viên đang cư trú trong căn hộ được chọn
  setLoadingMembers(true);

  try {
    const res = await apartmentApi.getMemberInHousehold(item.id);

    const members = Array.isArray(res.data)
      ? res.data
      : res.data?.content || res.data?.data || [];

    setApartmentMembers(members);
  } catch (err) {
    console.error("Lỗi khi tải thành viên căn hộ:", err);
    setApartmentMembers([]);
  } finally {
    setLoadingMembers(false);
  }
  };

  // Submit Thêm Thành Viên
  const handleSubmitAddMember = async (e) => {
    e.preventDefault();

    if (!addMemberForm.fullName.trim()) {
      toast.warning("Vui lòng nhập họ tên thành viên hoặc chọn từ danh sách cư dân!");
      return;
    }

    setSubmittingAddMember(true);
    try {
      // Chuẩn bị payload thêm thành viên
      const payload = {
        id: String(selectedResidentInfo.id),
        citizenId: selectedResidentInfo.citizenId,
        fullName: selectedResidentInfo.fullName,
        email: selectedResidentInfo.email,
      };

      console.log("Payload thêm thành viên:", payload);

      // BƯỚC 1: Gọi API gửi dữ liệu xuống BE
      const response = await apartmentApi.addResidentToApartment(
        selectedApartmentForMember.id,
        payload
      );

      // Thêm thành viên vào danh sách hiển thị tức thì
      const newMemberObj = {
        id: selectedResidentInfo?.id || Date.now(),
        fullName: payload.fullName,
        citizenId: payload.nationalId,
        email: payload.email,
        // relationship: payload.relationship,
        // phoneNumber: payload.phoneNumber,
        
      };

      setApartmentMembers((prev) => [newMemberObj, ...prev]);
      setApartments((prev) =>
        prev.map((apt) =>
          apt.id === selectedApartmentForMember?.id
            ? { ...apt, memberCount: (Number(apt.memberCount) || 0) + 1 }
            : apt
        )
      );
      await loadApartments();

      toast.success(
        `Thêm thành viên ${payload.fullName} vào căn hộ ${
          selectedApartmentForMember?.apartmentCode ||
          selectedApartmentForMember?.roomNumber ||
          ""
        } thành công!`
      );

      // Reset form sau khi thêm
      setAddMemberForm({
        fullName: "",
        phoneNumber: "",
        nationalId: "",
        email: "",
        relationship: "FAMILY_MEMBER",
        notes: "",
      });
      setSelectedResidentInfo(null);
      setResidentSearchKeyword("");

    } catch (err) {
      console.error("Lỗi khi thêm thành viên:", err);
      toast.error(
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Không thể thêm thành viên. Vui lòng kiểm tra lại!"
      );
    } finally {
      setSubmittingAddMember(false);
    }
  };


  // Render badge trạng thái căn hộ
  const renderStatusBadge = (status) => {
    switch (status) {
      case "AVAILABLE":
        return <span className="status-pill danger">Còn trống</span>;
      case "MAINTENANCE":
        return <span className="status-pill warning">Đang bảo trì</span>;
      case "RENTED":
        return <span className="status-pill info">Cho thuê</span>;
      case "OWNER_OCCUPIED":
        return <span className="status-pill success">Đang sinh sống</span>;
      case "OWNER_NOT_OCCUPIED":
        return <span className="status-pill purple">Đã mua</span>;
      
      default:
        return <span className="status-pill">{status || "Chưa xác định"}</span>;
    }
  };

  return (
    <div className="management-container">
      {/* Tiêu đề & Hành động */}
      <div className="dash-hero-banner">
        <div className="table-header-title-box">
          <h1 className="dash-heading-title">Quản Lý Danh Sách Căn Hộ</h1>
          <p className="dash-heading-subtitle">
            Hệ thống quản lý thông tin các phòng, tòa nhà, phân tầng và tình trạng cư trú thực tế
          </p>
        </div>
        <div className="dash-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={loadApartments}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm Mới
          </button>
          <button
            type="button"
            className="btn-brand-primary"
            onClick={handleOpenAdd}
          >
            <Plus size={14} /> Thêm Căn Hộ
          </button>
        </div>
      </div>

      {/* Thông báo lỗi nếu Backend chưa sẵn sàng */}
      {error && (
        <div className="error-banner-box">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            className="underline font-semibold text-xs ml-4"
            onClick={loadApartments}
          >
            Thử kết nối lại
          </button>
        </div>
      )}

      {/* Bảng Dữ Liệu & Toolbar */}
      <div className="table-section-card">
        <div className="table-toolbar-head">
          <div className="toolbar-controls-cluster">
            {/* Tìm kiếm */}
            <div className="table-search-input" style={{ width: 260 }}>
              <Search size={14} className="text-stone-400 shrink-0" />
              <input
                type="text"
                placeholder="Tìm mã phòng, tòa nhà, chủ hộ..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(0);
                }}
              />
              {searchTerm && (
                <button
                  type="button"
                  className="table-search-clear"
                  onClick={() => {
                    setSearchTerm("");
                    setCurrentPage(0);
                  }}
                  aria-label="Xóa từ khóa tìm kiếm"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Lọc tòa nhà */}
            <select
              className="filter-select"
              value={filterBuilding}
              onChange={(e) => {
                setFilterBuilding(e.target.value);
                setCurrentPage(0);
              }}
              required
            >
              <option value="all">-- Chọn tòa nhà --</option>
              {buildings.map((building) => (
                <option key={building.id} value={building.id}>
                  {building.name}
                </option>
              ))}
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
              <option value="AVAILABLE">Còn trống</option>
              <option value="OWNER_NOT_OCCUPIED">Đã mua</option>
              <option value="OWNER_OCCUPIED">Đang sinh sống</option>
              <option value="RENTED">Cho thuê</option>
              <option value="MAINTENANCE">Đang bảo trì</option>
            </select>
          </div>

          <div className="text-xs text-stone-500 font-medium">
            Tổng cộng: <strong>{totalElements}</strong> căn hộ
          </div>
        </div>

        {/* Nội dung bảng hoặc Trạng thái tải / rỗng */}
        {loading ? (
          <div className="loading-spinner-box">
            <div className="spinner-ring" />
            <span className="loading-text">Đang tải dữ liệu căn hộ từ Backend...</span>
          </div>
        ) : displayApartments.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon-shield">
              <Home size={26} />
            </div>
            <div className="empty-state-title">
              {apartments.length > 0 ? "Không tìm thấy căn hộ phù hợp" : "Chưa có dữ liệu căn hộ"}
            </div>
            <p className="empty-state-desc">
              {apartments.length > 0 ? (
                "Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc tòa nhà / trạng thái."
              ) : (
                <>
                  Chưa có căn hộ nào được ghi nhận. Bạn có thể nhấn vào nút{" "}
                  <strong>"Thêm Căn Hộ"</strong> để tạo mới dữ liệu lên hệ thống.
                </>
              )}
            </p>
            {apartments.length > 0 ? (
              <button
                type="button"
                className="btn-secondary mt-2"
                onClick={() => {
                  setSearchTerm("");
                  setFilterBuilding("all");
                  setFilterStatus("all");
                  setCurrentPage(0);
                }}
              >
                Xóa bộ lọc
              </button>
            ) : (
              <button
                type="button"
                className="btn-brand-primary mt-2"
                onClick={handleOpenAdd}
              >
                <Plus size={14} /> Thêm Căn Hộ Ngay
              </button>
            )}
          </div>
        ) : (
          <div className="data-table-responsive">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Mã Căn Hộ</th>
                  <th>Tòa Nhà / Vị Trí</th>
                  <th>Diện Tích & Kết Cấu</th>
                  <th>Chủ sở hữu</th>
                  <th style={{ textAlign: "center" }}>Số Thành Viên</th>
                  <th>Trạng Thái</th>
                  <th>Mô Tả / Ghi Chú</th>
                  <th style={{ textAlign: "center" }}>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {displayApartments.map((item) => (
                  <tr
                    key={item.id || item.roomNumber}
                    className="hover:bg-blue-50/40 transition-colors"
                  >
                    <td
                      onClick={() => setDetailApartment(item)}
                      style={{ cursor: "pointer" }}
                      title="Bấm để xem chi tiết căn hộ & thành viên"
                    >
                      <div className="apartment-cell">
                        <span className="apt-badge">{item.apartmentCode || item.code}</span>
                      </div>
                    </td>
                    <td
                      onClick={() => setDetailApartment(item)}
                      style={{ cursor: "pointer" }}
                      title="Bấm để xem chi tiết căn hộ & thành viên"
                    >
                      <span className="resident-name-title">
                        {item.buildingName || "Chưa rõ tòa"}
                      </span>
                      <span className="resident-sub-info">
                        Tầng {item.floorNumber || "--"}
                      </span>
                    </td>
                    <td
                      onClick={() => setDetailApartment(item)}
                      style={{ cursor: "pointer" }}
                      title="Bấm để xem chi tiết căn hộ & thành viên"
                    >
                      <span className="font-medium text-stone-900">
                        {item.area ? `${item.area} m²` : "--"}
                      </span>
                      <span className="block text-xs text-stone-400">
                        {item.numberOfRooms || 0} PN
                      </span>
                    </td>
                    <td
                      onClick={() => setDetailApartment(item)}
                      style={{ cursor: "pointer" }}
                      title="Bấm để xem chi tiết căn hộ & thành viên"
                    >
                      <span className="text-xs text-stone-700 font-medium">
                        {item.ownerName || "Chưa có chủ sở hữu"}
                      </span>
                    </td>
                    <td
                      style={{ textAlign: "center", cursor: "pointer" }}
                      onClick={() => setDetailApartment(item)}
                      title="Bấm để xem chi tiết căn hộ & thành viên"
                    >
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold"
                        style={{
                          color: Number(item.memberCount || 0) > 0 ? "#008B8B" : "#78716c",
                        }}
                      >
                        {item.memberCount || 0}
                      </span>
                    </td>
                    <td
                      onClick={() => setDetailApartment(item)}
                      style={{ cursor: "pointer" }}
                      title="Bấm để xem chi tiết căn hộ & thành viên"
                    >
                      {renderStatusBadge(
                        Number(item.memberCount || 0) === 0 && item.status !== "MAINTENANCE"
                          ? item.ownerName || item.ownerId
                            ? "OWNER_NOT_OCCUPIED"
                            : "AVAILABLE"
                          : item.status
                      )}
                    </td>
                    <td
                      onClick={() => setDetailApartment(item)}
                      style={{ cursor: "pointer" }}
                      title="Bấm để xem chi tiết căn hộ & thành viên"
                    >
                      <span className="text-xs text-stone-500">
                        {item.description || "Không có ghi chú"}
                      </span>
                    </td>
                    <td style={{ textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        {/* Nút Thêm chủ sở hữu: Nếu đã có chủ thì làm mờ và vô hiệu hóa không cho bấm */}
                        {(() => {
                          const hasOwner = Boolean(
                            item.status === "OWNER_OCCUPIED" ||
                            item.status === "OWNER_NOT_OCCUPIED" ||
                            item.ownerId ||
                            item.ownerName ||
                            item.residentId
                          );

                          return (
                            <button
                              type="button"
                              className={`table-action-btn ${
                                hasOwner
                                  ? "opacity-10 cursor-not-allowed text-stone-400 bg-stone-100 hover:text-stone-400 hover:bg-stone-100"
                                  : "text-blue-600 hover:text-blue-700"
                              }`}
                              title={hasOwner ? "Căn hộ này đã có chủ sở hữu" : "Thêm chủ sở hữu"}
                              onClick={() => !hasOwner && handleOpenAddOwner(item)}
                              disabled={hasOwner}
                            >
                              <UserPlus size={14} />
                            </button>
                          );
                        })()}

                        <button
                          type="button"
                          className="table-action-btn text-emerald-600 hover:text-emerald-700"
                          title="Thêm thành viên căn hộ"
                          onClick={() => handleOpenAddMember(item)}
                        >
                          <Users size={14} />
                        </button>

                        <button
                          type="button"
                          className="table-action-btn text-amber-600 hover:text-amber-700"
                          title="Đổi chủ sở hữu"
                          onClick={() => handleOpenChangeOwner(item)}
                        >
                          <ArrowLeftRight size={14} />
                        </button>

                        <button
                          type="button"
                          className="table-action-btn"
                          title="Chỉnh sửa căn hộ"
                          onClick={() => handleOpenEdit(item)}
                        >
                          <Edit2 size={14} />
                        </button>

                        <button
                          type="button"
                          className="table-action-btn text-rose-600 hover:text-rose-700"
                          title="Xóa căn hộ"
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

      {/* ================= MODAL THÊM / SỬA CĂN HỘ ================= */}
      <ApartmentFormModal
        show={showModal}
        onClose={() => setShowModal(false)}
        editingItem={editingItem}
        formData={formData}
        setFormData={setFormData}
        buildings={buildings}
        floors={floors}
        loadingFloors={loadingFloors}
        loadFloors={loadFloors}
        submitting={submitting}
        onSubmit={handleSubmit}
      />

      {/* ================= MODAL XÁC NHẬN XÓA ================= */}
      <ApartmentDeleteModal
        target={deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={(target) => handleDelete(target)}
        deleting={deleting}
      />

      {/* ================= MODAL THÊM CHỦ SỞ HỮU ================= */}
      <AddOwnerModal
        show={showAddOwnerModal}
        onClose={() => setShowAddOwnerModal(false)}
        selectedApartmentForOwner={selectedApartmentForOwner}
        addOwnerForm={addOwnerForm}
        setAddOwnerForm={setAddOwnerForm}
        submitting={submittingAddOwner}
        onSubmit={handleSubmitAddOwner}
        availableResidents={availableResidents}
        loadingResidentSearch={loadingResidentSearch}
        residentSearchKeyword={residentSearchKeyword}
        setResidentSearchKeyword={setResidentSearchKeyword}
        searchResidentsFiltered={searchResidentsFiltered}
        showAllResidents={showAllResidents}
        setShowAllResidents={setShowAllResidents}
        selectedResidentInfo={selectedResidentInfo}
        onSelectResident={handleSelectResidentForAddOwner}
        onClearSelectedResident={() => {
          setSelectedResidentInfo(null);
          setResidentSearchKeyword("");
        }}
      />

      {/* ================= MODAL ĐỔI CHỦ SỞ HỮU ================= */}
      <ChangeOwnerModal
        show={showChangeOwnerModal}
        onClose={() => setShowChangeOwnerModal(false)}
        selectedApartmentForChange={selectedApartmentForChange}
        changeOwnerForm={changeOwnerForm}
        setChangeOwnerForm={setChangeOwnerForm}
        submitting={submittingChangeOwner}
        onSubmit={handleSubmitChangeOwner}
        availableResidents={availableResidents}
        loadingResidentSearch={loadingResidentSearch}
        residentSearchKeyword={residentSearchKeyword}
        setResidentSearchKeyword={setResidentSearchKeyword}
        searchResidentsFiltered={searchResidentsFiltered}
        showAllResidents={showAllResidents}
        setShowAllResidents={setShowAllResidents}
        selectedResidentInfo={selectedResidentInfo}
        onSelectResident={handleSelectResidentForChangeOwner}
        onClearSelectedResident={() => {
          setSelectedResidentInfo(null);
          setResidentSearchKeyword("");
        }}
      />

      {/* ================= MODAL THÊM THÀNH VIÊN CĂN HỘ ================= */}
      <AddMemberModal
        show={showAddMemberModal}
        onClose={() => setShowAddMemberModal(false)}
        selectedApartmentForMember={selectedApartmentForMember}
        addMemberForm={addMemberForm}
        setAddMemberForm={setAddMemberForm}
        submitting={submittingAddMember}
        onSubmit={handleSubmitAddMember}
        availableResidents={availableResidents}
        loadingResidentSearch={loadingResidentSearch}
        residentSearchKeyword={residentSearchKeyword}
        setResidentSearchKeyword={setResidentSearchKeyword}
        searchResidentsFiltered={searchResidentsFiltered}
        showAllResidents={showAllResidents}
        setShowAllResidents={setShowAllResidents}
        selectedResidentInfo={selectedResidentInfo}
        onSelectResident={handleSelectResidentForAddMember}
        onClearSelectedResident={() => {
          setSelectedResidentInfo(null);
          setResidentSearchKeyword("");
        }}
        apartmentMembers={apartmentMembers}
        loadingMembers={loadingMembers}
      />

      {/* ================= MODAL CHI TIẾT CĂN HỘ ================= */}
      <ApartmentDetailModal
        show={Boolean(detailApartment)}
        onClose={() => setDetailApartment(null)}
        apartment={detailApartment}
        onOpenAddOwner={(apt) => {
          setDetailApartment(null);
          handleOpenAddOwner(apt);
        }}
        onOpenAddMember={(apt) => {
          setDetailApartment(null);
          handleOpenAddMember(apt);
        }}
        onOpenEdit={(apt) => {
          setDetailApartment(null);
          handleOpenEdit(apt);
        }}
        onMemberDeleted={(aptId, remainingCount, newStatus) => {
          const isZero = remainingCount === 0;
          setApartments((prev) =>
            prev.map((apt) => {
              if (apt.id !== aptId) return apt;
              const hasOwner = Boolean(apt.ownerName || apt.ownerId);
              const targetStatus =
                newStatus ||
                (isZero
                  ? hasOwner
                    ? "OWNER_NOT_OCCUPIED"
                    : "AVAILABLE"
                  : apt.status);
              return {
                ...apt,
                memberCount:
                  remainingCount !== undefined
                    ? remainingCount
                    : Math.max(0, (Number(apt.memberCount) || 1) - 1),
                status: targetStatus,
              };
            })
          );
          setDetailApartment((prev) => {
            if (!prev || prev.id !== aptId) return prev;
            const hasOwner = Boolean(prev.ownerName || prev.ownerId);
            const targetStatus =
              newStatus ||
              (isZero
                ? hasOwner
                  ? "OWNER_NOT_OCCUPIED"
                  : "AVAILABLE"
                : prev.status);
            return {
              ...prev,
              memberCount:
                remainingCount !== undefined
                  ? remainingCount
                  : Math.max(0, (Number(prev.memberCount) || 1) - 1),
              status: targetStatus,
            };
          });
          setTimeout(() => {
            loadApartments();
          }, 300);
        }}
      />
    </div>
  );
}

export default ApartmentList;
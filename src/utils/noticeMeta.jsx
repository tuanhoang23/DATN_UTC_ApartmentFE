import React from "react";
import {
  CreditCard,
  Wrench,
  QrCode,
  Megaphone,
  Zap,
  Droplets,
} from "lucide-react";

export function getNoticeMeta(type) {
  const upper = String(type || "SYSTEM").toUpperCase();
  switch (upper) {
    case "INVOICE":
    case "PAYMENT":
      return {
        label: "Hóa đơn & Phí",
        Icon: CreditCard,
        pillClass: "info",
        iconBg: "bg-sky-50 text-sky-700 border-sky-200",
        targetTab: "Hóa đơn & Thanh toán",
        targetLabel: "Xem Hóa Đơn",
      };
    case "REPAIR":
      return {
        label: "Kỹ thuật & Bảo trì",
        Icon: Wrench,
        pillClass: "warning",
        iconBg: "bg-amber-50 text-amber-700 border-amber-200",
        targetTab: "Phản ánh & Sự cố",
        targetLabel: "Theo Dõi Yêu Cầu",
      };
    case "VISITOR":
      return {
        label: "Khách & Phương tiện",
        Icon: QrCode,
        pillClass: "purple",
        iconBg: "bg-purple-50 text-purple-700 border-purple-200",
        targetTab: "Khách đến thăm",
        targetLabel: "Xem Thẻ Khách",
      };
    case "ELECTRICITY":
      return {
        label: "Thông báo Điện",
        Icon: Zap,
        pillClass: "warning",
        iconBg: "bg-amber-50 text-amber-700 border-amber-200",
        targetTab: null,
        targetLabel: null,
      };
    case "WATER":
      return {
        label: "Thông báo Nước",
        Icon: Droplets,
        pillClass: "info",
        iconBg: "bg-sky-50 text-sky-700 border-sky-200",
        targetTab: null,
        targetLabel: null,
      };
    default:
      return {
        label: "Thông báo chung",
        Icon: Megaphone,
        pillClass: "",
        iconBg: "bg-indigo-50 text-indigo-800 border-indigo-200",
        targetTab: null,
        targetLabel: null,
      };
  }
}

export function formatNoticeTime(dtStr, compact = false) {
  if (!dtStr) return "---";
  try {
    const d = new Date(dtStr);
    if (compact) {
      return d.toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
      });
    }
    const time = d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    const date = d.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    return `${time} • ${date}`;
  } catch {
    return dtStr;
  }
}

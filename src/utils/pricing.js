// ── حساب المسافة بين نقطتين (Haversine) ──
const calcDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// ── حساب رسوم التوصيل ──────────────────
const calcDeliveryFee = (distanceKm) => {
  const BASE_FEE = 20;   // 20 جنيه أساسي
  const BASE_KM = 0;     // بدء الزيادة من أول كيلو
  const EXTRA_FEE = 5;   // 5 جنيه لكل كيلو

  if (distanceKm <= BASE_KM) return BASE_FEE;
  return Math.round((BASE_FEE + (distanceKm - BASE_KM) * EXTRA_FEE) * 100) / 100;
};

// ── حساب توزيع الأرباح ─────────────────
const calcEarnings = (orderTotal, deliveryFee) => {
  const DRIVER_CUT = 0.85;           // 85% من التوصيل للمندوب
  const FRAISE_DELIVERY_CUT = 0.15;  // 15% من التوصيل لـ Fraise
  const FRAISE_RESTAURANT_CUT = 0.10; // 10% من الطلب لـ Fraise

  const driverEarnings = Math.round(deliveryFee * DRIVER_CUT * 100) / 100;
  const fraiseDelivery = Math.round(deliveryFee * FRAISE_DELIVERY_CUT * 100) / 100;
  const restaurantCommission = Math.round(orderTotal * FRAISE_RESTAURANT_CUT * 100) / 100;
  const fraiseTotalCommission = Math.round((fraiseDelivery + restaurantCommission) * 100) / 100;

  return {
    driverEarnings,
    restaurantCommission,
    fraiseTotalCommission,
  };
};

module.exports = { calcDistance, calcDeliveryFee, calcEarnings };
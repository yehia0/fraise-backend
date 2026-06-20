const supabase = require('../config/database');
const { emitToRoom } = require('../services/socket.service');

// ── Get Order Tracking ────────────────────
const getOrderTracking = async (req, res) => {
  try {
    const { order_id } = req.params;

    const { data: order, error } = await supabase
      .from('orders')
      .select(`
        id, status, address, lat, lng, created_at,
        restaurants(name, address, lat, lng),
        drivers(lat, lng, users(name, phone))
      `)
      .eq('id', order_id)
      .single();

    if (error || !order) {
      return res.status(404).json({ message: 'الطلب مش موجود' });
    }

    res.json({ tracking: order });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Update Driver Location ────────────────
const updateDriverLocation = async (req, res) => {
  try {
    const { lat, lng, order_id } = req.body;
    const user_id = req.user.id;

    // حدّث موقع المندوب في الداتابيز
    await supabase
      .from('drivers')
      .update({ lat, lng })
      .eq('user_id', user_id);

    // ابعت الموقع real-time للعميل
    if (order_id) {
      emitToRoom(`order_${order_id}`, 'driver_location', { lat, lng });
    }

    res.json({ message: 'تم تحديث الموقع' });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get ETA ───────────────────────────────
const getETA = async (req, res) => {
  try {
    const { order_id } = req.params;

    const { data: order } = await supabase
      .from('orders')
      .select(`
        lat, lng, status,
        drivers(lat, lng),
        restaurants(lat, lng)
      `)
      .eq('id', order_id)
      .single();

    if (!order) {
      return res.status(404).json({ message: 'الطلب مش موجود' });
    }

    let eta = null;
    let distance = null;

    if (order.status === 'preparing' || order.status === 'accepted') {
      // المندوب رايح للمطعم
      eta = '10-15 دقيقة';
      distance = 'جاري التحضير';
    } else if (order.status === 'picked_up' && order.drivers?.lat) {
      // المندوب في الطريق للعميل
      const dLat = order.lat - order.drivers.lat;
      const dLng = order.lng - order.drivers.lng;
      const dist = Math.sqrt(dLat * dLat + dLng * dLng) * 111;
      const minutes = Math.round(dist * 3);
      eta = `${minutes}-${minutes + 5} دقيقة`;
      distance = `${dist.toFixed(1)} كم`;
    }

    res.json({ eta, distance, status: order.status });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

module.exports = { getOrderTracking, updateDriverLocation, getETA };
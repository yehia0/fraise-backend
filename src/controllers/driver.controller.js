const supabase = require('../config/database');
const { sendSMS } = require('../services/masking.service');

// ── Get Available Orders ──────────────────
const getAvailableOrders = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*, restaurants(name, address, lat, lng)')
      .eq('status', 'ready')
      .is('driver_id', null);

    if (error) throw error;

    res.json({ orders: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Accept Order ──────────────────────────
const acceptOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    // جيب الـ driver id من جدول drivers
    const { data: driver } = await supabase
      .from('drivers')
      .select('id')
      .eq('user_id', user_id)
      .single();

    if (!driver) {
      return res.status(404).json({ message: 'مندوب مش موجود' });
    }

    // تأكد إن الطلب لسه متاح
    const { data: order } = await supabase
      .from('orders')
      .select('id, status, driver_id')
      .eq('id', id)
      .single();

    if (!order) {
      return res.status(404).json({ message: 'الطلب مش موجود' });
    }

    if (order.driver_id) {
      return res.status(400).json({ message: 'الطلب اتاخد من مندوب تاني' });
    }

    const { data, error } = await supabase
      .from('orders')
      .update({ driver_id: driver.id, status: 'picked_up' })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // ابعت SMS للعميل
    const { data: customer } = await supabase
      .from('users')
      .select('phone, name')
      .eq('id', data.customer_id)
      .single();

    if (customer) {
      await sendSMS(
        customer.phone,
        `🍓 Fraise: أهلاً ${customer.name}! المندوب في طريقه إليك. رقم التتبع: ${data.id.slice(0, 8)}`
      );
    }

    res.json({ message: 'تم قبول الطلب', order: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Deliver Order ─────────────────────────
const deliverOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('orders')
      .update({ status: 'delivered' })
      .eq('id', id)
      .eq('driver_id', req.user.id)
      .select()
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'الطلب مش موجود أو مش بتاعك' });
    }

    res.json({ message: 'تم التسليم بنجاح', order: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Update Driver Location ────────────────
const updateLocation = async (req, res) => {
  try {
    const { lat, lng } = req.body;
    const user_id = req.user.id;

    const { data, error } = await supabase
      .from('drivers')
      .update({ lat, lng })
      .eq('user_id', user_id)
      .select()
      .single();

    if (error) throw error;

    res.json({ message: 'تم تحديث الموقع', driver: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Toggle Online Status ──────────────────
const toggleOnline = async (req, res) => {
  try {
    const { is_online } = req.body;
    const user_id = req.user.id;

    const { data, error } = await supabase
      .from('drivers')
      .update({ is_online })
      .eq('user_id', user_id)
      .select()
      .single();

    if (error) throw error;

    res.json({
      message: is_online ? 'أنت أونلاين دلوقتي' : 'أنت أوفلاين دلوقتي',
      driver: data,
    });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get My Deliveries ─────────────────────
const getMyDeliveries = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*, restaurants(name), users(name, phone)')
      .eq('driver_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ deliveries: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

module.exports = {
  getAvailableOrders,
  acceptOrder,
  deliverOrder,
  updateLocation,
  toggleOnline,
  getMyDeliveries,
};
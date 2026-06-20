const supabase = require('../config/database');
const { calcDistance, calcDeliveryFee, calcEarnings } = require('../utils/pricing');
const { emitToRoom } = require('../services/socket.service');

// ── Create Order ──────────────────────────
const createOrder = async (req, res) => {
  try {
    const { restaurant_id, items, address, lat, lng } = req.body;
    const customer_id = req.user.id;

    // جيب موقع المطعم
    const { data: restaurant } = await supabase
      .from('restaurants')
      .select('lat, lng')
      .eq('id', restaurant_id)
      .single();

    if (!restaurant) {
      return res.status(404).json({ message: 'المطعم مش موجود' });
    }

    // حساب المسافة
    const distanceKm = calcDistance(
      restaurant.lat, restaurant.lng,
      lat, lng
    );

    // حساب رسوم التوصيل
    const deliveryFee = calcDeliveryFee(distanceKm);

    // حساب إجمالي الأكل
    let foodTotal = 0;
    for (const item of items) {
      const { data: menuItem } = await supabase
        .from('menu_items')
        .select('price')
        .eq('id', item.menu_item_id)
        .single();

      if (!menuItem) {
        return res.status(400).json({ message: `صنف مش موجود: ${item.menu_item_id}` });
      }
      foodTotal += menuItem.price * item.quantity;
    }

    // حساب توزيع الأرباح
    const { driverEarnings, restaurantCommission, fraiseTotalCommission } =
      calcEarnings(foodTotal, deliveryFee);

    const total = Math.round((foodTotal + deliveryFee) * 100) / 100;

    // إنشاء الطلب
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert([{
        customer_id,
        restaurant_id,
        status: 'pending',
        total,
        delivery_fee: deliveryFee,
        driver_earnings: driverEarnings,
        restaurant_commission: restaurantCommission,
        fraise_commission: fraiseTotalCommission,
        distance_km: Math.round(distanceKm * 100) / 100,
        address,
        lat,
        lng,
      }])
      .select()
      .single();

    if (orderError) throw orderError;

    // إضافة الأصناف
    const orderItems = items.map(item => ({
      order_id: order.id,
      menu_item_id: item.menu_item_id,
      quantity: item.quantity,
      price: item.price,
    }));

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems);

    if (itemsError) throw itemsError;

    res.status(201).json({
      message: 'تم إنشاء الطلب بنجاح',
      order: {
        ...order,
        breakdown: {
          food_total: foodTotal,
          delivery_fee: deliveryFee,
          total,
          distance_km: Math.round(distanceKm * 100) / 100,
          driver_will_earn: driverEarnings,
        }
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get Customer Orders ───────────────────
const getMyOrders = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*, restaurants(name, cuisine), order_items(*, menu_items(name))')
      .eq('customer_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ orders: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get Order By ID ───────────────────────
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('orders')
      .select('*, restaurants(name, address), order_items(*, menu_items(name, price))')
      .eq('id', id)
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'الطلب مش موجود' });
    }

    res.json({ order: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Update Order Status ───────────────────
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      'pending',
      'accepted',
      'preparing',
      'ready',
      'picked_up',
      'delivered',
      'cancelled',
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'status غلط' });
    }

    const { data, error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'الطلب مش موجود' });
    }

    // ابعت الـ update للعميل real-time
    emitToRoom(`order_${id}`, 'order_status_updated', {
      order_id: id,
      status,
    });

    // لو الطلب جاهز — ابعت للمناديب
    if (status === 'ready') {
      emitToRoom('drivers', 'new_order_available', {
        order_id: id,
        restaurant_id: data.restaurant_id,
      });
    }

    res.json({ message: 'تم تحديث الحالة', order: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get Restaurant Orders ─────────────────
const getRestaurantOrders = async (req, res) => {
  try {
    const { restaurant_id } = req.params;

    const { data, error } = await supabase
      .from('orders')
      .select('*, users(name, phone), order_items(*, menu_items(name))')
      .eq('restaurant_id', restaurant_id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ orders: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  getRestaurantOrders,
};
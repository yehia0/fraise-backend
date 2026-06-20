const supabase = require('../config/database');

// ── Add Rating ────────────────────────────
const addRating = async (req, res) => {
  try {
    const { order_id, restaurant_rating, driver_rating, comment } = req.body;
    const customer_id = req.user.id;

    // تأكد إن الطلب بتاع العميل ده وتم توصيله
    const { data: order } = await supabase
      .from('orders')
      .select('id, restaurant_id, driver_id, status')
      .eq('id', order_id)
      .eq('customer_id', customer_id)
      .single();

    if (!order) {
      return res.status(404).json({ message: 'الطلب مش موجود' });
    }

    if (order.status !== 'delivered') {
      return res.status(400).json({ message: 'الطلب لسه ما اتوصلش' });
    }

    // تأكد مفيش تقييم قبل كده
    const { data: existing } = await supabase
      .from('ratings')
      .select('id')
      .eq('order_id', order_id)
      .single();

    if (existing) {
      return res.status(400).json({ message: 'قيّمت الطلب ده قبل كده' });
    }

    const { data, error } = await supabase
      .from('ratings')
      .insert([{
        order_id,
        customer_id,
        restaurant_id: order.restaurant_id,
        driver_id: order.driver_id,
        restaurant_rating,
        driver_rating,
        comment,
      }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({ message: 'شكراً على تقييمك!', rating: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get Restaurant Ratings ────────────────
const getRestaurantRatings = async (req, res) => {
  try {
    const { restaurant_id } = req.params;

    const { data, error } = await supabase
      .from('ratings')
      .select('*, users(name)')
      .eq('restaurant_id', restaurant_id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    // حساب المتوسط
    const avg = data.length
      ? data.reduce((sum, r) => sum + r.restaurant_rating, 0) / data.length
      : 0;

    res.json({
      ratings: data,
      average: Math.round(avg * 10) / 10,
      total: data.length,
    });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get Driver Ratings ────────────────────
const getDriverRatings = async (req, res) => {
  try {
    const { driver_id } = req.params;

    const { data, error } = await supabase
      .from('ratings')
      .select('*, users(name)')
      .eq('driver_id', driver_id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const avg = data.length
      ? data.reduce((sum, r) => sum + r.driver_rating, 0) / data.length
      : 0;

    res.json({
      ratings: data,
      average: Math.round(avg * 10) / 10,
      total: data.length,
    });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

module.exports = { addRating, getRestaurantRatings, getDriverRatings };
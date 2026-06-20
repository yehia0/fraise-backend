const supabase = require('../config/database');

// ── Get All Restaurants ───────────────────
const getRestaurants = async (req, res) => {
  try {
    const { cuisine, search } = req.query;

    let query = supabase
      .from('restaurants')
      .select('*, users(name, phone)')
      .eq('is_verified', true)
      .eq('is_open', true);

    if (cuisine) query = query.eq('cuisine', cuisine);
    if (search) query = query.ilike('name', `%${search}%`);

    const { data, error } = await query;
    if (error) throw error;

    res.json({ restaurants: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get Restaurant By ID ──────────────────
const getRestaurantById = async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('restaurants')
      .select('*, menu_items(*)')
      .eq('id', id)
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'المطعم مش موجود' });
    }

    res.json({ restaurant: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Create Restaurant ─────────────────────
const createRestaurant = async (req, res) => {
  try {
    const { name, cuisine, address, lat, lng } = req.body;
    const user_id = req.user.id;

    // تأكد إن المستخدم restaurant
    if (req.user.role !== 'restaurant') {
      return res.status(403).json({ message: 'مش مسموحلك' });
    }

    const { data, error } = await supabase
      .from('restaurants')
      .insert([{ user_id, name, cuisine, address, lat, lng }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      message: 'تم إنشاء المطعم بنجاح',
      restaurant: data,
    });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Update Restaurant ─────────────────────
const updateRestaurant = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const { data, error } = await supabase
      .from('restaurants')
      .update(updates)
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select()
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'المطعم مش موجود أو مش بتاعك' });
    }

    res.json({ message: 'تم التعديل بنجاح', restaurant: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Delete Restaurant ─────────────────────
const deleteRestaurant = async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('restaurants')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id);

    if (error) throw error;

    res.json({ message: 'تم الحذف بنجاح' });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

module.exports = {
  getRestaurants,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
};
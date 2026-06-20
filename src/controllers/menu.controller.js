const supabase = require('../config/database');

// ── Get Menu By Restaurant ────────────────
const getMenu = async (req, res) => {
  try {
    const { restaurant_id } = req.params;

    const { data, error } = await supabase
      .from('menu_items')
      .select('*')
      .eq('restaurant_id', restaurant_id)
      .eq('is_available', true);

    if (error) throw error;

    res.json({ menu: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Add Menu Item ─────────────────────────
const addMenuItem = async (req, res) => {
  try {
    const { restaurant_id } = req.params;
    const { name, description, price, image_url } = req.body;

    // تأكد إن المطعم بتاعه
    const { data: restaurant } = await supabase
      .from('restaurants')
      .select('id')
      .eq('id', restaurant_id)
      .eq('user_id', req.user.id)
      .single();

    if (!restaurant) {
      return res.status(403).json({ message: 'المطعم مش بتاعك' });
    }

    const { data, error } = await supabase
      .from('menu_items')
      .insert([{ restaurant_id, name, description, price, image_url }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({ message: 'تم إضافة الصنف بنجاح', item: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Update Menu Item ──────────────────────
const updateMenuItem = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const { data, error } = await supabase
      .from('menu_items')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'الصنف مش موجود' });
    }

    res.json({ message: 'تم التعديل بنجاح', item: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Delete Menu Item ──────────────────────
const deleteMenuItem = async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('menu_items')
      .delete()
      .eq('id', id);

    if (error) throw error;

    res.json({ message: 'تم الحذف بنجاح' });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

module.exports = { getMenu, addMenuItem, updateMenuItem, deleteMenuItem };
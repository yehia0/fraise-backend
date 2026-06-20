const supabase = require('../config/database');

// ── Get My Favorites ──────────────────────
const getFavorites = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('favorites')
      .select('*, restaurants(*)')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ favorites: data.map(f => f.restaurants) });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Toggle Favorite ───────────────────────
const toggleFavorite = async (req, res) => {
  try {
    const { restaurant_id } = req.params;
    const user_id = req.user.id;

    // شوف لو موجود
    const { data: existing } = await supabase
      .from('favorites')
      .select('id')
      .eq('user_id', user_id)
      .eq('restaurant_id', restaurant_id)
      .single();

    if (existing) {
      // شيله
      await supabase
        .from('favorites')
        .delete()
        .eq('id', existing.id);

      return res.json({ message: 'تم الحذف من المفضلة', is_favorite: false });
    } else {
      // ضيفه
      await supabase
        .from('favorites')
        .insert([{ user_id, restaurant_id }]);

      return res.json({ message: 'تم الإضافة للمفضلة', is_favorite: true });
    }
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Check Favorite ────────────────────────
const checkFavorite = async (req, res) => {
  try {
    const { restaurant_id } = req.params;

    const { data } = await supabase
      .from('favorites')
      .select('id')
      .eq('user_id', req.user.id)
      .eq('restaurant_id', restaurant_id)
      .single();

    res.json({ is_favorite: !!data });
  } catch (error) {
    res.json({ is_favorite: false });
  }
};

module.exports = { getFavorites, toggleFavorite, checkFavorite };
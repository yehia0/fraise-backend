const supabase = require('../config/database');

// ── Get My Addresses ──────────────────────
const getAddresses = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', req.user.id)
      .order('is_default', { ascending: false });

    if (error) throw error;

    res.json({ addresses: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Add Address ───────────────────────────
const addAddress = async (req, res) => {
  try {
    const { label, address, lat, lng, is_default } = req.body;
    const user_id = req.user.id;

    // لو is_default true — شيل الـ default من الباقيين
    if (is_default) {
      await supabase
        .from('addresses')
        .update({ is_default: false })
        .eq('user_id', user_id);
    }

    const { data, error } = await supabase
      .from('addresses')
      .insert([{ user_id, label, address, lat, lng, is_default: is_default || false }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({ message: 'تم إضافة العنوان', address: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Update Address ────────────────────────
const updateAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const { label, address, lat, lng, is_default } = req.body;
    const user_id = req.user.id;

    if (is_default) {
      await supabase
        .from('addresses')
        .update({ is_default: false })
        .eq('user_id', user_id);
    }

    const { data, error } = await supabase
      .from('addresses')
      .update({ label, address, lat, lng, is_default })
      .eq('id', id)
      .eq('user_id', user_id)
      .select()
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'العنوان مش موجود' });
    }

    res.json({ message: 'تم التعديل', address: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Delete Address ────────────────────────
const deleteAddress = async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('addresses')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id);

    if (error) throw error;

    res.json({ message: 'تم الحذف' });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Set Default Address ───────────────────
const setDefault = async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    // شيل الـ default من الكل
    await supabase
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', user_id);

    // حط الـ default على الـ id ده
    const { data, error } = await supabase
      .from('addresses')
      .update({ is_default: true })
      .eq('id', id)
      .eq('user_id', user_id)
      .select()
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'العنوان مش موجود' });
    }

    res.json({ message: 'تم تعيين العنوان الافتراضي', address: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

module.exports = { getAddresses, addAddress, updateAddress, deleteAddress, setDefault };
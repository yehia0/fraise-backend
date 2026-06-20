const supabase = require('../config/database');

// ── Validate Coupon ───────────────────────
const validateCoupon = async (req, res) => {
  try {
    const { code, order_total } = req.body;
    const user_id = req.user.id;

    // جيب الكوبون
    const { data: coupon, error } = await supabase
      .from('coupons')
      .select('*')
      .eq('code', code.toUpperCase())
      .eq('is_active', true)
      .single();

    if (error || !coupon) {
      return res.status(404).json({ message: 'الكوبون ده مش موجود أو منتهي' });
    }

    // تأكد مش منتهي التاريخ
    if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
      return res.status(400).json({ message: 'الكوبون منتهي الصلاحية' });
    }

    // تأكد مش وصل الحد الأقصى
    if (coupon.used_count >= coupon.max_uses) {
      return res.status(400).json({ message: 'الكوبون اتاستخدم الحد الأقصى' });
    }

    // تأكد العميل مستخدمهوش قبل كده
    const { data: used } = await supabase
      .from('coupon_uses')
      .select('id')
      .eq('coupon_id', coupon.id)
      .eq('user_id', user_id)
      .single();

    if (used) {
      return res.status(400).json({ message: 'استخدمت الكوبون ده قبل كده' });
    }

    // تأكد الطلب فوق الحد الأدنى
    if (order_total < coupon.min_order) {
      return res.status(400).json({
        message: `الطلب لازم يكون فوق ${coupon.min_order} ج عشان تستخدم الكوبون`,
      });
    }

    // حساب الخصم
    let discount = 0;
    if (coupon.discount_type === 'percent') {
      discount = (order_total * coupon.discount_value) / 100;
    } else {
      discount = coupon.discount_value;
    }

    discount = Math.min(discount, order_total);
    discount = Math.round(discount * 100) / 100;

    res.json({
      message: '✅ الكوبون صح!',
      coupon: {
        id: coupon.id,
        code: coupon.code,
        discount_type: coupon.discount_type,
        discount_value: coupon.discount_value,
      },
      discount,
      final_total: Math.round((order_total - discount) * 100) / 100,
    });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Apply Coupon (بعد تأكيد الطلب) ───────
const applyCoupon = async (req, res) => {
  try {
    const { coupon_id, order_id } = req.body;
    const user_id = req.user.id;

    // سجل الاستخدام
    const { error: useError } = await supabase
      .from('coupon_uses')
      .insert([{ coupon_id, user_id, order_id }]);

    if (useError) throw useError;

    // زود الـ used_count
    await supabase.rpc('increment_coupon_uses', { coupon_id });

    res.json({ message: 'تم تطبيق الكوبون' });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get All Coupons (Admin) ───────────────
const getAllCoupons = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ coupons: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Create Coupon (Admin) ─────────────────
const createCoupon = async (req, res) => {
  try {
    const { code, discount_type, discount_value, min_order, max_uses, expires_at } = req.body;

    const { data, error } = await supabase
      .from('coupons')
      .insert([{
        code: code.toUpperCase(),
        discount_type,
        discount_value,
        min_order: min_order || 0,
        max_uses: max_uses || 100,
        expires_at,
      }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({ message: 'تم إنشاء الكوبون', coupon: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Toggle Coupon (Admin) ─────────────────
const toggleCoupon = async (req, res) => {
  try {
    const { id } = req.params;

    const { data: coupon } = await supabase
      .from('coupons')
      .select('is_active')
      .eq('id', id)
      .single();

    const { data, error } = await supabase
      .from('coupons')
      .update({ is_active: !coupon.is_active })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    res.json({ message: `تم ${data.is_active ? 'تفعيل' : 'إيقاف'} الكوبون`, coupon: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

module.exports = { validateCoupon, applyCoupon, getAllCoupons, createCoupon, toggleCoupon };
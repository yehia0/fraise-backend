const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const supabase = require('../config/database');

// ── Register ─────────────────────────────
const register = async (req, res) => {
  try {
    const { name, phone, email, password, role } = req.body;

    // تأكد إن الـ role صح
    const allowedRoles = ['customer', 'restaurant', 'driver'];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ message: 'role غلط' });
    }

    // تأكد مفيش حساب بنفس الرقم
    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('phone', phone)
      .single();

    if (existing) {
      return res.status(400).json({ message: 'الرقم ده موجود بالفعل' });
    }

    // هاش الـ password
    const hashedPassword = await bcrypt.hash(password, 10);

    // إنشاء المستخدم
    const { data: user, error } = await supabase
      .from('users')
      .insert([{ name, phone, email, password: hashedPassword, role }])
      .select()
      .single();

    if (error) throw error;

    // عمل الـ token
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.status(201).json({
      message: 'تم إنشاء الحساب بنجاح',
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Login ────────────────────────────────
const login = async (req, res) => {
  try {
    const { phone, password } = req.body;

    // جيب المستخدم
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('phone', phone)
      .single();

    if (error || !user) {
      return res.status(400).json({ message: 'الرقم أو الباسورد غلط' });
    }

    // تحقق من الـ password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'الرقم أو الباسورد غلط' });
    }

    // عمل الـ token
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      message: 'تم تسجيل الدخول بنجاح',
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get Me ───────────────────────────────
const getMe = async (req, res) => {
  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('id, name, phone, email, role, created_at')
      .eq('id', req.user.id)
      .single();

    if (error || !user) {
      return res.status(404).json({ message: 'مستخدم مش موجود' });
    }

    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};
// ── Send OTP ──────────────────────────────
const sendOTP = async (req, res) => {
  try {
    const { phone } = req.body;

    // تأكد إن الرقم موجود
    const { data: user } = await supabase
      .from('users')
      .select('id')
      .eq('phone', phone)
      .single();

    if (!user) {
      return res.status(404).json({ message: 'الرقم ده مش مسجل' });
    }

    // عمل OTP عشوائي 6 أرقام
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expires_at = new Date(Date.now() + 10 * 60 * 1000); // 10 دقايق

    // احفظه في الداتابيز
    await supabase
      .from('otp_codes')
      .insert([{ phone, code, expires_at }]);

    // ابعته بـ SMS
    const { sendSMS } = require('../services/masking.service');
    await sendSMS(phone, `🍓 Fraise: كود التحقق بتاعك هو ${code} - صالح لمدة 10 دقايق`);

    res.json({ message: 'تم إرسال الكود على تليفونك' });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Verify OTP ────────────────────────────
const verifyOTP = async (req, res) => {
  try {
    const { phone, code } = req.body;

    const { data: otp } = await supabase
      .from('otp_codes')
      .select('*')
      .eq('phone', phone)
      .eq('code', code)
      .eq('is_used', false)
      .gte('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (!otp) {
      return res.status(400).json({ message: 'الكود غلط أو منتهي' });
    }

    // علّم الكود كمستخدم
    await supabase
      .from('otp_codes')
      .update({ is_used: true })
      .eq('id', otp.id);

    res.json({ message: 'تم التحقق بنجاح', verified: true });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Reset Password ────────────────────────
const resetPassword = async (req, res) => {
  try {
    const { phone, code, new_password } = req.body;

    // تأكد من الـ OTP
    const { data: otp } = await supabase
      .from('otp_codes')
      .select('*')
      .eq('phone', phone)
      .eq('code', code)
      .eq('is_used', false)
      .gte('expires_at', new Date().toISOString())
      .single();

    if (!otp) {
      return res.status(400).json({ message: 'الكود غلط أو منتهي' });
    }

    if (new_password.length < 8) {
      return res.status(400).json({ message: 'كلمة السر لازم تكون 8 أحرف على الأقل' });
    }

    // هاش الـ password الجديد
    const hashedPassword = await bcrypt.hash(new_password, 10);

    // حدّث الـ password
    await supabase
      .from('users')
      .update({ password: hashedPassword })
      .eq('phone', phone);

    // علّم الـ OTP كمستخدم
    await supabase
      .from('otp_codes')
      .update({ is_used: true })
      .eq('id', otp.id);

    res.json({ message: 'تم تغيير كلمة السر بنجاح' });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

module.exports = { register, login, getMe, sendOTP, verifyOTP, resetPassword };
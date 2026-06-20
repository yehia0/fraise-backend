const supabase = require('../config/database');

// ── Submit Verification ───────────────────
const submitVerification = async (req, res) => {
  try {
    const user_id = req.user.id;

    // جيب الـ driver id
    const { data: driver } = await supabase
      .from('drivers')
      .select('id')
      .eq('user_id', user_id)
      .single();

    if (!driver) {
      return res.status(404).json({ message: 'مندوب مش موجود' });
    }

    // رفع الملفات على Supabase Storage
    const uploadFile = async (file, folder) => {
      const fileName = `${folder}/${driver.id}_${Date.now()}.jpg`;
      const { error } = await supabase.storage
        .from('verifications')
        .upload(fileName, file.buffer, {
          contentType: file.mimetype,
          upsert: true,
        });
      if (error) throw error;

      const { data } = supabase.storage
        .from('verifications')
        .getPublicUrl(fileName);
      return data.publicUrl;
    };

    const license_url = req.files?.license
      ? await uploadFile(req.files.license[0], 'license')
      : null;

    const national_id_url = req.files?.national_id
      ? await uploadFile(req.files.national_id[0], 'national_id')
      : null;

    const criminal_record_url = req.files?.criminal_record
      ? await uploadFile(req.files.criminal_record[0], 'criminal_record')
      : null;

    // حفظ في الداتابيز
    const { data, error } = await supabase
      .from('verifications')
      .upsert([{
        driver_id: driver.id,
        license_url,
        national_id_url,
        criminal_record_url,
        ai_status: 'pending',
      }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      message: 'تم رفع المستندات بنجاح وهيتراجعوا قريباً',
      verification: data,
    });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get My Verification Status ────────────
const getMyVerification = async (req, res) => {
  try {
    const { data: driver } = await supabase
      .from('drivers')
      .select('id')
      .eq('user_id', req.user.id)
      .single();

    if (!driver) {
      return res.status(404).json({ message: 'مندوب مش موجود' });
    }

    const { data, error } = await supabase
      .from('verifications')
      .select('*')
      .eq('driver_id', driver.id)
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'مفيش مستندات مرفوعة لحد دلوقتي' });
    }

    res.json({ verification: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get All Pending (Admin) ───────────────
const getPendingVerifications = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('verifications')
      .select('*, drivers(*, users(name, phone))')
      .eq('ai_status', 'pending')
      .order('created_at', { ascending: true });

    if (error) throw error;

    res.json({ verifications: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Manual Approve/Reject (Admin) ─────────
const updateVerificationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // approved / rejected

    const allowedStatuses = ['approved', 'rejected', 'manual_review'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'status غلط' });
    }

    const { data: verification, error } = await supabase
      .from('verifications')
      .update({ ai_status: status })
      .eq('id', id)
      .select()
      .single();

    if (error || !verification) {
      return res.status(404).json({ message: 'مش موجود' });
    }

    // لو approved — حدّث المندوب
    if (status === 'approved') {
      await supabase
        .from('drivers')
        .update({ is_verified: true })
        .eq('id', verification.driver_id);
    }

    res.json({ message: `تم ${status === 'approved' ? 'القبول' : 'الرفض'}`, verification });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

module.exports = {
  submitVerification,
  getMyVerification,
  getPendingVerifications,
  updateVerificationStatus,
};
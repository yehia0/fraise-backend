const supabase = require('../config/database');

// ── Create Complaint ──────────────────────
const createComplaint = async (req, res) => {
  try {
    const { order_id, text } = req.body;
    const customer_id = req.user.id;

    // تأكد إن الطلب بتاع العميل ده
    const { data: order } = await supabase
      .from('orders')
      .select('id, status')
      .eq('id', order_id)
      .eq('customer_id', customer_id)
      .single();

    if (!order) {
      return res.status(404).json({ message: 'الطلب مش موجود أو مش بتاعك' });
    }

    const { data, error } = await supabase
      .from('complaints')
      .insert([{ order_id, customer_id, text, resolution: 'pending' }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      message: 'تم إرسال شكواك وهنرد عليك قريباً',
      complaint: data,
    });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get My Complaints ─────────────────────
const getMyComplaints = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('complaints')
      .select('*, orders(total, status)')
      .eq('customer_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ complaints: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Resolve Complaint (Admin/Manual) ──────
const resolveComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const { resolution, compensation } = req.body;

    const { data, error } = await supabase
      .from('complaints')
      .update({ resolution, compensation })
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'الشكوى مش موجودة' });
    }

    res.json({ message: 'تم حل الشكوى', complaint: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get All Complaints (Admin) ────────────
const getAllComplaints = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('complaints')
      .select('*, orders(total, status), users(name, phone)')
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ complaints: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

module.exports = {
  createComplaint,
  getMyComplaints,
  resolveComplaint,
  getAllComplaints,
};
const supabase = require('../config/database');
const { emitToRoom } = require('../services/socket.service');

// ── Create or Get Chat ────────────────────
const getOrCreateChat = async (req, res) => {
  try {
    const { order_id, type } = req.body;
    const customer_id = req.user.id;

    // تأكد إن الطلب بتاع العميل
    const { data: order } = await supabase
      .from('orders')
      .select('id, restaurant_id, driver_id, customer_id')
      .eq('id', order_id)
      .single();

    if (!order) {
      return res.status(404).json({ message: 'الطلب مش موجود' });
    }

    if (order.customer_id !== customer_id) {
      return res.status(403).json({ message: 'مش بتاعك' });
    }

    // شوف لو في chat موجود
    const { data: existing } = await supabase
      .from('chats')
      .select('*')
      .eq('order_id', order_id)
      .eq('type', type)
      .single();

    if (existing) {
      return res.json({ chat: existing });
    }

    // عمل chat جديد
    const { data: chat, error } = await supabase
      .from('chats')
      .insert([{
        order_id,
        customer_id,
        restaurant_id: order.restaurant_id,
        driver_id: order.driver_id,
        type,
      }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({ chat });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get Chat Messages ─────────────────────
const getMessages = async (req, res) => {
  try {
    const { chat_id } = req.params;

    const { data, error } = await supabase
      .from('messages')
      .select('*, users(name, role)')
      .eq('chat_id', chat_id)
      .order('created_at', { ascending: true });

    if (error) throw error;

    // علّم الرسائل كمقروءة
    await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('chat_id', chat_id)
      .neq('sender_id', req.user.id);

    res.json({ messages: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Send Message ──────────────────────────
const sendMessage = async (req, res) => {
  try {
    const { chat_id, content } = req.body;
    const sender_id = req.user.id;
    const sender_role = req.user.role;

    const { data: message, error } = await supabase
      .from('messages')
      .insert([{ chat_id, sender_id, sender_role, content }])
      .select('*, users(name, role)')
      .single();

    if (error) throw error;

    // ابعت الرسالة real-time
    emitToRoom(`chat_${chat_id}`, 'new_message', message);

    res.status(201).json({ message });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get My Chats ──────────────────────────
const getMyChats = async (req, res) => {
  try {
    const user_id = req.user.id;
    const role = req.user.role;

    let query = supabase
      .from('chats')
      .select('*, orders(total, status), messages(content, created_at, is_read)')
      .eq('is_closed', false)
      .order('created_at', { ascending: false });

    if (role === 'customer') query = query.eq('customer_id', user_id);
    else if (role === 'restaurant') query = query.eq('restaurant_id', user_id);
    else if (role === 'driver') query = query.eq('driver_id', user_id);

    const { data, error } = await query;
    if (error) throw error;

    res.json({ chats: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Close Chat (Admin) ────────────────────
const closeChat = async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('chats')
      .update({ is_closed: true })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    emitToRoom(`chat_${id}`, 'chat_closed', { message: 'تم إغلاق المحادثة' });

    res.json({ message: 'تم إغلاق المحادثة', chat: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

module.exports = { getOrCreateChat, getMessages, sendMessage, getMyChats, closeChat };
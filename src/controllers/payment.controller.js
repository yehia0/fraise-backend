const supabase = require('../config/database');
const axios = require('axios');
const crypto = require('crypto');

// ── Cash on Delivery ──────────────────────
const cashOnDelivery = async (req, res) => {
  try {
    const { order_id } = req.body;
    const customer_id = req.user.id;

    // تأكد إن الطلب بتاع العميل
    const { data: order } = await supabase
      .from('orders')
      .select('id, status, payment_status, customer_id')
      .eq('id', order_id)
      .eq('customer_id', customer_id)
      .single();

    if (!order) {
      return res.status(404).json({ message: 'الطلب مش موجود' });
    }

    if (order.payment_status === 'paid') {
      return res.status(400).json({ message: 'الطلب اتدفع قبل كده' });
    }

    const { data, error } = await supabase
      .from('orders')
      .update({
        payment_method: 'cash',
        payment_status: 'pending',
      })
      .eq('id', order_id)
      .select()
      .single();

    if (error) throw error;

    res.json({
      message: 'تم تأكيد الدفع عند الاستلام',
      order: data,
    });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Confirm Cash Payment (Driver) ─────────
const confirmCashPayment = async (req, res) => {
  try {
    const { order_id } = req.body;

    const { data, error } = await supabase
      .from('orders')
      .update({ payment_status: 'paid' })
      .eq('id', order_id)
      .select()
      .single();

    if (error) throw error;

    res.json({ message: 'تم تأكيد استلام الكاش', order: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Paymob Init ──────────────────────────
const initPaymob = async (req, res) => {
  try {
    const { order_id, amount, card_number, card_expiry, card_cvv, card_holder } = req.body;
    const customer_id = req.user.id;

    // تأكد من وجود الطلب والعميل
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, customer_id, total, status')
      .eq('id', order_id)
      .eq('customer_id', customer_id)
      .single();

    if (orderError || !order) {
      return res.status(404).json({ message: 'الطلب مش موجود' });
    }

    // تحقق من بيانات الكارت
    if (!card_number || !card_expiry || !card_cvv || !card_holder) {
      return res.status(400).json({ message: 'بيانات الكارت ناقصة' });
    }

    const paymobApiKey = process.env.PAYMOB_API_KEY;
    const paymobIntegrationId = process.env.PAYMOB_INTEGRATION_ID;

    // 1️⃣ طلب Authentication Token من Paymob
    let authToken;
    try {
      const authResponse = await axios.post(
        'https://accept.paymob.com/api/auth/tokens',
        { api_key: paymobApiKey },
        { headers: { 'Content-Type': 'application/json' } }
      );
      authToken = authResponse.data.token;
    } catch (error) {
      console.error('Paymob Auth Error:', error.response?.data || error.message);
      return res.status(500).json({ message: 'خطأ في الاتصال بالبوابة' });
    }

    // 2️⃣ إنشاء Order في Paymob
    let paymobOrderId;
    try {
      const orderResponse = await axios.post(
        'https://accept.paymob.com/api/ecommerce/orders',
        {
          auth_token: authToken,
          delivery_needed: false,
          amount_cents: Math.round(order.total * 100),
          currency: 'EGP',
          items: [
            {
              name: `Order #${order_id}`,
              amount_cents: Math.round(order.total * 100),
              description: `فريز - الطلب رقم ${order_id}`,
              quantity: 1,
            },
          ],
        },
        { headers: { 'Content-Type': 'application/json' } }
      );
      paymobOrderId = orderResponse.data.id;
    } catch (error) {
      console.error('Paymob Order Error:', error.response?.data || error.message);
      return res.status(500).json({ message: 'خطأ في إنشاء الطلب' });
    }

    // 3️⃣ معالجة الدفع بالكارت
    try {
      const paymentResponse = await axios.post(
        'https://accept.paymob.com/api/acceptance/payments/pay',
        {
          auth_token: authToken,
          amount_cents: Math.round(order.total * 100),
          expiration: 3600,
          order_id: paymobOrderId,
          billing_data: {
            apartment: 'NA',
            email: req.user.email,
            floor: 'NA',
            first_name: card_holder?.split(' ')[0] || 'Customer',
            last_name: card_holder?.split(' ')[1] || '',
            phone_number: req.user.phone || '01000000000',
            postal_code: 'NA',
            city: 'NA',
            country: 'EG',
            state: 'NA',
            street: 'NA',
          },
          currency: 'EGP',
          integration_id: paymobIntegrationId,
          source: {
            identifier: card_number,
            sourcetype: 'card',
            subtype: 'card',
          },
          payment_key_source: 'IntegrationCard',
        },
        { headers: { 'Content-Type': 'application/json' } }
      );

      // حفظ معلومات الدفع في قاعدة البيانات
      const { error: updateError } = await supabase
        .from('orders')
        .update({
          payment_method: 'card',
          payment_status: 'processing',
          paymob_order_id: paymobOrderId,
          paymob_transaction_id: paymentResponse.data.id,
        })
        .eq('id', order_id);

      if (updateError) throw updateError;

      res.json({
        message: 'تم بدء عملية الدفع',
        success: true,
        transaction_id: paymentResponse.data.id,
        order_id: paymobOrderId,
        amount: order.total,
      });
    } catch (error) {
      console.error('Payment Processing Error:', error.response?.data || error.message);
      
      // محاولة حفظ الخطأ
      await supabase
        .from('orders')
        .update({
          payment_status: 'failed',
          payment_error: error.response?.data?.message || error.message,
        })
        .eq('id', order_id);

      return res.status(500).json({
        message: 'فشل الدفع، تحقق من بيانات الكارت',
        error: error.response?.data?.message || error.message,
      });
    }
  } catch (error) {
    console.error('Init Paymob Error:', error.message);
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Paymob Callback ───────────────────────
const paymobCallback = async (req, res) => {
  try {
    const { type, obj } = req.body;

    if (type !== 'TRANSACTION') {
      return res.status(200).json({ message: 'تم' });
    }

    const transaction = obj;
    const paymobOrderId = transaction.order?.id;
    const success = transaction.success === true;

    // البحث عن الطلب من Paymob Order ID
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, customer_id, payment_status')
      .eq('paymob_order_id', paymobOrderId)
      .single();

    if (orderError || !order) {
      console.error('Order not found for paymob_order_id:', paymobOrderId);
      return res.status(200).json({ message: 'تم' });
    }

    // تحديث حالة الدفع
    if (success) {
      const { error: updateError } = await supabase
        .from('orders')
        .update({
          payment_status: 'paid',
          paymob_transaction_response: JSON.stringify(transaction),
        })
        .eq('id', order.id);

      if (updateError) {
        console.error('Update error:', updateError);
      } else {
        console.log(`✅ Payment confirmed for order ${order.id}`);
      }
    } else {
      const { error: updateError } = await supabase
        .from('orders')
        .update({
          payment_status: 'failed',
          paymob_transaction_response: JSON.stringify(transaction),
        })
        .eq('id', order.id);

      if (updateError) {
        console.error('Update error:', updateError);
      } else {
        console.log(`❌ Payment failed for order ${order.id}`);
      }
    }

    // إرجاع 200 لإخبار Paymob بأننا استقبلنا الـ webhook
    res.status(200).json({ message: 'تم' });
  } catch (error) {
    console.error('Callback Error:', error.message);
    res.status(200).json({ message: 'تم' });
  }
};

// ── Get Payment Status ────────────────────
const getPaymentStatus = async (req, res) => {
  try {
    const { order_id } = req.params;

    const { data, error } = await supabase
      .from('orders')
      .select('id, payment_method, payment_status, total')
      .eq('id', order_id)
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'الطلب مش موجود' });
    }

    res.json({ payment: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};
// ── Save Card (بعد أول عملية دفع ناجحة) ──
const saveCard = async (req, res) => {
  try {
    const { card_token, last_four, card_brand } = req.body;
    const user_id = req.user.id;

    const { data, error } = await supabase
      .from('saved_cards')
      .insert([{ user_id, card_token, last_four, card_brand }])
      .select()
      .single();

    if (error) throw error;
    res.json({ message: 'تم حفظ الكارت', card: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Get Saved Cards ───────────────────────
const getSavedCards = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('saved_cards')
      .select('id, last_four, card_brand, is_default, created_at')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json({ cards: data });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Delete Saved Card ──────────────────────
const deleteSavedCard = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('saved_cards')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id);

    if (error) throw error;
    res.json({ message: 'تم حذف الكارت' });
  } catch (error) {
    res.status(500).json({ message: 'حصل خطأ', error: error.message });
  }
};

// ── Pay With Saved Card Token ─────────────
const payWithSavedCard = async (req, res) => {
  try {
    const { order_id, card_id } = req.body;
    const customer_id = req.user.id;

    const { data: card } = await supabase
      .from('saved_cards')
      .select('card_token')
      .eq('id', card_id)
      .eq('user_id', customer_id)
      .single();

    if (!card) return res.status(404).json({ message: 'الكارت مش موجود' });

    const { data: order } = await supabase
      .from('orders')
      .select('id, total')
      .eq('id', order_id)
      .eq('customer_id', customer_id)
      .single();

    if (!order) return res.status(404).json({ message: 'الطلب مش موجود' });

    const paymobApiKey = process.env.PAYMOB_API_KEY;
    const paymobIntegrationId = process.env.PAYMOB_INTEGRATION_ID;

    const authResponse = await axios.post(
      'https://accept.paymob.com/api/auth/tokens',
      { api_key: paymobApiKey }
    );
    const authToken = authResponse.data.token;

    const orderResponse = await axios.post(
      'https://accept.paymob.com/api/ecommerce/orders',
      {
        auth_token: authToken,
        delivery_needed: false,
        amount_cents: Math.round(order.total * 100),
        currency: 'EGP',
        items: [],
      }
    );

    const paymentResponse = await axios.post(
      'https://accept.paymob.com/api/acceptance/payments/pay',
      {
        auth_token: authToken,
        amount_cents: Math.round(order.total * 100),
        expiration: 3600,
        order_id: orderResponse.data.id,
        billing_data: {
          apartment: 'NA', email: req.user.email, floor: 'NA',
          first_name: req.user.name?.split(' ')[0] || 'Customer',
          last_name: req.user.name?.split(' ')[1] || '',
          phone_number: req.user.phone || '01000000000',
          postal_code: 'NA', city: 'NA', country: 'EG', state: 'NA', street: 'NA',
        },
        currency: 'EGP',
        integration_id: paymobIntegrationId,
        source: { identifier: card.card_token, sourcetype: 'token', subtype: 'card' },
        payment_key_source: 'IntegrationCard',
      }
    );

    await supabase
      .from('orders')
      .update({
        payment_method: 'card',
        payment_status: 'processing',
        paymob_order_id: orderResponse.data.id,
        paymob_transaction_id: paymentResponse.data.id,
      })
      .eq('id', order_id);

    res.json({
      message: 'تم بدء عملية الدفع',
      success: true,
      transaction_id: paymentResponse.data.id,
    });
  } catch (error) {
    console.error('Pay with saved card error:', error.response?.data || error.message);
    res.status(500).json({ message: 'فشل الدفع', error: error.message });
  }
};

module.exports = {
  cashOnDelivery,
  confirmCashPayment,
  initPaymob,
  paymobCallback,
  getPaymentStatus,
  saveCard,
  getSavedCards,
  deleteSavedCard,
  payWithSavedCard,
};
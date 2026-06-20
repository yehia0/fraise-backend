# 🧪 دليل اختبار بوابة الدفع Paymob

## الخطوة 1️⃣: اختبار الاتصال بـ Paymob API

```bash
cd fraise-backend
node test-payment.js
```

**المتوقع:**
- ✅ توصل بنجاح بـ Paymob
- ✅ إنشاء طلب اختبار
- ✅ معالجة بيانات كارت اختبار

---

## الخطوة 2️⃣: اختبر من التطبيق (Frontend)

### بيانات كارت الاختبار:
```
رقم الكارت: 4545454545454545
الصلاحية: 12/25
CVV: 123
اسم الحامل: أي اسم
```

### الخطوات:
1. افتح التطبيق وانتقل إلى **طرق الدفع**
2. اضغط **إضافة طريقة دفع جديدة**
3. ادخل بيانات الكارت أعلاه
4. اضغط **تأكيد**
5. استكمل عملية الشراء

---

## الخطوة 3️⃣: تحقق من حالة الطلب

### استخدم cURL لفحص حالة الطلب:

```bash
curl -X GET http://localhost:3000/api/payments/{order_id}/status \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**الاستجابة الناجحة:**
```json
{
  "payment": {
    "id": "order-123",
    "payment_method": "card",
    "payment_status": "paid",
    "total": 150
  }
}
```

---

## الخطوة 4️⃣: اختبار التكامل الكامل

### 1. إنشاء طلب جديد أولاً:
```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [...],
    "restaurant_id": "rest-123",
    "delivery_address": "..."
  }'
```

### 2. بعدها معالجة الدفع:
```bash
curl -X POST http://localhost:3000/api/payments/paymob/init \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "order_id": "order-123",
    "amount": 150,
    "card_number": "4545454545454545",
    "card_expiry": "12/25",
    "card_cvv": "123",
    "card_holder": "Test User"
  }'
```

---

## 🔍 أماكن التحقق من الأخطاء

### 1. في الـ Backend Console:
```
npm run dev
# ابحث عن:
# ✅ Payment confirmed for order...
# ❌ Payment failed for order...
```

### 2. في قاعدة البيانات (Supabase):
- ادخل إلى جدول `orders`
- ابحث عن الطلب الأخير
- تحقق من:
  - `payment_status` = 'paid' أم 'failed'
  - `paymob_order_id` = موجود
  - `paymob_transaction_id` = موجود

### 3. في Paymob Dashboard:
- ادخل إلى https://accept.paymob.com
- ابحث عن المعاملات
- تحقق من حالة كل معاملة

---

## ⚠️ مشاكل شائعة وحلولها

### المشكلة: "خطأ في الاتصال بالبوابة"
**الحل:**
- تأكد من `PAYMOB_API_KEY` صحيح في `.env`
- تأكد من الاتصال بالإنترنت
- تحقق من أن Paymob server يعمل

### المشكلة: "بيانات الكارت ناقصة"
**الحل:**
- تأكد من إرسال جميع الحقول:
  - `card_number`
  - `card_expiry` (MM/YY)
  - `card_cvv`
  - `card_holder`

### المشكلة: "الطلب مش موجود"
**الحل:**
- تأكد من أن `order_id` صحيح
- تأكد من أن العميل مالك الطلب
- تأكد من أن الطلب موجود في قاعدة البيانات

---

## 📊 رسالة النجاح المتوقعة

عند نجاح الدفع ستحصل على:

```json
{
  "message": "تم بدء عملية الدفع",
  "success": true,
  "transaction_id": "transaction-123",
  "order_id": 456,
  "amount": 150
}
```

---

## 🔐 نصائح الأمان

✅ **في الإنتاج:**
- لا تحفظ بيانات الكارت في قاعدة البيانات
- استخدم HTTPS فقط
- استخدم Paymob Token بدلاً من إرسال الكارت مباشرة
- فعّل SSL/TLS

✅ **في الاختبار:**
- استخدم بيانات كارت اختبار Paymob فقط
- لا تستخدم بيانات كارتك الحقيقي
- احذف بيانات الاختبار بعد الانتهاء

---

## 📞 التواصل مع Paymob

إذا استمرت المشاكل:
- الموقع: https://accept.paymob.com
- البريد: support@paymob.com
- الدعم: متوفر في الموقع

---

**تاريخ الإنشاء:** 2025-06-17  
**آخر تحديث:** 2025-06-17

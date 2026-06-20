const AfricasTalking = require('africastalking');

const client = AfricasTalking({
  apiKey: process.env.AT_API_KEY,
  username: process.env.AT_USERNAME,
});

const voice = client.VOICE;

// ── إنشاء رقم وهمي مؤقت ──────────────────
const maskCall = async (callerPhone, receiverPhone) => {
  try {
    const response = await voice.call({
      callFrom: process.env.AT_PHONE_NUMBER || 'sandbox',
      callTo: [receiverPhone],
      clientRequestId: `fraise_${Date.now()}`,
    });
    return { success: true, response };
  } catch (error) {
    console.error('Masking error:', error);
    return { success: false, error: error.message };
  }
};

// ── إرسال SMS للعميل أو المندوب ──────────
const sendSMS = async (phone, message) => {
  try {
    const sms = client.SMS;
    const response = await sms.send({
      to: [phone],
      message,
      from: 'Fraise',
    });
    return { success: true, response };
  } catch (error) {
    console.error('SMS error:', error);
    return { success: false, error: error.message };
  }
};

module.exports = { maskCall, sendSMS };
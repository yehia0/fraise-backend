const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const http = require('http');
require('dotenv').config();

const supabase = require('./src/config/database');
const { initSocket } = require('./src/services/socket.service');

const authRoutes = require('./src/routes/auth.routes');
const restaurantRoutes = require('./src/routes/restaurant.routes');
const menuRoutes = require('./src/routes/menu.routes');
const orderRoutes = require('./src/routes/order.routes');
const driverRoutes = require('./src/routes/driver.routes');
const complaintRoutes = require('./src/routes/complaint.routes');
const verificationRoutes = require('./src/routes/verification.routes');
const addressRoutes = require('./src/routes/address.routes');
const ratingRoutes = require('./src/routes/rating.routes');
const couponRoutes = require('./src/routes/coupon.routes');
const favoriteRoutes = require('./src/routes/favorite.routes');
const chatRoutes = require('./src/routes/chat.routes');
const trackingRoutes = require('./src/routes/tracking.routes');
const paymentRoutes = require('./src/routes/payment.routes');

const app = express();
const server = http.createServer(app);

// ── Init Socket ─────────────────────────
initSocket(server);

// ── Middleware ──────────────────────────
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Test DB Connection ───────────────────
async function testConnection() {
  const { data, error } = await supabase
    .from('_dummy')
    .select('*')
    .limit(1);

  if (error && error.code === '42P01') {
    console.log('✅ Supabase connected successfully!');
  } else if (error) {
    console.log('❌ Supabase connection error:', error.message);
  }
}
testConnection();

// ── Routes ──────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/verify', verificationRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/tracking', trackingRoutes);
app.use('/api/payments', paymentRoutes);

app.get('/', (req, res) => {
  res.json({
    message: ' Fraise API is running!',
    version: '1.0.0',
  });
});

// ── Start Server ────────────────────────
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(` Fraise Backend running on port ${PORT}`);
});
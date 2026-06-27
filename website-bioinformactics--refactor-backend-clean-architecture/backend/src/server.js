const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Trỏ đúng vào file chứa Khối 4 của chúng ta
const apiRoutes = require('./routes');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
// Gắn toàn bộ các API xử lý Saponin vào tiền tố /api
app.use('/api', apiRoutes);

// Base route (Kiểm tra xem server có đang sống không)
app.get('/', (req, res) => {
    res.json({ message: 'Welcome to the Bioinformatics Saponin API' });
});

// Start Server
app.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
    console.log(`Các endpoint đang hoạt động:`);
    console.log(`- GET http://localhost:${PORT}/api/tabs/init`);
    console.log(`- GET http://localhost:${PORT}/api/compound/detail/:id`);
});

const express = require('express');
const router = express.Router();

// --- 1. Import các Controllers ---
// Controller cũ của bạn
const speciesController = require('../controllers/speciesController');
// Controller mới của hệ thống Saponin (Khối 3)
const saponinController = require('../controllers/saponinController');


// --- 2. Định nghĩa API Routes ---

// Route CŨ của bạn (Giữ nguyên không đụng tới)
router.get('/species', speciesController.getSpeciesData);


// Các Route cho hệ thống cơ sở dữ liệu và hóa tin học
router.get('/compounds', saponinController.handleGetCompounds);
router.post('/compounds', saponinController.handlePostCompound);
router.post('/compounds/similarity', saponinController.handlePostSimilarity);
router.get('/presets', saponinController.handleGetPresets);
router.get('/presets/:compound_id', saponinController.handleGetPresetDetail);
router.get('/presets/:compound_id/sdf', saponinController.handleGetPresetSdf);
router.get('/presets/:compound_id/svg', saponinController.handleGetPresetSvg);
router.get('/network-interactions', saponinController.handleGetNetworkInteractions);
router.post('/predict-admet', saponinController.handlePostPredictAdmet);
router.post('/swiss-target', saponinController.handlePostSwissTarget);
router.post('/r/analyze', saponinController.handlePostRAnalyze);
router.get('/search', saponinController.handleGetSearch);
router.get('/download/:dataset_name', saponinController.handleGetDownload);

// Các Route cũ/dummy (Tùy chọn tương thích ngược)
router.get('/tabs/init', saponinController.handleGetTabsInit);
router.get('/compound/detail/:id', saponinController.handleGetCompoundDetail);


module.exports = router;
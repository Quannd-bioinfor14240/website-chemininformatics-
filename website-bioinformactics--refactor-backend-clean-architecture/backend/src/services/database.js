// database.js
// Mục đích: Trích xuất chuỗi SMILES từ Database nội bộ

async function getSmilesById(compoundId) {
    // TODO: AI/Lập trình viên sẽ thay thế đoạn này bằng kết nối DB thật (MongoDB/MySQL)
    
    // Dữ liệu giả lập (Mock Database) để test luồng
    const mockDatabase = {
        "chat_01": "CC(=O)OC1=CC=CC=C1C(=O)O", // Aspirin
        "chat_02": "CN1C=NC2=C1C(=O)N(C(=O)N2C)C"  // Caffeine
    };

    const smiles = mockDatabase[compoundId];
    
    if (!smiles) {
        throw new Error(`Compound ID ${compoundId} not found in database.`);
    }
    
    return smiles;
}

module.exports = { getSmilesById };

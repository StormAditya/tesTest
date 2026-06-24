const mongoose = require('mongoose');

const ReceiptSchema = new mongoose.Schema({
  totalAmount: { 
    type: Number, 
    default: 0.0 
  },
  date: { 
    type: Date 
  },
  items: [{
    name: { type: String, required: true },
    price: { type: Number, required: true }
  }],
  uploadedAt: { 
    type: Date, 
    default: Date.now 
  }
});

module.exports = mongoose.model('Receipt', ReceiptSchema);
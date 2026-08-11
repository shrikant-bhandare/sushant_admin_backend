const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema({
    name: { 
        type: String, 
        required: true, 
        unique: true 
    },
    value: { 
        type: Number, 
        default: 10000 
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Counter', counterSchema);

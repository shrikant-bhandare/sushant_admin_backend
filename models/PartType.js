const { default: mongoose } = require("mongoose");

const PartTypeSchema = new mongoose.Schema({
  type : {type:String, unique: true, required: true}
});

module.exports = mongoose.model("PartType", PartTypeSchema);
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const recordsSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "users",
      required: true,
      index: true,
    },
    batch_no: { type: String, required: true, trim: true },
    original_birds: { type: Number, required: true, min: 1 },
    opening_stock: { type: Number, default: 0 },
    todays_production: { type: Number, required: true, min: 0 },
    eggs_supplied: { type: Number, required: true, min: 0 },
    mortality: { type: Number, required: true, min: 0 },
    number_of_birds: { type: Number, required: true },
    percentage_production: { type: Number, default: 0 },
  },
  { timestamps: true },
);

module.exports = mongoose.model("records", recordsSchema);

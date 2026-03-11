const mongoose = require('mongoose')

const invalidationSchema = mongoose.Schema({
  userId: {
    type: String,
    required: true,
    unique: true
  },
  minIat: {
    type: Number,
    required: true
  }
})

const Invalidation = mongoose.model('Invalidation', invalidationSchema)

module.exports = Invalidation

const mongoose = require('mongoose')

const listSchema = mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true,
    minLength: 1,
    maxLength: 50
  },
  description: {
    type: String,
    required: false,
    maxLength: 200
  },
  members: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, {
  timestamps: true
})

const List = mongoose.model('List', listSchema)

module.exports = List

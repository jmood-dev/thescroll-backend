const mongoose = require('mongoose')
const {strBool} = require('../util/utils')

const userSchema = mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    minLength: 1,
    maxlength: 15
  },
  email: {
    type: String,
    required: true,
    minLength: 6,
    unique: true
  },
  password: {
    type: String,
    required: strBool(process.env.AUTH),
    minLength: 8
  },
  displayName: {
    type: String,
    required: true,
    maxlength: 15
  },
  bio: {
    type: String,
    maxlength: 150
  },
  job: {
    type: String,
    maxlength: 25
  },
  location: {
    type: String,
    maxlength: 25
  },
  link: {
    type: String,
    maxlength: 150
  },
  profileImg: {
    type: String,
  },
  headerImg: {
    type: String,
  },
  following: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  followerCount: {
    type: Number,
    default: 0
  },
  savedPosts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post'
  }],
  pinnedPost: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post'
  }
}, {
  timestamps: true
})

const User = mongoose.model('User', userSchema)

module.exports = User

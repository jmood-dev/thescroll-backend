const mongoose = require('mongoose')
const Post = require('./post.models')

const options = { discriminatorKey: 'kind' };

const Share = Post.discriminator('Share', new mongoose.Schema({
  text: {
    type: String,
    required: false,
    minLength: 0
  },
  sharedPost: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post'
  }
}, options))

module.exports = Share

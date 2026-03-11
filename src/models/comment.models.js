const mongoose = require('mongoose')
const Post = require('./post.models')

const options = { discriminatorKey: 'kind' };

const Comment = Post.discriminator('Comment', new mongoose.Schema({
  parentPost: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post'
  },
  sharedPost: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post'
  }
}, options))

module.exports = Comment

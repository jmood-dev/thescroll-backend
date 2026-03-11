const mongoose = require('mongoose')
const Post = require('./post.models')

const options = { discriminatorKey: 'kind' };

const MainPost = Post.discriminator('MainPost', new mongoose.Schema({}, options))

module.exports = MainPost

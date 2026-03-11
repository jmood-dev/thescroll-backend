const Comment = require("../models/comment.models")
const Post = require("../models/post.models")
const Share = require("../models/share.models")
const User = require("../models/user.models")

const deletePostHelper = async (postOrPostId) => {
  let post
  if (typeof postOrPostId === 'string') {
    post = await Post.findById(postOrPostId)
  } else {
    post = postOrPostId
  }

  await deleteReferences(post._id, User, 'savedPosts')
  const postAuthor = await User.findById(post.author)
  if (postAuthor.pinnedPost && postAuthor.pinnedPost.toString() == post._id.toString()) {
    postAuthor.pinnedPost = null
    await postAuthor.save()
  }
  
  const comment = await Comment.findById(post._id)
  if (comment) {
    const parentPost = await Post.findById(comment.parentPost)
    parentPost.commentCount--
    await parentPost.save()
  }

  let share = await Share.findById(post._id)
  if (!share && comment && comment.sharedPost) {
    share = comment
  }
  if (share) {
    const sharedPost = await Post.findById(share.sharedPost)
    sharedPost.shareCount--
    await sharedPost.save()
  }

  await Post.findByIdAndDelete(post._id)
}

const deleteReferences = async (id, Model, arrayPropertyName) => {
  const savePromises = []
  const objs = await Model.find({[arrayPropertyName]: id})
  for (let obj of objs) {
    obj[arrayPropertyName] = obj[arrayPropertyName].filter(refId => refId.toString() != id)
    savePromises.push(obj.save())
  }
  await Promise.all(savePromises)
}

module.exports = {deletePostHelper, deleteReferences}

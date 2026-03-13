const Comment = require('../models/comment.models')
const List = require('../models/list.models')
const MainPost = require('../models/mainpost.models')
const Post = require('../models/post.models')
const Share = require('../models/share.models')
const User = require('../models/user.models')
const { deletePostHelper } = require('../util/helpers')
const { strBool } = require('../util/utils')

const fetchPosts = async (req, res) => {
  const {author, type, list, following} = req.query

  if (!req._id && (req.query.list || req.query.following)) {
    return res.status(401).json({
      status: 'FAILED',
      message: 'Authentication failed. Please log in first!'
    })
  }
  
  const postModelType = !type ? Post : type == "MainPost" ? MainPost : type == "Comment" ? Comment : type == "Share" ? Share : MainPost

  let authorArray = []
  if (author) {
    authorArray = author.split(",")
  }

  if (list) {
    let listArray = list.split(",")
    let lists = await List.find({_id: {$in: listArray}})
    for (let listObject of lists) {
      for (let memberId of listObject.members) {
        if (!authorArray.includes(memberId)) {
          authorArray.push(memberId)
        }
      }
    }
  }

  if (following && strBool(following)) {
    let currentUser = await User.findById(req._id)
    authorArray.push(...currentUser.following)
  }

  let posts = []
  if (authorArray.length > 0) {
    posts = await postModelType.find({author: {$in: authorArray}}).populate('author', 'username displayName profileImg _id').populate('likes', 'username displayName')
  } else if ((!following || !strBool(following)) && !list ) {
    posts = await postModelType.find().populate('author', 'username displayName profileImg _id').populate('likes', 'username displayName')
  }

  for (let post of posts) {
    for (let i = 0; i < post.images.length; i++) {
      post.images[i] = process.env.BASE_URL + "/uploads/" + post.images[i]
    }
    if (post.author.profileImg && !post.author.profileImg.startsWith(process.env.BASE_URL + "/uploads/")) {
      post.author.profileImg = process.env.BASE_URL + "/uploads/" + post.author.profileImg
    }
  }

  try {
    res.json({
      status: 'SUCCESS',
      data: posts
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      message: 'Something went wrong'
    })
  }
}

const fetchPost = async (req, res) => {
  const post = await Post.findById(req.params.id).populate('author', 'username displayName profileImg _id').populate('likes', 'username displayName')
  if (!post) {
    return res.status(404).json({
      status: 'FAILED',
      message: 'Cannot find post'
    })
  }
  for (let i = 0; i < post.images.length; i++) {
    post.images[i] = process.env.BASE_URL + "/uploads/" + post.images[i]
  }
  if (post.author.profileImg && !post.author.profileImg.startsWith(process.env.BASE_URL + "/uploads/")) {
    post.author.profileImg = process.env.BASE_URL + "/uploads/" + post.author.profileImg
  }
  
  try {
    res.json({
      status: 'SUCCESS',
      data: post
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      message: 'Something went wrong'
    })
  }
}

const fetchCommentsOfPost = async (req, res) => {
  const {id} = req.params
  
  const posts = await Comment.find({parentPost: id}).populate('author', 'username displayName profileImg _id')

  for (let post of posts) {
    for (let i = 0; i < post.images.length; i++) {
      post.images[i] = process.env.BASE_URL + "/uploads/" + post.images[i]
    }
    if (post.author.profileImg && !post.author.profileImg.startsWith(process.env.BASE_URL + "/uploads/")) {
      post.author.profileImg = process.env.BASE_URL + "/uploads/" + post.author.profileImg
    }
  }
  
  try {
    res.json({
      status: 'SUCCESS',
      data: posts
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      message: 'Something went wrong'
    })
  }
}

const fetchSharesOfPost = async (req, res) => {
  const {id} = req.params
  
  const shares = await Share.find({sharedPost: id})
  const comments = await Comment.find({sharedPost: id})
  const posts = [...shares, ...comments]

  for (let post of posts) {
    for (let i = 0; i < post.images.length; i++) {
      post.images[i] = process.env.BASE_URL + "/uploads/" + post.images[i]
    }
  }
  
  try {
    res.json({
      status: 'SUCCESS',
      data: posts
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      message: 'Something went wrong'
    })
  }
}

const createPost = async (req, res) => {
  try {
    const currentUserId = req._id
    const {text} = req.body

    const user = await User.findById(currentUserId)
    if (!user) {
      return res.status(400).json({
        status: 'FAILED',
        message: "Author not found"
      })
    }

    let postData = {author: currentUserId, text}
    if (req.files) {
      let images = []
      for (let i = 1; i <= 4; i++) {
        if (req.files['image' + i]) {
          images.push(req.files['image' + i][0].filename)
        }
      }
      postData.images = images
    }

    if (req.body.parentPost) {
      postData.parentPost = req.body.parentPost
      const parentPost = await Post.findById(postData.parentPost)
      parentPost.commentCount++
      await parentPost.save()
    }
    if (req.body.sharedPost) {
      postData.sharedPost = req.body.sharedPost
      const sharedPost = await Post.findById(postData.sharedPost)
      sharedPost.shareCount++
      await sharedPost.save()
    }

    let post
    if (postData.parentPost) {
      post = await Comment.create(postData)
    } else if (postData.sharedPost) {
      post = await Share.create(postData)
    } else {
      post = await MainPost.create(postData)
    } 

    res.json({
      status: 'SUCCESS',
      message: 'Post created successfully!',
      data: post._id
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

const updatePost = async (req, res) => {
  try {
    const {id} = req.params
    const {text, removeImages} = req.body

    let existingPost = await Post.findById(id).select('images text')
    let existingText = existingPost.text
    let existingImages = existingPost.images
    if (!existingImages) {
      existingImages = []
    }
    
    let postData = {text: text ? text : existingText}
    if (req.files) {
      let images = []
      for (let i = 1; i <= 4; i++) {
        if (req.files['image' + i]) {
          if (i <= existingImages.length) {
            images[i-1] = req.files['image' + i][0].filename
          } else {
            images.push(req.files['image' + i][0].filename)
          }
        } else {
          if (i <= existingImages.length) {
            images[i-1] = existingImages[i-1]
          } else {
            //do nothing
          }
        }
      }
      postData.images = images
    } else {
      postData.images = existingImages
    }

    if (removeImages) {
      let imagesToRemove = removeImages.split(",")
      postData.images = postData.images.filter(i => !imagesToRemove.includes(i) && !imagesToRemove.includes(process.env.BASE_URL + "/uploads/" + i))
    }

    await Post.findByIdAndUpdate(id, postData)

    res.json({
      status: 'SUCCESS',
      message: 'Post updated successfully!'
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

const deletePost = async (req, res) => {
  try {
    const {id} = req.params
    await deletePostHelper(id)
    res.json({
      status: 'SUCCESS',
      message: 'Post deleted successfully!'
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

const likePostAction = async (req, res) => {
  try {
    const {id} = req.params
    const {action} = req.body
    const currentUserId = req._id

    const post = await Post.findById(id)

    if (!post) {
      return res.status(404).json({
        status: 'FAILED',
        message: 'Post not found'
      })
    }

    let message = "No action to take"
    const alreadyLiked = post.likes.some(id => id.toString() == currentUserId)
    if (alreadyLiked && (action == "unlike" || action == "toggle") ) {
      post.likes = post.likes.filter(id => id.toString() != currentUserId)
      message = "Post unliked successfully"
    } else if (!alreadyLiked && action != "unlike") {
      post.likes.push(currentUserId)
      message = "Post liked successfully"
    }
    await post.save()

    res.json({
      status: 'SUCCESS',
      message
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

const incrementPostViewCount = async (req, res) => {
  try {
    const {id} = req.params

    const post = await Post.findById(id)

    if (!post) {
      res.status(404).json({
        status: 'FAILED',
        message: 'Post not found'
      })
    }

    post.viewCount++
    await post.save()

    res.json({
      status: 'SUCCESS',
      message: 'Post view count incremented successfully!'
    })
  } catch (error) {
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

module.exports = {
  fetchPosts,
  fetchPost,
  fetchCommentsOfPost,
  fetchSharesOfPost,
  createPost,
  updatePost,
  deletePost,
  likePostAction,
  incrementPostViewCount
}

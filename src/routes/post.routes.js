const express = require('express')
const router = express.Router()
const upload = require('../middlewares/upload')
const {isAuthenticated, isResourceOwner, optionalAuthentication} = require('../middlewares/auth')

const { fetchPosts, fetchPost, fetchCommentsOfPost, fetchSharesOfPost, 
  createPost, updatePost, deletePost, likePostAction, incrementPostViewCount } = require('../controllers/post.controllers')
const Post = require('../models/post.models')

router.get('/', optionalAuthentication, fetchPosts)
router.get('/:id', fetchPost)
router.get('/:id/comments', fetchCommentsOfPost)
router.get('/:id/shares', fetchSharesOfPost)
router.post('', isAuthenticated, upload.fields([{name: 'image1'}, {name: 'image2'}, {name: 'image3'}, {name: 'image4'}]), createPost)
router.patch('/:id', isAuthenticated, isResourceOwner(Post, "author"), upload.fields([{name: 'image1'}, {name: 'image2'}, {name: 'image3'}, {name: 'image4'}]), updatePost)
router.delete('/:id', isAuthenticated, isResourceOwner(Post, "author"), deletePost)
router.post('/:id/like', isAuthenticated, likePostAction)
router.post('/:id/view', incrementPostViewCount)

module.exports = router

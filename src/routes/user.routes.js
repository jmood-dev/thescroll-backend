const express = require('express')
const router = express.Router()
const upload = require('../middlewares/upload')
const {isAuthenticated, isProfileOwner} = require('../middlewares/auth')

const { fetchUsers, createUser, signUpUser, signInUser, signOutUser, updateUser, updateCredentials, followUser, deleteUser, 
  savePostAction, pinPostAction, fetchSavedPosts, getCurrentUser } = require('../controllers/user.controllers')

router.get('/', fetchUsers)
router.post('/', upload.fields([{name: 'profileImg'}, {name: 'headerImg'}]), createUser)
router.post('/signup', upload.fields([{name: 'profileImg'}, {name: 'headerImg'}]), signUpUser)
router.post('/signin', signInUser)
router.get('/current-user', isAuthenticated, getCurrentUser)
router.post('/signout', isAuthenticated, signOutUser)

router.get('/:id', fetchUsers)
router.get('/:id/full', isAuthenticated, isProfileOwner, fetchUsers)
router.patch('/:id', isAuthenticated, isProfileOwner, upload.fields([{name: 'profileImg'}, {name: 'headerImg'}]), updateUser)
router.patch('/:id/credentials', isAuthenticated, isProfileOwner, updateCredentials)
router.patch('/:id/follow/:followid', isAuthenticated, isProfileOwner, followUser)
router.patch('/:id/savepost/:postid', isAuthenticated, isProfileOwner, savePostAction)
router.patch('/:id/pinpost/:postid', isAuthenticated, isProfileOwner, pinPostAction)
router.get('/:id/savedposts', isAuthenticated, isProfileOwner, fetchSavedPosts)
router.delete('/:id', isAuthenticated, isProfileOwner, deleteUser)

module.exports = router

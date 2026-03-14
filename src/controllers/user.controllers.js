const User = require('../models/user.models')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const { strBool } = require('../util/utils')
const Post = require('../models/post.models')
const List = require('../models/list.models')
const { deletePostHelper, deleteReferences } = require('../util/helpers')
const Invalidation = require('../models/invalidation.models')

const fetchUsers = async (req, res) => {
  console.log("fetchUsers called")
  const {id} = req.params
  let users
  if (id) {
    if (req.path.slice(-5) == "/full") {
      users = await User.find({_id: id}).select("-password")
    } else {
      users = await User.find({_id: id}).select('username displayName bio job location link profileImg headerImg followerCount following pinnedPost createdAt')
    }
  } else {
    users = await User.find().select('username displayName bio job location link profileImg headerImg followerCount following pinnedPost createdAt')
  }
  users.map(user => {
    if (user.profileImg) {
      user.profileImg = process.env.BASE_URL + "/uploads/" + user.profileImg
    }
    if (user.headerImg) {
      user.headerImg = process.env.BASE_URL + "/uploads/" + user.headerImg
    }
  })
  try {
    res.json({
      status: 'SUCCESS',
      data: users.length == 1 ? users[0] : users
    })
  } catch (error) {
    res.status(500).json({
      status: 'FAILED',
      message: 'Something went wrong'
    })
  }
}

const createUser = async (req, res) => {
  if (strBool(process.env.AUTH)) {
    return res.status(405).json({
      status: 'FAILED',
      message: 'This method is not allowed'
    })
  }

  try {
    const {username, email, displayName, bio, job, location, link} = req.body

    if (!username || !email || !displayName) {
      return res.status(400).json({
        status: 'FAILED',
        message: 'The request did not include all required fields'
      })
    }

    const userData = {
      username,
      email,
      displayName,
      bio,
      job,
      location,
      link
    }

    if (req.files && req.files.profileImg) {
      userData.profileImg = req.files.profileImg[0].filename
    }
    if (req.files && req.files.headerImg) {
      userData.headerImg = req.files.headerImg[0].filename
    }

    let user = await User.create(userData)
    res.json({
      status: 'SUCCESS',
      message: 'User registered successfully!',
      data: user._id
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

const signUpUser = async (req, res) => {
  if (!strBool(process.env.AUTH)) {
    return res.status(405).json({
      status: 'FAILED',
      message: 'This method is not allowed'
    })
  }

  try {
    const {username, email, password, displayName, bio, job, location, link} = req.body

    if (!username || !email || !displayName || !password) {
      return res.status(400).json({
        status: 'FAILED',
        message: 'The request did not include all required fields'
      })
    }

    const encryptedPassword = await bcrypt.hash(password, 10)

    const userData = {
      username,
      email,
      password: encryptedPassword,
      displayName,
      bio,
      job,
      location,
      link
    }

    if (req.files && req.files.profileImg) {
      userData.profileImg = req.files.profileImg[0].filename
    }
    if (req.files && req.files.headerImg) {
      userData.headerImg = req.files.headerImg[0].filename
    }

    let user = await User.create(userData)
    res.json({
      status: 'SUCCESS',
      message: 'User registered successfully!',
      data: user._id
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

const signInUser = async (req, res) => {
  if (!strBool(process.env.AUTH)) {
    return res.status(405).json({
      status: 'FAILED',
      message: 'This method is not allowed'
    })
  }

  try {
    const {email, username, password} = req.body

    const user = await User.findOne({email}) || await User.findOne({username})
    if (!user) {
      return res.status(401).json({
        status: 'FAILED',
        message: 'A user with this email does not exist. Please register first.'
      })
    }

    const passwordMatch = await bcrypt.compare(password, user.password)
    if (!passwordMatch) {
      return res.status(401).json({
        status: 'FAILED',
        message: 'Invalid credentials.'
      })
    }

    const {_id, displayName, profileImg, savedPosts} = user
    const expiryInSeconds = 24*60*60
    const token = jwt.sign({_id}, process.env.JWT_SECRET_KEY, {expiresIn: expiryInSeconds})
    res.cookie('token', token, {maxAge: expiryInSeconds*1000})

    res.json({
      status: 'SUCCESS',
      message: 'User logged in successfully!',
      user: {
        _id,
        username: user.username,
        displayName,
        profileImg: process.env.BASE_URL + "/uploads/" + profileImg,
        savedPosts
      }
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

const updateUser = async (req, res) => {
  try {
    const {id} = req.params
    const {displayName, bio, job, location, link} = req.body

    let userData = {displayName, bio, job, location, link}

    if (req.files && req.files.profileImg) {
      userData.profileImg = req.files.profileImg[0].filename
    }
    if (req.files && req.files.headerImg) {
      userData.headerImg = req.files.headerImg[0].filename
    }

    await User.findByIdAndUpdate(id, userData)
    res.json({
      status: 'SUCCESS',
      message: 'User updated successfully!'
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

const updateCredentials = async (req, res) => {
  try {
    const {id} = req.params
    const {currentPassword, email, username, password} = req.body

    let user = await User.findById(id)

    const currentPasswordMatch = currentPassword && await bcrypt.compare(currentPassword, user.password)
    if (!currentPasswordMatch) {
      return res.status(403).json({
        status: 'FAILED',
        message: 'The currentPassword must be provided and must match the existing password.'
      })
    }

    if (email) {
      user.email = email
    }
    if (username) {
      user.username = username
    }
    if (password) {
      const encryptedPassword = await bcrypt.hash(password, 10)
      user.password = encryptedPassword
    }
    await user.save()
    await Invalidation.findOneAndUpdate({userId: user.id}, {userId: user.id, minIat: Date.now()}, {upsert: true})
    res.clearCookie('token')
    
    res.json({
      status: 'SUCCESS',
      message: 'User updated successfully!'
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

const followUser = async (req, res) => {
  try {
    const {id, followid} = req.params
    const {unfollow} = req.body

    let userData = await User.findOne({_id: id})
    let followedUserData = await User.findOne({_id: followid})

    if (!followedUserData) {
      return res.status(404).json({
        status: "FAILED",
        message: "Unable to follow user as user was not found."
      })
    }
    
    let index = userData.following.findIndex(u => u._id == followid)
    if (strBool(unfollow)) {
      if (index >= 0) {
        userData.following.splice(index, 1)
        followedUserData.followerCount--
      }
    } else {
      if (index < 0) {
        userData.following.push(followid)
        followedUserData.followerCount++
      }
    }

    await User.findByIdAndUpdate(id, userData)
    await User.findByIdAndUpdate(followid, followedUserData)
    
    res.json({
      status: 'SUCCESS',
      message: 'User updated successfully!'
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

const savePostAction = async (req, res) => {
  try {
    const {id, postid} = req.params
    const {action} = req.body

    const post = await Post.findById(postid)
    const user = await User.findById(id)

    if (!post) {
      return res.status(404).json({
        status: 'FAILED',
        message: 'Post not found'
      })
    }

    let message = "No action to take"
    const alreadySaved = user.savedPosts.some(id => id.toString() == postid)
    if (alreadySaved && (action == "remove" || action == "toggle") ) {
      user.savedPosts = user.savedPosts.filter(id => id.toString() != postid)
      post.saveCount--
      message = "Post removed from saves successfully"
    } else if (!alreadySaved && action != "remove") {
      user.savedPosts.push(postid)
      post.saveCount++
      message = "Post saved successfully"
    }
    await user.save()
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

const pinPostAction = async (req, res) => {
  try {
    const {id, postid} = req.params
    const {action} = req.body

    const post = await Post.findById(postid)
    const user = await User.findById(id)

    if (!post) {
      return res.status(404).json({
        status: 'FAILED',
        message: 'Post not found'
      })
    }

    let message = "No action to take"
    const alreadyPinned = user.pinnedPost && user.pinnedPost._id.toString() == postid
    if (alreadyPinned && (action == "unpin" || action == "toggle") ) {
      user.pinnedPost = null
      message = "Post unpinned successfully"
    } else if (!alreadyPinned && action != "unpin") {
      user.pinnedPost = postid
      message = "Post pinned successfully"
    }
    await user.save()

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

const deleteUser = async (req, res) => {
  try {
    const {id} = req.params

    await deleteReferences(id, Post, 'likes')
    await deleteReferences(id, User, 'following')
    await deleteReferences(id, List, 'members')

    await List.deleteMany({owner: id})

    const postsToDelete = await Post.find({author: id})
    for (let post of postsToDelete) {
      await deletePostHelper(post)
    }

    const userToDelete = await User.findById(id)
    const usersIdsWithFollowerCountsToDecrement = userToDelete.following
    const usersWithFollowerCountsToDecrement = await User.find({_id: {$in: usersIdsWithFollowerCountsToDecrement}})

    const savePromises = []
    for (let user of usersWithFollowerCountsToDecrement) {
      user.followerCount--
      savePromises.push(user.save())
    }
    await Promise.all(savePromises)

    await User.findByIdAndDelete(id)
    res.json({
      status: 'SUCCESS',
      message: 'User deleted successfully!'
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

const fetchSavedPosts = async (req, res) => {
  const {id} = req.params
  let user = await User.findById(id).select('savedPosts').populate({
    path: 'savedPosts',
    populate: {
      path: 'author',
      model: 'User',
      select: 'username displayName profileImg _id'
    }
  })
  for (let post of user.savedPosts) {
    for (let i = 0; i < post.images.length; i++) {
      post.images[i] = process.env.BASE_URL + "/uploads/" + post.images[i]
    }
    if (post.author.profileImg) {
      post.author.profileImg = process.env.BASE_URL + "/uploads/" + post.author.profileImg
    }
  }
  
  try {
    res.json({
      status: 'SUCCESS',
      data: user.savedPosts
    })
  } catch (error) {
    res.status(500).json({
      status: 'FAILED',
      message: 'Something went wrong'
    })
  }
}

const signOutUser = async (req, res) => {
  res.clearCookie('token')
  res.json({
    status: 'SUCCESS',
    message: "User logged out successfully!"
  })
}

const getCurrentUser = async (req, res) => {
  const currentUser = {...req.user, _id: req._id}
  res.json({
    status: 'SUCCESS',
    user: currentUser
  })
}

module.exports = {
  fetchUsers,
  createUser,
  signUpUser,
  signInUser,
  updateUser,
  updateCredentials,
  followUser,
  savePostAction,
  pinPostAction,
  fetchSavedPosts,
  deleteUser,
  signOutUser,
  getCurrentUser
}

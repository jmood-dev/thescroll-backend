const List = require('../models/list.models')
const User = require('../models/user.models')

const fetchLists = async (req, res) => {
  const currentUserId = req._id

  const currentUser = await User.findById(currentUserId)

  if (!currentUser) {
    return res.status(404).json({
      status: 'FAILED',
      message: "User not found"
    })
  }

  const lists = await List.find({owner: currentUser}).populate("members", "username displayName profileImg _id")
  lists.forEach(l => {
    l.members.forEach(m => {
      m.profileImg = process.env.BASE_URL + "/uploads/" + m.profileImg
    })
  })
  try {
    res.json({
      status: 'SUCCESS',
      data: lists
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      message: 'Something went wrong'
    })
  }
}

const createList = async (req, res) => {
  try {
    const currentUserId = req._id
    const {name, description} = req.body

    const owner = await User.findById(currentUserId)

    if (!owner) {
      return res.status(404).json({
        status: 'FAILED',
        message: "User not found"
      })
    }

    const list = await List.create({owner, name, description})

    res.json({
      status: 'SUCCESS',
      message: 'List created successfully!',
      data: list._id
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

const updateList = async (req, res) => {
  try {
    const currentUserId = req._id
    const {id} = req.params
    const {name, description} = req.body

    const currentUser = await User.findById(currentUserId)

    if (!currentUser) {
      return res.status(404).json({
        status: 'FAILED',
        message: "User not found"
      })
    }

    const list = await List.findById(id)

    if (!list) {
      return res.status(404).json({
        status: 'FAILED',
        message: "List not found"
      })
    }

    // don't include until authorization is required
    // if (list.owner.toString() != currentUser._id) {
    //   return res.status(403).json({
    //     status: 'FAILED',
    //     message: "You cannot update this list"
    //   })
    // }

    if (name) {
      list.name = name
    }
    if (description) {
      list.description = description
    }

    await list.save()

    res.json({
      status: 'SUCCESS',
      message: 'List updated successfully!'
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

const memberListAction = async (req, res) => {
  try {
    const {id} = req.params
    const {action, member} = req.body

    const list = await List.findById(id)

    if (!list) {
      res.status(404).json({
        status: 'FAILED',
        message: 'Post not found'
      })
    }

    let message = "No action to take"
    const alreadyMember = list.members.some(id => id.toString() == member)
    if (alreadyMember && (action == "remove" || action == "toggle") ) {
      list.members = list.members.filter(id => id.toString() != member)
      message = "Member removed successfully"
    } else if (!alreadyMember && action != "remove") {
      list.members.push(member)
      message = "Member added successfully"
    }
    await list.save()

    res.json({
      status: 'SUCCESS',
      message
    })
  } catch (error) {
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

const deleteList = async (req, res) => {
  try {
    const {id} = req.params
    await List.findByIdAndDelete(id)
    res.json({
      status: 'SUCCESS',
      message: 'List deleted successfully!'
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

module.exports = {
  fetchLists,
  createList,
  updateList,
  memberListAction,
  deleteList
}

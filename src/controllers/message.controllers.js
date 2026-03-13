const Message = require('../models/message.models')
const User = require('../models/user.models')

const fetchMessages = async (req, res) => {
  const currentUserId = req._id
  const correspondentId = req.query.correspondent

  const currentUser = await User.findById(currentUserId)
  const correspondent = await User.findById(correspondentId)

  let query = {$or:[
    {sender: currentUser},
    {recipient: currentUser}
  ]}
  if (correspondent) {
    query = {$or:[
      {sender: currentUser, recipient: correspondent},
      {sender: correspondent, recipient: currentUser}
    ]}
  }

  const messages = await Message.find(query).populate("sender", "username displayName profileImg _id").populate("recipient", "username displayName profileImg _id")
  messages.forEach(m => {
    m.sender.profileImg = process.env.BASE_URL + "/uploads/" + m.sender.profileImg
    m.recipient.profileImg = process.env.BASE_URL + "/uploads/" + m.recipient.profileImg
  })
  try {
    res.json({
      status: 'SUCCESS',
      data: messages
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      message: 'Something went wrong'
    })
  }
}

const sendMessage = async (req, res) => {
  try {
    const currentUserId = req._id
    const recipientId = req.body.recipient
    const text = req.body.text

    const sender = await User.findById(currentUserId)
    const recipient = await User.findById(recipientId)

    if (!sender || !recipient) {
      return res.status(404).json({
        status: 'FAILED',
        message: "User not found"
      })
    }

    let message = await Message.create({sender, recipient, text})

    res.json({
      status: 'SUCCESS',
      message: 'Message sent successfully!',
      data: message._id
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

const updateMessage = async (req, res) => {
  try {
    const {id} = req.params
    const {text} = req.body
    await Message.findByIdAndUpdate(id, {text})
    res.json({
      status: 'SUCCESS',
      message: 'Message updated successfully!'
    })
  } catch (error) {
    console.log(error)
    res.status(500).json({
      status: 'FAILED',
      error
    })
  }
}

const deleteMessage = async (req, res) => {
  try {
    const {id} = req.params
    await Message.findByIdAndDelete(id)
    res.json({
      status: 'SUCCESS',
      message: 'Message deleted successfully!'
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
  fetchMessages,
  sendMessage,
  updateMessage,
  deleteMessage
}

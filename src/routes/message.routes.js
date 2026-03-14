const express = require('express')
const router = express.Router()
const {isAuthenticated, isResourceOwner} = require('../middlewares/auth')

const { fetchMessages, sendMessage, updateMessage, deleteMessage } = require('../controllers/message.controllers')
const Message = require('../models/message.models')

//middleware will be applied to all routes in this file
router.use(isAuthenticated)

router.get('/', fetchMessages)
router.post('/', sendMessage)
router.patch('/:id', isResourceOwner(Message, "sender"), updateMessage)
router.delete('/:id', isResourceOwner(Message, "sender"), deleteMessage)

module.exports = router

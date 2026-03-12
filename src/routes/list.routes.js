const express = require('express')
const router = express.Router()
const {isAuthenticated, isResourceOwner} = require('../middlewares/auth')

const { fetchLists, createList, updateList, deleteList, memberListAction } = require('../controllers/list.controllers')
const List = require('../models/list.models')

//middleware will be applied to all routes in this file
router.use(isAuthenticated)

router.get('/', fetchLists)
router.post('/', createList)
router.patch('/:id', isResourceOwner(List, "owner"), updateList)
router.delete('/:id', isResourceOwner(List, "owner"), deleteList)
router.post('/:id/members', isResourceOwner(List, "owner"), memberListAction)

module.exports = router

const express = require('express')
const router = express.Router()
const {isAuthenticated, isResourceOwner} = require('../middlewares/auth')

const { fetchLists, createList, updateList, deleteList, memberListAction } = require('../controllers/list.controllers')
const List = require('../models/list.models')

//middleware will be applied to all routes in this file
router.use(isAuthenticated)

router.get('/lists', fetchLists)
router.post('/lists', createList)
router.patch('/lists/:id', isResourceOwner(List, "owner"), updateList)
router.delete('/lists/:id', isResourceOwner(List, "owner"), deleteList)
router.post('/lists/:id/members', isResourceOwner(List, "owner"), memberListAction)

module.exports = router

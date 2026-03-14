const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const dotenv = require('dotenv')
dotenv.config()

const userRoutes = require('./src/routes/user.routes')
const postRoutes = require('./src/routes/post.routes')
const listRoutes = require('./src/routes/list.routes')
const messageRoutes = require('./src/routes/message.routes')

const app = express()

app.use(cookieParser())
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true
}))

app.use(express.urlencoded({extende: false}))
app.use(express.json())
app.use('/uploads', express.static('uploads'))
app.use(express.static('src'))

app.use('/users', userRoutes)
app.use('/posts', postRoutes)
app.use('/lists', listRoutes)
app.use('/messages', messageRoutes)

app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Social Media API',
    now: new Date()
  })
})

mongoose.connect(process.env.MONGODB_URL)
  .then(() => {
    console.log('✅ MongoDB connected successfully')
    app.listen(process.env.PORT, () => {
      console.log(`✅ Server is running on ${process.env.PORT}`)
    })
  })
  .catch(error => {
    console.log('❌ DB connectoin error: ', error)
    process.exit(1)
  })
